'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const http=require('node:http')
const {Duplex,PassThrough}=require('node:stream')
const {EventEmitter}=require('node:events')
const {WebSocketServer}=require('ws')
const {tracker,observer,observerArgs}=require('../plugins/codex-pet/app/observer.cjs')
const {Room,ids}=require('../plugins/codex-pet/public/room.js')
const {setTimeout:delay}=require('node:timers/promises')

function fixture(titles=true){
  let now=100000
  const room=new Room({},()=>{},()=>now)
  const state=tracker(room,titles)
  const threads=[]
  function add(id,tid,status='completed'){
    const thread={id,name:'请帮我优化桌宠，第二句',preview:'PRIVATE',cwd:'/PRIVATE',
      status:{type:'idle'},updatedAt:1,turn:{id:tid,status,completedAt:40}}
    threads.push(thread)
    return thread
  }
  async function call(method,params){
    if(method==='thread/loaded/list')return {data:threads.map(t=>t.id)}
    if(method==='thread/list'){
      assert.equal(params.useStateDbOnly,true)
      assert(params.includedThreadIds.length<=100)
      const providers=params.modelProviders??['default']
      return {data:threads.filter(t=>params.includedThreadIds.includes(t.id)&&
        (!providers.length||providers.includes(t.modelProvider??'default')))}
    }
    assert.equal(method,'thread/turns/list')
    assert.deepEqual(params,{threadId:params.threadId,limit:1,sortDirection:'desc',itemsView:'notLoaded'})
    const thread=threads.find(t=>t.id===params.threadId)
    assert(!thread.parentThreadId)
    return {data:[thread.turn]}
  }
  const scan=async()=>{now+=2000;const n=await state.scan(call,now);room.tick();return n}
  const bubbles=()=>ids.map(id=>room.snapshot().pets[id].bubble).filter(Boolean)
  return {threads,add,scan,bubbles,room,state}
}
const active=(thread,...activeFlags)=>{thread.status={type:'active',activeFlags};thread.turn.status='inProgress'}
const settle=(thread,status='completed')=>{thread.status={type:'idle'};thread.turn.status=status}
test('read-only proxy uses the validated SSH alias, no reverse port or remote installer',()=>{
  const args=observerArgs('user@devbox')
  assert.equal(args.at(-2),'user@devbox')
  assert.match(args.at(-1),/exec codex app-server proxy$/)
  assert(args.includes('ClearAllForwardings=yes'))
  assert(!args.includes('-R'))
  assert.throws(()=>observerArgs('-oFoo=yes'))
  assert.throws(()=>observerArgs('bad;echo'))
})
test('unloaded SSH names are display only, filtered, deduplicated and discarded on disconnect',async()=>{
  for(const titles of [true,false]){
    const {state,add,scan,room}=fixture(titles)
    const a=add('active','t')
    active(a,'waitingOnApproval')
    await scan()
    let queries=0
    const recent=async(method,params)=>{
      assert.equal(method,'thread/list')
      assert.deepEqual(params,{modelProviders:[],useStateDbOnly:true,limit:20,archived:false})
      queries++
      const t={status:{type:'notLoaded'},name:'历史会话',preview:'PRIVATE',cwd:'PRIVATE'}
      return {data:[{...t,id:'old'},{...t,id:a.id},{...t,id:'child',parentThreadId:'old'},
        {...t,id:'side',attachedToThreadId:'old'},{...t,id:'agent',source:{subAgent:{}}}]}
    }
    await state.recent(recent,1000)
    await state.recent(recent,3000)
    assert.equal(queries,1)
    assert.deepEqual(state.summary(),[
      {source:'remote',title:titles?'优化桌宠':'',state:'waiting'},
      {source:'remote',title:titles?'历史会话':'',state:'unloaded'}
    ])
    assert.equal(room.snapshot().running,1)
    state.disconnect()
    assert.deepEqual(state.summary(),[])
    assert.equal(room.snapshot().running,0)
  }
})

