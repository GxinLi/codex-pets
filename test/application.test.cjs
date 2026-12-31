'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const net=require('node:net')
const {setTimeout:delay}=require('node:timers/promises')
const {Room}=require('../plugins/codex-pet/public/room.js')
const {activity}=require('../plugins/codex-pet/app/activity.cjs')
const {application,frame,decoder,endpoint}=require('../plugins/codex-pet/app/application.cjs')
const {localTurns}=require('../plugins/codex-pet/app/local.cjs')
const {reduceHook}=require('../plugins/codex-pet/hooks/relay.cjs')
const {create}=require('../plugins/codex-pet/app/server.cjs')

const snapshot=(turnId,status,flags=[],extra={})=>({
  type:'snapshot',revision:1,conversationState:{
    title:'请帮我检查动画。',cwd:'PRIVATE',threadSource:'user',
    turns:[{turnId,status,items:[{type:'agentMessage',text:'PRIVATE'}]}],
    threadRuntimeStatus:{type:status==='inProgress'?'active':'idle',activeFlags:flags},
    ...extra
  }
})
const change=(baseRevision,...patches)=>({type:'patches',baseRevision,revision:baseRevision+1,patches})
const replace=(path,value)=>({op:'replace',path,value})
const flags=(...flags)=>replace(['threadRuntimeStatus','activeFlags'],flags)
const finish=replace(['turns',0,'status'],'completed')
const send=(state,host,data)=>state.stream(host,'thread','owner',data)

test('one room follows Windows and two remote hosts, even for matching IDs',()=>{
  const room=new Room()
  const state=activity(room)
  for(const host of ['local','ssh-a','ssh-b'])send(state,host,snapshot('old','completed'))
  assert.deepEqual(room.recent,[])
  for(const host of ['local','ssh-a','ssh-b']){
    send(state,host,change(1,replace(['turns',0],{turnId:'new',status:'inProgress'})))
  }
  assert.equal(room.snapshot().running,3)
  assert.deepEqual(room.snapshot().sources,{local:1,remote:2})
  send(state,'local',change(2,flags('waitingOnApproval')))
  send(state,'ssh-a',change(2,flags('waitingOnUserInput')))
  send(state,'ssh-b',change(2,finish))
  assert.deepEqual(room.recent.map(r=>[r.source,r.kind||r.phase]),
    [['remote','done'],['remote','input'],['local','approval']])
  assert.equal(room.snapshot().pets.gpt.bubble,'检查动画 · 需要你审批')
  assert.equal(room.snapshot().pets.claude.bubble,'检查动画 · 需要你回答')
  assert.equal(room.snapshot().running,2)
  send(state,'local',change(3,finish))
  send(state,'local',change(3,finish))
  room.event(reduceHook({session_id:'thread',turn_id:'new',hook_event_name:'Stop'}))
  state.archive('ssh-a','thread')
  assert.equal(room.recent.length,4)
  assert.equal(room.snapshot().running,0)
  assert(!/PRIVATE|thread|ssh-/.test(JSON.stringify(room.snapshot())))
})
test('only lifecycle fields survive, request patches work, gaps require a fresh snapshot',()=>{
  const room=new Room()
  const state=activity(room,{titles:false})
  const push=data=>send(state,'local',data)
  push(snapshot('a','inProgress',[],{parentThreadId:'parent'}))
  push(snapshot('a','inProgress',[],{threadSource:'guardian_review'}))
  push(snapshot('a','inProgress',[],{source:{subAgent:{}}}))
  assert.equal(room.snapshot().running,0)
  push(snapshot(null,'inProgress',[],{requests:[]}))
  push(change(1,replace(['turns',0,'turnId'],'first'),
    {op:'add',path:['requests',0],value:{method:'item/tool/requestUserInput',params:{turnId:'first',questions:['PRIVATE']}}}))
  assert.equal(room.snapshot().pets.gpt.bubble,'需要你回答')
  push(change(2,replace(['turns',0,'items',0,'text'],'PRIVATE'),
    replace(['__proto__','polluted'],true),replace(['requests',0,'method'],'item/fileChange/requestApproval')))
  assert.equal({}.polluted,undefined)
  assert.equal(room.snapshot().pets.gpt.bubble,'需要你审批')
  assert.equal(push(change(5,finish)),'resync')
  assert.equal(room.recent.length,2)
  push({...snapshot('first','interrupted'),revision:8})
  assert.equal(room.snapshot().running,0)
  assert.equal(room.recent.length,2)
  assert(!/PRIVATE|检查动画/.test(JSON.stringify(room.snapshot())))
})
test('canonical history and unversioned deltas preserve explicit terminal status',()=>{
  const room=new Room(),state=activity(room)
  const start=snapshot('a','inProgress')
  const s=start.conversationState
  s.turnHistory={kind:'canonical',history:{entitiesByKey:{key:s.turns[0]},islands:[{entries:[{value:'key'}]}]}}
  s.turns=[]
  send(state,'ssh',start)
  assert.equal(room.snapshot().running,1)
  send(state,'ssh',{type:'patches',patches:[replace(['threadRuntimeStatus'],{type:'idle'})]})
  assert.deepEqual(room.recent,[])
  send(state,'ssh',{type:'patches',patches:[replace(['turnHistory','history','entitiesByKey','key','status'],'completed')]})
  assert.equal(room.snapshot().running,0)
  assert.equal(room.recent.length,1)
  state.disconnect()
  send(state,'ssh',snapshot('past','completed'))
  send(state,'ssh',change(1,replace(['turns',0],{turnId:'x',status:'inProgress'})))
  send(state,'ssh',change(2,replace(['turns',0,'status'],'failed')))
  assert.equal(room.recent.length,1)
  assert.equal(room.snapshot().running,0)
})

