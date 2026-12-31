'use strict'
// Attach to the existing Codex desktop daemon. Never resume a thread, answer
// a server request, subscribe to message items, or start a second app-server.
const {spawn}=require('node:child_process')
const {Duplex}=require('node:stream')
const {createHash}=require('node:crypto')
const WebSocket=require('ws')
const {sshHost}=require('./config.cjs')
const {sshExecutable,reason}=require('./follow.cjs')
const {shortTitle}=require('./titles.cjs')

function observerArgs(host){
  return ['-T','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes',
    '-o','ClearAllForwardings=yes','-o','ConnectTimeout=10',
    '-o','ServerAliveInterval=15','-o','ServerAliveCountMax=2',
    '-o','ControlMaster=no','-o','ControlPath=none',sshHost(host),
    'PATH="$PATH:$HOME/n/bin:$HOME/.local/bin:$HOME/.codex/packages/app-server-daemon/current/bin"; export PATH; exec codex app-server proxy']
}

// The proxy transports WebSocket frames over stdio. createConnection always
// returns the SSH pipes, so this URL never causes a TCP connection.
function rpc(child,disconnected){
  const socket=Duplex.from({readable:child.stdout,writable:child.stdin})
  const ws=new WebSocket('ws://localhost/',{
    createConnection:()=>socket,perMessageDeflate:false,handshakeTimeout:15000,maxPayload:8*1024*1024
  })
  const pending=new Map()
  let seq=0,closed=false,ready,fail
  const opened=new Promise((resolve,reject)=>{ready=resolve;fail=reject})
  function close(){
    if(closed)return
    closed=true
    const error=Error('proxy disconnected')
    fail(error)
    for(const call of pending.values()){clearTimeout(call.timer);call.reject(error)}
    pending.clear()
    ws.terminate()
    socket.destroy()
    child.kill()
    disconnected()
  }
  for(const stream of [child.stdin,child.stdout,child,ws])stream.once('error',close)
  ws.once('open',ready)
  ws.once('close',close)
  child.once('close',close)
  ws.on('message',data=>{
    let msg
    try{msg=JSON.parse(data.toString())}catch{return}
    // Never answer client-directed requests, including approvals.
    if(!msg||msg.method||!pending.has(msg.id))return
    const call=pending.get(msg.id)
    clearTimeout(call.timer);pending.delete(msg.id)
    if(msg.error)call.reject(Error('Unsupported Codex request '+call.method))
    else call.resolve(msg.result)
  })
  const allowed=new Set(['initialize','thread/loaded/list','thread/list','thread/turns/list'])
  async function call(method,params){
    if(!allowed.has(method))throw Error('Unsupported method')
    await opened
    if(closed)throw Error('Closed')
    return new Promise((resolve,reject)=>{
      const id=++seq
      const timer=setTimeout(()=>{pending.delete(id);reject(Error('Codex timeout'))},10000)
      pending.set(id,{resolve,reject,timer,method})
      ws.send(JSON.stringify({id,method,params}))
    })
  }
  async function initialize(){
    await call('initialize',{clientInfo:{name:'codex_pets_observer',version:require('../.codex-plugin/plugin.json').version},
      capabilities:{experimentalApi:true,requestAttestation:false}})
    ws.send(JSON.stringify({method:'initialized'}))
  }
  return {initialize,call,close}
}