test('ignore historical completions, input vs approval, no progress or duplicate bubbles',async()=>{
  const {room,bubbles,add,scan}=fixture()
  const a=add('a','old')
  await scan()
  assert.deepEqual(bubbles(),[])
  a.turn.id='new'
  active(a);await scan()
  assert.equal(room.snapshot().running,1)
  assert.deepEqual(bubbles(),[])
  active(a,'waitingOnApproval')
  await scan();await scan()
  assert.deepEqual(bubbles(),['优化桌宠 · 需要你审批'])
  active(a,'waitingOnUserInput');await scan();await scan()
  assert.deepEqual(bubbles(),['优化桌宠 · 需要你回答'])
  active(a);await scan()
  assert.deepEqual(bubbles(),[])
  settle(a);await scan();await scan()
  assert.deepEqual(bubbles(),['优化桌宠 · 本轮已完成'])
  assert.equal(room.snapshot().recent.length,3)
  assert.equal(room.snapshot().running,0)
  assert(!JSON.stringify(room.snapshot()).includes('PRIVATE'))
})
test('loaded non-default providers report input, approval and completion without reading items',async()=>{
  const {room,add,scan,bubbles}=fixture()
  add('baseline','old')
  await scan()
  const other=add('other','t1')
  other.modelProvider='alternate'
  const child=add('child','t2')
  child.modelProvider='alternate';child.parentThreadId=other.id
  active(other,'waitingOnUserInput');active(child,'waitingOnApproval')
  assert.equal(await scan(),2)
  assert.deepEqual(bubbles(),['优化桌宠 · 需要你回答'])
  active(other,'waitingOnApproval');await scan()
  assert.deepEqual(bubbles(),['优化桌宠 · 需要你审批'])
  settle(other);await scan();await scan()
  assert.deepEqual(bubbles(),['优化桌宠 · 本轮已完成'])
  assert.deepEqual(room.snapshot().recent.map(i=>i.kind||i.phase),['done','approval','input'])
})
test('three concurrent sessions, an existing pending approval, cancellation, unload and privacy',async()=>{
  const {room,threads,bubbles,add,scan}=fixture(false)
  const a=add('a','a1'),b=add('b','b1'),c=add('c','c1')
  add('child','child').parentThreadId='a'
  active(a,'waitingOnApproval');active(b,'waitingOnUserInput');active(c)
  assert.equal(await scan(),3)
  assert.equal(room.snapshot().running,3)
  assert.deepEqual(bubbles().sort(),['需要你回答','需要你审批'].sort())
  settle(a,'interrupted');settle(b,'failed');threads.splice(2,1)
  await scan()
  assert.deepEqual(bubbles(),[])
  assert.equal(room.snapshot().running,0)
  assert(!JSON.stringify(room.snapshot()).includes('优化桌宠'))
})
test('catch completed turns between polls, never infer success from idle alone',async()=>{
  const {add,scan,room}=fixture()
  const a=add('a','old')
  await scan()
  a.turn.id='fast';a.updatedAt++
  const b=add('b','first');b.turn.completedAt=103
  add('c','historical')
  await scan();await scan()
  assert.deepEqual(room.snapshot().recent.map(i=>i.phase),['done','done'])
  a.turn.id='stopped';a.updatedAt++;settle(a,'interrupted')
  b.turn.id='failed';b.updatedAt++;settle(b,'failed')
  await scan()
  assert.equal(room.snapshot().recent.length,2)
})
test('WebSocket over SSH pipes ignores interactive server requests, reconnects once and stops cleanly',async t=>{
  const httpServer=http.createServer()
  const sockets=new WebSocketServer({server:httpServer})
  const commands=[]
  sockets.on('connection',ws=>{
    ws.on('message',data=>{
      const {id,method}=JSON.parse(data)
      commands.push(method)
      if(method==='initialized'){
        ws.send(JSON.stringify({id:9,method:'item/commandExecution/requestApproval',params:{}}))
        return
      }
      const result=method==='initialize'?{}:{data:[]}
      ws.send(JSON.stringify({id,result}))
    })
  })
  let starts=0,kills=0
  const start=(_exe,args)=>{
    starts++
    assert.deepEqual(args,observerArgs('devbox'))
    const stdin=new PassThrough(),stdout=new PassThrough()
    const remote=Duplex.from({readable:stdin,writable:stdout})
    httpServer.emit('connection',remote)
    return Object.assign(new EventEmitter(),{stdin,stdout,stderr:new PassThrough(),kill(){kills++;remote.destroy()}})
  }
  let ready=0
  const watch=observer(new Room(),msg=>{if(msg.startsWith('只读已连接'))ready++},{host:'devbox',start})
  t.after(()=>{watch.close();sockets.close();httpServer.close()})
  watch.open()
  for(let i=1;i<=2;i++){
    for(let j=0;j<100&&ready<i;j++)await delay(10)
    assert.equal(ready,i)
    if(i===1)watch.reconnect()
  }
  watch.close()
  assert.equal(starts,2);assert.equal(kills,2)
  assert.deepEqual(commands,Array(2).fill(['initialize','initialized','thread/loaded/list','thread/list']).flat())
})

test('metadata-only SSH work rotates until a disconnect, then returns to sleep',async()=>{
  const {state,room,add,scan}=fixture()
  active(add('thread','a'))
  await scan()
  const first=room.snapshot().pets.gpt
  assert.equal(first.phase,'work')
  // Three 2s polls must not cut off the slower laptop animation.
  await scan();await scan();await scan()
  assert.equal(room.snapshot().pets.gpt.action,first.action)
  await scan()
  assert.notEqual(room.snapshot().pets.gpt.action,first.action)
  state.disconnect()
  assert.equal(room.snapshot().running,0)
  assert(room.snapshot().pets.gpt.asleep)
  assert.deepEqual(room.recent,[])
})