test('IPC framing handles split headers, split UTF-8, coalesced messages and oversized bodies',()=>{
  const received=[]
  const decode=decoder(m=>received.push(m),()=>received.push('skipped'),24)
  const input=Buffer.concat([frame('第一个'),frame('a'.repeat(100)),frame('最后')])
  for(let i=0;i<12;i++)decode(input.subarray(i,i+1))
  decode(input.subarray(12))
  assert.deepEqual(received,['第一个','skipped','最后'])
  assert.throws(()=>decode(Buffer.alloc(4)))
  assert.equal(endpoint('ignored','win32'),String.raw`\\.\pipe\codex-ipc`)
})

async function until(fn){
  for(let i=0;i<150;i++){if(fn())return;await delay(10)}
  assert.fail('timed out waiting for a Desktop event')
}
test('a manually started room attaches to a later pipe and reports the first remote turn',async t=>{
  const pipe=process.platform==='win32'?String.raw`\\.\pipe\pet-late-`+process.pid:'/tmp/pet-late-'+process.pid+'.sock'
  const service=create({directory:null,port:0,desktop:true,titles:false})
  let attempts=0,peer
  const router=net.createServer(socket=>{
    peer=socket
    socket.on('error',()=>{})
    socket.on('data',decoder(message=>{
      if(message.method==='initialize')socket.write(frame({type:'response',requestId:message.requestId,
        resultType:'success',result:{clientId:'pets'}}))
    }))
  })
  t.after(()=>{service.close();peer?.destroy();router.close()})
  await service.observe({mode:'auto',retry:10,openLocal:()=>null,
    connect:()=>{attempts++;return net.createConnection(pipe)}})
  await until(()=>attempts>=2)
  assert.equal(service.state().linked,false)
  assert(Object.values(service.state().pets).every(p=>!p.bubble))
  await new Promise((resolve,reject)=>router.once('error',reject).listen(pipe,resolve))
  await until(()=>service.state().linked)
  assert.equal(service.state().pets.gpt.phase,'connected')
  const message=change=>frame({type:'broadcast',sourceClientId:'desktop',method:'thread-stream-state-changed',
    params:{hostId:'remote',threadId:'thread',change}})
  peer.write(Buffer.concat([message(snapshot('fast','inProgress')),message(change(1,finish)),message(change(1,finish))]))
  await until(()=>service.state().recent.length>0)
  assert.equal(service.state().pets.gpt.phase,'done')
  assert.match(service.state().pets.gpt.bubble,/已完成/)
  assert.deepEqual(service.state().recent.map(r=>[r.phase,r.source]),[['done','remote']])
  peer.destroy()
  await until(()=>!service.state().linked)
  assert.equal(service.state().running,0)
})

