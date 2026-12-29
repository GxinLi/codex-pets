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
const {frame,decoder,endpoint}=require('../plugins/codex-pet/app/application.cjs')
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
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
  assert.equal(localTurns(home,true),null)
  assert.deepEqual(fs.readdirSync(home),[])
  const db=new DatabaseSync(path.join(home,'state_5.sqlite'))
  db.exec(`CREATE TABLE threads(id,name,archived,agent_nickname,thread_source,originator,updated_at);
    INSERT INTO threads VALUES ('thread','检查动画',0,null,'user','Codex Desktop',3),
    ('cli','other',0,null,'user','codex_cli_rs',2), ('sub','other',0,null,'guardian_review','Codex Desktop',1),
    ('old','other',1,null,'user','Codex Desktop',0), ('stale','other',0,null,'user','Codex Desktop',0);`)
  db.close()
  const history=new DatabaseSync(path.join(home,'thread_history_1.sqlite'))
  history.exec(`CREATE TABLE thread_turns(thread_id,turn_id,status,started_at,rollout_ordinal);
    INSERT INTO thread_turns VALUES ('thread','old','completed',900,0),
    ('thread','turn','inProgress',8000,1),('sub','t','inProgress',8000,1),
    ('cli','t','inProgress',8000,1),('old','t','inProgress',8000,1),('stale','t','inProgress',1,1);
    ALTER TABLE thread_turns ADD COLUMN completed_at;`)
  const source=localTurns(home,false)
  t.after(()=>{source.close();history.close()})
  const room=new Room()
  const state=activity(room)
  const scan=()=>state.local(source.read(8100000),()=>{})
  assert.deepEqual(source.read(8100000),[{id:'thread',turnId:'turn',status:'inProgress',started_at:8000,completed_at:null}])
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
