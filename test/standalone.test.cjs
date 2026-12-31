'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {EventEmitter}=require('node:events')
const {setTimeout:delay}=require('node:timers/promises')
const {create}=require('../plugins/codex-pet/app/server.cjs')
const {settings}=require('../plugins/codex-pet/app/config.cjs')
const {frame}=require('../plugins/codex-pet/app/application.cjs')
const {Room,durationMs,cast}=require('../plugins/codex-pet/public/room.js')

function pipe(){
  const socket=new EventEmitter()
  socket.sent=[]
  socket.write=buf=>socket.sent.push(JSON.parse(buf.subarray(4).toString()))
  socket.destroy=()=>{socket.destroyed=true;socket.emit('close')}
  socket.start=()=>{
    socket.emit('connect')
    socket.emit('data',frame({type:'response',requestId:socket.sent[0].requestId,
      resultType:'success',result:{clientId:'test'}}))
  }
  socket.turn=(revision,status,activeFlags=[])=>socket.emit('data',frame({
    type:'broadcast',sourceClientId:'owner',method:'thread-stream-state-changed',
    params:{hostId:'local',conversationId:'test',change:{type:'snapshot',revision,
      conversationState:{threadSource:'user',turns:[{turnId:'turn',status}],
        threadRuntimeStatus:{type:status==='inProgress'?'active':'idle',activeFlags}}}}
  }))
  return socket
}
const post=(url,data,route='/control')=>fetch(url+route,{method:'POST',
  headers:{'Content-Type':'application/json','X-Pet-Client':'1'},body:JSON.stringify(data)})

test('free play is automatic only while detached, manual rest and the sleep preference survive',()=>{
  let now=0
  const room=new Room({},()=>{},()=>now,null,false)
  room.command({type:'sleep',id:'claude'})
  now=4000
  room.tick()
  assert.equal(room.snapshot().pets.gpt.phase,'random')
  assert.equal(room.snapshot().pets.claude.manualSleep,true)
  room.setLinked(true)
  assert.equal(room.snapshot().pets.gpt.phase,'connected')
  assert(room.snapshot().pets.claude.manualSleep)
  now+=5000
  room.tick()
  assert(Object.values(room.snapshot().pets).every(p=>p.asleep))
  room.setLinked(false)
  assert.equal(room.snapshot().pets.gpt.asleep,false)
  assert.equal(room.snapshot().pets.claude.asleep,true)
  assert.equal(room.settings.autoSleep,true)
  room.command({type:'autoSleep',value:false})
  room.setLinked(true)
  assert.equal(room.snapshot().pets.gpt.asleep,false)
})

test('start before Desktop, connect on retry, follow approval, input and completion, survive disconnect',async t=>{
  const service=create({directory:null,port:0,desktop:true})
  t.after(()=>service.close())
  let scans=0,closed=0,available=false
  const socket=pipe()
  await service.observe({mode:'auto',retry:10,connect(){
    if(!available)throw Error('Desktop absent')
    return socket
  },openLocal(){
    scans++
    return {read:()=>[],close:()=>closed++}
  }})
  assert.equal(scans,0)
  assert.equal(service.state().linked,false)
  assert(Object.values(service.state().pets).every(p=>!p.asleep))
  available=true
  for(let i=0;i<100&&!socket.listenerCount('connect');i++)await delay(5)
  socket.start()
  assert.equal(scans,1)
  assert(service.state().linked)
  const greeting=Object.values(service.state().pets).filter(p=>!p.asleep)
  assert.equal(greeting.length,1)
  assert.equal(greeting[0].action,'done')
  assert.match(greeting[0].bubble,/Codex/)
  assert.deepEqual(service.state().recent,[])
  assert.equal(service.state().running,0)
  socket.turn(1,'inProgress',['waitingOnApproval'])
  assert.equal(service.state().pets.gpt.bubble,'需要你审批')
  socket.turn(2,'inProgress',['waitingOnUserInput'])
  assert.equal(service.state().pets.gpt.bubble,'需要你回答')
  socket.turn(3,'completed')
  assert.equal(service.state().pets.gpt.phase,'done')
  assert.deepEqual(service.state().recent.map(e=>e.kind||e.phase),['done','input','approval'])
  assert.deepEqual(socket.sent.map(m=>m.method),['initialize','thread-stream-following-changed'])
  available=false
  socket.destroy()
  assert.equal(closed,1)
  assert.equal(service.state().linked,false)
  assert.equal(service.state().pets.deepseek.asleep,false)
  assert.equal(service.state().running,0)
})