test('the first fresh, timestamped completion is reported without replaying unrelated history',()=>{
  const room=new Room(),now=Date.now(),state=activity(room,{since:now-5000})
  for(const [id,stamp] of [['history',{completedAtMs:now-6000}],['ms',{completedAtMs:now-250}],
                          ['sec',{completedAt:Math.floor(now/1000)}],['unknown',{}]]){
    const first=snapshot('quick','completed',[],{turns:[{id:'quick',status:'completed',...stamp}]})
    state.stream('remote',id,'owner',first)
    state.stream('remote',id,'owner',{...first,revision:2})
  }
  assert.deepEqual(room.recent.map(r=>r.phase),['done','done'])
  send(state,'remote',snapshot(null,'inProgress'))
  send(state,'remote',change(1,replace(['turns',0,'turnId'],'new'),finish))
  assert.equal(room.recent.length,3)
})

test('an idle IPC snapshot cannot mask a new local completion or replay its old tail',()=>{
  const room=new Room(),state=activity(room)
  const row=(turnId,completed_at)=>({id:'thread',turnId,status:'completed',completed_at})
  const scan=(turnId,time)=>state.local([row(turnId,time)],()=>{},time*1000)
  send(state,'local',snapshot('past','completed'))
  scan('past',100)
  scan('fast',102)
  scan('another',103)
  send(state,'local',change(1,replace(['title'],'old title')))
  scan('another',104)
  assert.deepEqual(room.recent.map(r=>[r.phase,r.source]),[['done','local'],['done','local']])
  send(state,'local',change(2,replace(['turns',0],{turnId:'active',status:'inProgress'}),flags('waitingOnApproval')))
  scan('late-disk',106)
  assert.equal(room.snapshot().running,1)
  assert.equal(room.recent[0].kind,'approval')
})

test('a local turn started during pipe discovery can finish without a completion timestamp',()=>{
  const room=new Room(),state=activity(room,{since:100000})
  const scan=(status,now)=>state.local([
    {id:'thread',turnId:'turn',started_at:101,status},
    {id:'old',turnId:'old',started_at:95,status:'completed'}
  ],()=>{},now,true)
  scan('inProgress',102000)
  assert.equal(room.snapshot().running,1)
  scan('completed',104000)
  scan('completed',106000)
  assert.equal(room.snapshot().running,0)
  assert.deepEqual(room.recent.map(r=>[r.phase,r.source]),[['done','local']])
})

test('without IPC, a fresh item can recover an older live turn, never a stale one',()=>{
  let clock=1000000
  const room=new Room({},()=>{},()=>clock),state=activity(room,{since:clock})
  const active={id:'live',turnId:'turn',status:'inProgress',started_at:840,
    item_type:'commandExecution',created_at_ms:999500,name:'请帮我测试动画'}
  const stale={...active,id:'stale',created_at_ms:880000}
  const old={...stale,id:'old',status:'completed',name:'历史'}
  const scan=now=>{
    clock=now
    state.local([active,stale,old],()=>{},now,true)
    room.tick()
  }
  scan(1000100)
  assert.equal(room.snapshot().running,1)
  assert.equal(room.snapshot().pets.gpt.phase,'run')
  assert.deepEqual(state.summary(),[{source:'local',title:'测试动画',state:'active'},
    {source:'local',title:'历史',state:'idle'}])
  active.item_type='fileChange'
  active.created_at_ms=1001500
  scan(1001600)
  scan(1005500)
  assert.equal(room.snapshot().pets.gpt.phase,'edit')
  active.status='completed'
  scan(1006200)
  scan(1007900)
  assert.equal(room.snapshot().running,0)
  assert.deepEqual(room.recent.map(r=>r.phase),['done'])
  state.disconnect(true)
  assert.deepEqual(state.summary(),[])
})