const digest=id=>createHash('sha256').update(id).digest('hex').slice(0,16)
function mainThread(t){
  return typeof t?.id==='string'&&t.id&&!t.parentThreadId&&!t.attachedToThreadId&&!t.agentNickname&&
    !t.source?.subAgent&&!t.source?.subagent&&!t.source?.internal&&(!t.threadSource||t.threadSource==='user')
}
function tracker(room,titles=true,host='ssh'){
  const session=id=>digest(JSON.stringify([host,id]))
  const last=new Map()
  let lastScan,catalogAt,unloaded=[]
  function accept(thread,turn,now){
    const {id,status,name,updatedAt}=thread
    const active=status?.type==='active'
    const flags=active?status.activeFlags||[]:[]
    const kind=flags.includes('waitingOnApproval')?'approval':flags.includes('waitingOnUserInput')?'input':''
    const prev=last.get(id)
    const tid=turn?.id||''
    const phase=turn?.status||''
    const sid=session(id)
    const emit=(event,token=tid,request='')=>room.event({
      sid,tid:token?digest(token):'',phase:event
    },()=>titles?shortTitle(name):'',request,'remote')
    if(prev?.running&&prev.tid!==tid)emit('end')
    const running=phase==='inProgress'&&status?.type!=='systemError'
    // A newly created short thread may have finished before its first poll.
    // Never apply this rule on initial connection or after a long outage.
    const recent=!prev&&lastScan!==undefined&&now-lastScan<15000&&
      turn?.completedAt>=Math.floor(lastScan/1000)&&turn.completedAt<=Math.ceil(now/1000)
    if(running){
      // Repeated samples refresh the in-memory timeout without replaying cues.
      if(tid)emit(kind?'ask':'work',tid,kind)
    }else if(phase==='completed'&&tid&&(recent||prev&&(prev.tid!==tid||prev.running))){
      emit('done')
    }else if(prev?.running&&tid===prev.tid){
      emit('interrupt')
    }
    last.set(id,{tid,running,kind,updatedAt,checked:now,active,title:titles?shortTitle(name):''})
  }
  async function scan(call,now=Date.now()){
    const ids=new Set(),seen=new Set()
    let cursor
    do{
      const page=await call('thread/loaded/list',{limit:100,...(cursor?{cursor}:{})})
      for(const id of page.data)if(typeof id==='string')ids.add(id)
      cursor=page.nextCursor
    }while(cursor)
    const loaded=[...ids]
    // Only query interactive threads known to this daemon. A list response
    // may contain preview/cwd fields. Never store, log or display those.
    for(let i=0;i<loaded.length;i+=100){
      const batch=loaded.slice(i,i+100)
      // Omitting modelProviders limits results to the daemon's default
      // provider, even when includedThreadIds contains other loaded sessions.
      const page=await call('thread/list',{includedThreadIds:batch,limit:batch.length,useStateDbOnly:true,modelProviders:[]})
      const check=[]
      for(const t of page.data){
        if(!batch.includes(t.id)||!mainThread(t))continue
        seen.add(t.id)
        const prev=last.get(t.id),active=t.status?.type==='active'
        if(prev&&!prev.running&&!active&&!prev.active&&prev.updatedAt===t.updatedAt&&now-prev.checked<10000)continue
        check.push({id:t.id,name:t.name,status:t.status,updatedAt:t.updatedAt})
      }
      // Only the latest turn metadata is needed, including after a fast
      // turn that both started and finished between polls.
      for(let j=0;j<check.length;j+=6){
        await Promise.all(check.slice(j,j+6).map(async t=>{
          const result=await call('thread/turns/list',{threadId:t.id,limit:1,sortDirection:'desc',itemsView:'notLoaded'})
          accept(t,result.data[0],now)
        }))
      }
    }
    let removed=false
    for(const [id,prev] of last){
      if(seen.has(id))continue
      if(prev.running)room.event({phase:'end',sid:session(id),tid:''})
      last.delete(id)
      removed=true
    }
    if(removed)catalogAt=undefined
    lastScan=now
    return seen.size
  }
  // Desktop unloads idle threads. Show the recent names in the picker,
  // without loading their history or creating any tasks from that list.
  async function recent(call,now=Date.now()){
    if(catalogAt!==undefined&&now-catalogAt<30000)return
    catalogAt=now
    try{
      const page=await call('thread/list',{modelProviders:[],useStateDbOnly:true,limit:20,archived:false})
      unloaded=page.data.filter(t=>mainThread(t)&&t.status?.type==='notLoaded')
        .map(t=>({id:digest(t.id),title:titles?shortTitle(t.name):''}))
    }catch{unloaded=[]} // An older server may only support the loaded list.
  }
  function disconnect(){
    for(const [id,prev] of last)if(prev.running)room.event({phase:'end',sid:session(id),tid:''})
    last.clear()
    unloaded=[]
    catalogAt=undefined
    lastScan=undefined
  }
  function summary(){
    const list=[...last.values()].map(s=>({source:'remote',title:s.title,
      state:s.running?s.kind?'waiting':'active':'idle'}))
    const loaded=new Set([...last.keys()].map(digest))
    for(const {id,title} of unloaded)if(!loaded.has(id))list.push({source:'remote',title,state:'unloaded'})
    return list
  }
  return {scan,recent,disconnect,summary}
}

function observer(room,update,{host,titles=true,start=spawn,interval=1800,retry=3000}={}){
  const args=observerArgs(host)
  const state=tracker(room,titles,host)
  let client,timer,delay=retry,stopped=false,generation=0
  function connect(){
    if(stopped)return
    const ticket=++generation
    update('正在连接 Codex 会话')
    let detail='',hint='',previous=''
    function lost(){
      if(stopped||generation!==ticket)return
      generation++
      clearTimeout(timer)
      state.disconnect()
      client=null
      const why=hint||(/codex|proxy|socket|daemon/i.test(detail)?'请检查远程 Codex 版本和连接':reason(detail))
      update(why+'，'+Math.ceil(delay/1000)+' 秒后重试')
      timer=setTimeout(connect,delay)
      delay=Math.min(delay*2,60000)
    }
    let proc
    try{proc=start(sshExecutable(),args,{windowsHide:true,stdio:['pipe','pipe','pipe']})}
    catch(e){detail=e.code||'';lost();return}
    proc.stderr.on('data',b=>{detail=(detail+b.toString()).slice(-1024)})
    proc.once('error',e=>{detail+=e.code})
    const current=client=rpc(proc,lost)
    async function poll(){
      if(ticket!==generation)return
      try{
        const n=await state.scan(current.call)
        if(ticket!==generation)return
        await state.recent(current.call)
        if(ticket!==generation)return
        delay=retry
        const status='只读已连接 · 已加载 '+n+' 个会话'
        const list=state.summary(),key=JSON.stringify(list)
        if(previous!==key){update(status,true,list);previous=key}
        if(ticket===generation)timer=setTimeout(poll,interval)
      }catch{
        hint='无法读取会话，请检查远程 Codex 版本'
        current.close()
      }
    }
    current.initialize().then(poll,()=>current.close())
  }
  function disconnect(){
    generation++;clearTimeout(timer)
    state.disconnect()
    client?.close();client=null
  }
  return {open:connect,reconnect(){disconnect();delay=retry;connect()},close(){stopped=true;disconnect()}}
}
module.exports={observer,observerArgs,tracker,rpc}