test('only an available pet greets once per connection and never displaces a request or a manual gesture',()=>{
  let now=0
  const room=new Room({},()=>{},()=>now,null,false)
  room.command({type:'play',id:'gpt',value:'camera'})
  room.command({type:'sleep',id:'claude'})
  room.setLinked(true)
  const pets=()=>room.snapshot().pets
  assert.equal(pets().gpt.action,'camera')
  assert.equal(pets().claude.manualSleep,true)
  assert.equal(pets().deepseek.phase,'connected')
  assert.match(pets().deepseek.bubble,/Codex/)
  now=3000
  room.setLinked(true)
  const until=durationMs('deepseek',cast.deepseek.connected[0])
  now=until-1
  room.tick()
  assert.equal(pets().deepseek.phase,'connected')
  now=until+1
  room.tick()
  assert(pets().deepseek.asleep)
  assert.equal(pets().deepseek.bubble,'')
  room.setLinked(false)
  room.command({type:'hide',id:'gpt'})
  room.setLinked(true)
  assert.equal(pets().deepseek.phase,'connected')
  room.event({sid:'f'.repeat(16),tid:'a'.repeat(16),phase:'ask'})
  room.setLinked(false)
  room.setLinked(true)
  assert.equal(pets().deepseek.phase,'ask')
  assert.equal(room.recent.length,1)
})

test('hooks readiness and independent mode do not announce a Desktop handshake',async t=>{
  const service=create({directory:null})
  t.after(()=>service.close())
  for(const mode of ['hooks','standalone']){
    await service.observe({mode,host:''})
    assert(Object.values(service.state().pets).every(p=>!p.bubble))
  }
})

test('a fast reattach ignores completions from before the handshake and clears local work',async t=>{
  const service=create({directory:null,port:0,titles:false})
  t.after(()=>service.close())
  const sockets=[],rows=[]
  await service.observe({mode:'auto',connect:()=>{
    const socket=pipe()
    sockets.push(socket)
    return socket
  },openLocal:()=>({read:()=>rows,close(){}})})
  rows.push({id:'a',turnId:'t',status:'inProgress'})
  sockets[0].start()
  assert.equal(service.state().running,1)
  sockets[0].destroy()
  assert.equal(service.state().running,0)
  rows[0]={...rows[0],status:'completed',completed_at:Math.floor(Date.now()/1000)}
  service.reconnect()
  sockets[1].start()
  assert.equal(service.state().linked,true)
  assert.deepEqual(service.state().recent,[])
  service.reconnect()
  service.setLink(false)
  sockets[2].emit('connect')
  assert.deepEqual(sockets[2].sent,[])
})

test('disabling the listener immediately clears a wait, blocks hooks and stays off after restart',async t=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'pets-alone-'))
  let service=create({directory,port:0})
  t.after(()=>{service.close();fs.rmSync(directory,{recursive:true,force:true})})
  const sockets=[]
  const options={mode:'auto',connect:()=>{const socket=pipe();sockets.push(socket);return socket},openLocal:()=>null}
  const url=await service.listen()
  await service.observe(options)
  sockets[0].start()
  sockets[0].turn(1,'inProgress',['waitingOnApproval'])
  assert.equal(service.state().running,1)
  assert.equal((await post(url,{type:'linkCodex',value:false})).status,204)
  assert(sockets[0].destroyed)
  assert.equal(service.state().running,0)
  assert.equal(service.state().pets.gpt.bubble,'')
  assert.equal(service.state().linkCodex,false)
  const event={phase:'done',sid:'f'.repeat(16),tid:'1'.repeat(16)}
  assert.equal((await post(url,event,'/hook')).status,400)
  assert.equal((await post(url,{...event,sid:'decade0000000000'},'/hook')).status,204)
  assert.equal((await post(url,{type:'reset'})).status,204)
  service.close()
  service=create({directory,port:0})
  await service.observe(options)
  service.reconnect()
  assert.equal(sockets.length,1)
  assert.equal(service.state().linked,false)
  assert.equal(service.state().linkCodex,false)
  assert(service.setLink(true))
  assert.equal(sockets.length,2)
  sockets[1].start()
  assert.equal(service.state().linked,true)
  sockets[1].turn(1,'completed')
  assert.equal(service.state().recent.length,0)
})

test('explicit standalone mode cannot open a socket, read an index or start SSH',async t=>{
  const service=create({directory:null,port:0})
  t.after(()=>service.close())
  const config=settings(os.tmpdir(),{CODEX_PET_MODE:'standalone',CODEX_PET_SSH_HOST:'ignored'})
  const attempts=[]
  await service.observe({...config,connect:()=>attempts.push('ipc'),openLocal:()=>attempts.push('sqlite'),start:()=>attempts.push('ssh')})
  service.reconnect()
  assert.equal(service.setLink(true),false)
  assert.equal(service.state().linkLocked,true)
  assert.equal(service.state().linkCodex,false)
  assert.deepEqual(attempts,[])
})