test('a late local index covers startup and failed pipe attempts without waking stale tasks',async t=>{
  let DatabaseSync
  try{({DatabaseSync}=require('node:sqlite'))}catch{return t.skip('SQLite unavailable')}
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'pet-start-'))
  const service=create({directory:null,port:0})
  let history,attempts=0
  t.after(()=>{service.close();history?.close();fs.rmSync(home,{recursive:true,force:true})})
  await service.observe({mode:'auto',home,retry:5,interval:10,
    connect:()=>{attempts++;throw Error('Desktop pipe unavailable')}})
  await until(()=>attempts>1)
  const db=new DatabaseSync(path.join(home,'state_5.sqlite'))
  db.exec(`CREATE TABLE threads(id,archived,originator,updated_at);
    INSERT INTO threads VALUES ('live',0,'Codex Desktop',3),('old',0,'Codex Desktop',1),
    ('fast',0,'codex desktop',2),('other',0,'codex_cli_rs',4);`)
  db.close()
  history=new DatabaseSync(path.join(home,'thread_history_1.sqlite'))
  history.exec('CREATE TABLE thread_turns(thread_id,turn_id,status,started_at,completed_at,rollout_ordinal)')
  const add=history.prepare("INSERT INTO thread_turns VALUES (?, 'turn', ?, ?, ?, 1)")
  const now=Date.now()
  add.run('old','inProgress',now-120000,null)
  add.run('other','completed',now,now)
  add.run('fast','completed',now,now)
  add.run('live','inProgress',now,null)
  await until(()=>service.state().running===1&&service.state().recent.length===1)
  const count=attempts
  await until(()=>attempts>count)
  assert.equal(service.state().linked,false)
  assert.equal(service.state().running,1)
  assert(Object.values(service.state().pets).every(p=>p.phase!=='connected'))
  history.prepare("UPDATE thread_turns SET status='completed',completed_at=? WHERE thread_id='live'").run(Date.now())
  await until(()=>service.state().recent.length===2)
  assert.equal(service.state().running,0)
  assert.deepEqual(service.state().recent.map(r=>[r.source,r.phase]),[['local','done'],['local','done']])
  assert(service.setLink(false))
  const stopped=attempts
  await delay(40)
  assert.equal(attempts,stopped)
  assert.equal(service.state().connection,'独立陪伴')
})

test('real pipe to loopback service, app-only startup, read-only handshake, reconnect and shutdown',async t=>{
  // Keep the Unix socket path short even when TMPDIR points at this checkout.
  const pipe=process.platform==='win32'?String.raw`\\.\pipe\pet-test-`+process.pid:'/tmp/pet-'+process.pid+'.sock'
  const incoming=[],pipes=[]
  const router=net.createServer(socket=>{
    pipes.push(socket)
    socket.on('error',()=>{})
    socket.on('data',decoder(msg=>{
      incoming.push(msg)
      if(msg.method==='initialize'){
        socket.write(frame({type:'response',requestId:msg.requestId,resultType:'success',result:{clientId:'pets'}}))
      }
    }))
  })
  await new Promise(resolve=>router.listen(pipe,resolve))
  const service=create({directory:null,port:0,desktop:true})
  t.after(()=>{service.close();for(const p of pipes)p.destroy();router.close()})
  const url=await service.listen()
  await service.observe({mode:'auto',host:'ignored',connect:()=>net.createConnection(pipe),openLocal:()=>null,
    start:()=>assert.fail('auto launched SSH'),retry:10})
  await until(()=>service.state().connection.includes('整个应用'))
  const send=msg=>pipes.at(-1).write(frame(msg))
  const broadcast=(method,props)=>send({type:'broadcast',sourceClientId:'app',method,version:13,
    params:{hostId:'ssh-one',conversationId:'one',...props}})
  send({type:'client-discovery-request',requestId:'d'})
  send({type:'request',method:'item/commandExecution/requestApproval',requestId:'never'})
  broadcast('thread-stream-following-changed',{following:true})
  broadcast('thread-stream-state-changed',{change:snapshot('turn','inProgress',['waitingOnApproval'])})
  await until(()=>service.state().running===1&&incoming.length>=3)
  const state=await (await fetch(url+'/status')).json()
  assert.equal(state.recent[0].kind,'approval')
  assert(!JSON.stringify(state).includes('PRIVATE'))
  assert.deepEqual(incoming.map(i=>i.method||i.type),['initialize','client-discovery-response','thread-stream-following-changed'])
  assert.deepEqual(incoming[1].response,{canHandle:false})
  assert.equal(incoming[2].params.following,true)
  // Drive the real control endpoint during an approval. No pet command
  // should travel back over the Desktop connection or answer that request.
  for(const [type,id,value,expected=204] of [
    ['play','claude','chess'],['size','all',192],['sleep','gpt'],['hide','claude'],
    ['autoSleep',null,false],['reset'],['turn/start','all',null,400],
    ['turn/interrupt','gpt',null,400],['approval','gpt','accept',400]
  ]){
    const response=await fetch(url+'/control',{method:'POST',
      headers:{'Content-Type':'application/json','X-Pet-Client':'1'},
      body:JSON.stringify({type,id,value})})
    assert.equal(response.status,expected,type)
  }
  await delay(30)
  assert.equal(incoming.length,3)
  assert.equal(service.state().running,1)
  assert.equal(Object.values(service.state().pets).filter(p=>p.phase==='ask').length,1)
  pipes.at(-1).destroy()
  await until(()=>service.state().running===0&&pipes.length===2&&service.state().connection.includes('整个应用'))
  await until(()=>incoming.filter(msg=>msg.method==='thread-stream-following-changed').length===2)
  broadcast('thread-stream-state-changed',{change:snapshot('turn','completed')})
  broadcast('thread-stream-state-changed',{change:change(1,replace(['turns',0],{turnId:'fast',status:'completed'}))})
  await until(()=>service.state().recent.length===2)
  assert.equal(service.state().recent[0].phase,'done')
  service.close()
  await until(()=>pipes.at(-1).destroyed)
  await delay(40)
  assert.equal(pipes.length,2)
})

