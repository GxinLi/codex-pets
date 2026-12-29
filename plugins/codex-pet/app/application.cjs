'use strict'
const net=require('node:net')
const path=require('node:path')
const os=require('node:os')
const {randomUUID}=require('node:crypto')
const {activity}=require('./activity.cjs')
const {localTurns}=require('./local.cjs')

function endpoint(home,platform=process.platform){
  return platform==='win32'?String.raw`\\.\pipe\codex-ipc`:path.join(home,'ipc','ipc.sock')
}
function frame(message){
  const bytes=Buffer.from(JSON.stringify(message))
  const header=Buffer.alloc(4)
  header.writeUInt32LE(bytes.length)
  return Buffer.concat([header,bytes])
}
// A pipe read may split the length or contain several frames. Large Desktop
// snapshots can include entire transcripts. Skip them without buffering them.
function decoder(receive,skipped,limit=16*1024*1024){
  const header=Buffer.alloc(4)
  let used=0,left=0,data
  return chunk=>{
    let i=0
    while(i<chunk.length){
      if(!left){
        const n=chunk.copy(header,used,i,i+4-used)
        i+=n;used+=n
        if(used<4)return
        left=header.readUInt32LE()
        if(!left||left>256*1024*1024)throw Error('Invalid IPC frame')
        data=left<=limit?Buffer.allocUnsafe(left):null
        used=0
      }
      const n=Math.min(left,chunk.length-i)
      if(data)data.set(chunk.subarray(i,i+n),data.length-left)
      i+=n;left-=n
      if(!left){
        if(data)receive(JSON.parse(data.toString('utf8')))
        else skipped()
        data=null
      }
    }
  }
}
function application(room,update,{titles=true,localOnly=false,
  home=process.env.CODEX_HOME||path.join(os.homedir(),'.codex'),
  connect=p=>net.createConnection(p),openLocal=localTurns,interval=2000,retry=2000}={}){
  const events=activity(room,{titles})
  const followed=new Map()
  let socket,client,timer,timeout,poll,db,stopped=false,delay=retry,previous='',warn=false
  function status(){
    const text=client?(warn?'Codex 已连接 · 部分状态不可用':'Codex 已连接 · '+(localOnly?'本机':'整个应用')):
      db?'本机轮次可用 · 等待 Codex 连接':'等待 Codex 桌面端连接'
    if(previous!==text){previous=text;update(text)}
  }
  function follow(hostId,conversationId,refresh=false){
    if(!client)return
    const key=JSON.stringify([hostId,conversationId])
    const sent=followed.get(key)
    if(sent&&(!refresh||Date.now()-sent.refreshed<2000))return
    if(!sent&&followed.size>=256)followed.delete(followed.keys().next().value)
    followed.set(key,{hostId,conversationId,refreshed:refresh?Date.now():0})
    socket.write(frame({type:'broadcast',sourceClientId:client,method:'thread-stream-following-changed',
      version:1,params:{hostId,conversationId,following:true}}))
  }
  function start(){
    if(stopped)return
    const requestId=randomUUID()
    let current
    function lost(){
      if(stopped||current!==socket)return
      disconnect()
      status()
      timer=setTimeout(start,delay)
      delay=Math.min(30000,delay*2)
    }
    try{current=socket=connect(endpoint(home))}catch{lost();return}
    const send=msg=>current.write(frame(msg))
    timeout=setTimeout(lost,5000)
    current.once('connect',()=>send({type:'request',method:'initialize',requestId,sourceClientId:'initializing-client',
      version:0,params:{clientType:'codex-pets'}}))
    function receive(msg){
      if(!msg||socket!==current)return
      if(msg.type==='client-discovery-request'&&typeof msg.requestId==='string'){
        send({type:'client-discovery-response',requestId:msg.requestId,response:{canHandle:false}})
        return
      }
      if(msg.type==='response'&&msg.requestId===requestId&&!client){
        if(msg.resultType!=='success'||typeof msg.result?.clientId!=='string'||!msg.result.clientId){lost();return}
        clearTimeout(timeout)
        client=msg.result.clientId;delay=retry;warn=false
        // Previously active remote threads may not send a fresh discovery
        // broadcast when only our end of the pipe was interrupted.
        const subscriptions=[...followed.values()]
        followed.clear()
        for(const {hostId,conversationId} of subscriptions)follow(hostId,conversationId)
        status()
        return
      }
      if(!client||msg.type!=='broadcast'||msg.sourceClientId===client)return
      const {method,params}=msg
      if(method==='ipc-connection-reset'){lost();return}
      const {conversationId:id,hostId:host}=params||{}
      if(typeof id!=='string'||!id||id.length>256||typeof host!=='string'||!host||host.length>512||
         localOnly&&host!=='local')return
      if(method==='thread-archived'){
        events.archive(host,id)
        followed.delete(JSON.stringify([host,id]))
      }else if(method==='thread-stream-following-status-requested'||method==='thread-read-state-changed'||
        method==='thread-queued-followups-changed'||method==='thread-unarchived'||
        method==='thread-stream-following-changed'&&params.following===true){
        follow(host,id,method==='thread-stream-following-status-requested')
      }else if(method==='thread-stream-state-changed'&&params.change){
        const result=events.stream(host,id,msg.sourceClientId,params.change)
        if(result!=='ignore')follow(host,id,result==='resync')
      }
    }
    const decode=decoder(receive,()=>{warn=true;status()})
    current.on('data',bytes=>{try{decode(bytes)}catch{lost()}})
    current.once('error',lost)
    current.once('close',lost)
  }
  function scan(){
    try{
      db??=openLocal(home,titles)
      if(db)events.local(db.read(),follow)
    }catch{db?.close();db=null}
    status()
    if(!stopped)poll=setTimeout(scan,db?interval:15000)
  }
  function disconnect(){
    clearTimeout(timer);clearTimeout(timeout)
    const old=socket
    client=null;socket=undefined
    if(stopped)followed.clear()
    old?.destroy()
    events.disconnect()
  }
  return {
    open(){start();scan()},
    reconnect(){disconnect();delay=retry;status();start()},
    close(){stopped=true;clearTimeout(poll);disconnect();db?.close();db=null}
  }
}
module.exports={application,endpoint,frame,decoder}