test('local read-only metadata selects desktop main threads and never overrides live waits',t=>{
  // Node 22.12 may require the experimental SQLite flag.
  let DatabaseSync
  try{({DatabaseSync}=require('node:sqlite'))}catch{return t.skip('SQLite unavailable')}
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'pet-'))
  // Windows cannot remove the directory while either SQLite handle is open.
  let history,source
  t.after(()=>{source?.close();history?.close();fs.rmSync(home,{recursive:true,force:true})})
  assert.equal(localTurns(home,true),null)
  assert.deepEqual(fs.readdirSync(home),[])
  const db=new DatabaseSync(path.join(home,'state_5.sqlite'))
  db.exec(`CREATE TABLE threads(id,name,archived,agent_nickname,thread_source,originator,updated_at);
    INSERT INTO threads VALUES ('thread','检查动画',0,null,'user','Codex Desktop',3),
    ('cli','other',0,null,'user','codex_cli_rs',2), ('sub','other',0,null,'guardian_review','Codex Desktop',1),
    ('old','other',1,null,'user','Codex Desktop',0), ('stale','other',0,null,'user','Codex Desktop',0);`)
  db.close()
  history=new DatabaseSync(path.join(home,'thread_history_1.sqlite'))
  history.exec(`CREATE TABLE thread_items(thread_id,turn_id,item_type,created_at_ms,rollout_ordinal,item_json);
    INSERT INTO thread_items VALUES ('thread','turn','fileChange',8001200,3,'PRIVATE'),
    ('thread','old','agentMessage',8001500,4,'PRIVATE'),('thread','turn','plan',8001100,2,'PRIVATE');
    CREATE TABLE thread_turns(thread_id,turn_id,status,started_at,rollout_ordinal);
    INSERT INTO thread_turns VALUES ('thread','old','completed',900,0),
    ('thread','turn','inProgress',8000,1),('sub','t','inProgress',8000,1),
    ('cli','t','inProgress',8000,1),('old','t','inProgress',8000,1),('stale','t','inProgress',1,1);`)
  source=localTurns(home,false)
  const room=new Room()
  const state=activity(room)
  const scan=()=>state.local(source.read(8100000),()=>{})
  assert.deepEqual(source.read(8100000),[{id:'thread',turnId:'turn',status:'inProgress',started_at:8000,
    completed_at:null,item_type:'fileChange',created_at_ms:8001200}])
  scan()
  assert.equal(room.snapshot().running,1)
  send(state,'local',snapshot('turn','inProgress',['waitingOnApproval']))
  scan()
  assert.equal(room.snapshot().pets.gpt.phase,'ask')
  history.exec("UPDATE thread_turns SET status='completed' WHERE turn_id='turn'")
  scan()
  send(state,'local',change(1,finish))
  scan()
  assert.equal(room.recent.length,2)
  assert.equal(room.snapshot().running,0)
  assert.equal(room.recent[0].source,'local')
})

test('new local turns between scans count once, old and post-outage rows stay silent',()=>{
  const room=new Room()
  const state=activity(room)
  const row=(id,completed_at)=>({id,turnId:'t',status:'completed',completed_at})
  const rows=[row('start',99)]
  const scan=time=>state.local(rows,()=>{},time*1000)
  scan(100)
  rows.push(row('new',101),row('old',40))
  scan(102)
  scan(104)
  rows.push(row('outage',125))
  scan(126)
  assert.deepEqual(room.recent.map(r=>r.phase),['done'])
})

test('local hooks and live state refine the same request without replaying it',()=>{
  const room=new Room(),state=activity(room)
  const ask=reduceHook({session_id:'thread',turn_id:'a',hook_event_name:'PermissionRequest'})
  room.event(ask)
  send(state,'local',snapshot('a','inProgress',['waitingOnApproval']))
  room.event(ask)
  assert.deepEqual(room.recent.map(r=>r.kind),['approval'])
  assert.equal(room.snapshot().pets.gpt.bubble,'需要你审批')
})

test('item metadata drives motion without reading content or retaining command text',()=>{
  let now=0
  const room=new Room({},()=>{},()=>now),state=activity(room,{titles:false})
  const push=data=>send(state,'local',data)
  const check=phase=>{
    now+=5300;room.tick()
    const {pets}=room.snapshot()
    assert.equal(pets.gpt.phase,phase)
    assert(!pets.gpt.bubble)
    assert(!JSON.stringify(room.snapshot()).includes('PRIVATE'))
  }
  const items=[{type:'reasoning',get text(){assert.fail('read reasoning')}}]
  push(snapshot('a','inProgress',[],{turns:[{turnId:'a',status:'inProgress',items}]}))
  check('think')
  const add=(i,value)=>({op:'add',path:['turns',0,'items',i],value})
  const completed=i=>replace(['turns',0,'items',i,'status'],'completed')
  push(change(1,add(1,{type:'commandExecution',status:'inProgress',
    get command(){assert.fail('read command')},cwd:'PRIVATE'})))
  check('run')
  push(change(2,add(2,{type:'fileChange',status:'inProgress',
    get changes(){assert.fail('read changes')}})))
  check('edit')
  push(change(3,completed(2)))
  check('run')
  push(change(4,completed(1)))
  check('think')
  push(change(5,add(3,{type:'contextCompaction'})))
  check('compact')
  push(change(6,replace(['turns',0,'items'],[{type:'futureItem',status:'inProgress'}])))
  check('work')
  state.disconnect()
  assert(Object.values(room.snapshot().pets).every(p=>p.asleep))
  assert.deepEqual(room.recent,[])
})

test('losing the local index clears its work while a remote turn stays active',async t=>{
  const room=new Room()
  let reads=0,closed=false
  const pipe=new net.Socket()
  const watcher=application(room,()=>{},{
    connect:()=>pipe,interval:15,
    openLocal:()=>({
      read(){
        if(++reads>1)throw Error('index unavailable')
        return [{id:'one',turnId:'turn',status:'inProgress'}]
      },
      close(){closed=true}
    })
  })
  t.after(()=>watcher.close())
  watcher.open()
  assert.equal(room.snapshot().pets.gpt.phase,'work')
  room.event({sid:'1'.repeat(16),tid:'b'.repeat(16),phase:'edit'},null,'','remote')
  await until(()=>closed)
  assert.deepEqual(room.snapshot().sources,{local:0,remote:1})
  assert(room.snapshot().pets.gpt.asleep)
  assert.deepEqual(room.recent,[])
})
