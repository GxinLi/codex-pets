'use strict'
// Keep only the fields needed to interpret Desktop snapshots and structural
// patches. In particular, never apply a patch to a chat item, prompt or path.
const {createHash}=require('node:crypto')
const {shortTitle}=require('./titles.cjs')

const digest=value=>createHash('sha256').update(value).digest('hex').slice(0,16)
const token=value=>typeof value==='string'&&value.length<=256?value:''
const turn={turnId:token,id:token,status:token}
const entities=Symbol('entities')
const index=k=>Number.isSafeInteger(k)&&k>=0&&k<4096
function schema(titles){
  return {
    title:titles?shortTitle:()=>'',parentThreadId:Boolean,agentNickname:Boolean,
    source:s=>!!(s?.subAgent||s?.subagent||s?.internal),threadSource:token,
    threadRuntimeStatus:{type:token,activeFlags:[token]},
    requests:[{method:token,params:{turnId:token}}],
    turns:[turn],turnHistory:{kind:token,history:{
      entitiesByKey:entities,islands:[{entries:[{value:token}]}]
    }}
  }
}
function field(shape,key){
  if(shape===entities)return token(key)?turn:null
  if(Array.isArray(shape))return index(key)?shape[0]:null
  return typeof shape==='object'&&shape&&typeof key==='string'&&Object.hasOwn(shape,key)?shape[key]:null
}
function project(shape,value){
  if(typeof shape==='function')return shape(value)
  if(Array.isArray(shape))return Array.isArray(value)?value.map(v=>project(shape[0],v)):[]
  const out=Object.create(null)
  if(!value||typeof value!=='object')return out
  for(const k of Object.keys(value)){
    const sub=field(shape,k)
    if(sub)out[k]=project(sub,value[k])
  }
  return out
}
// Desktop uses Immer paths. Walk the allowlist before touching any object.
// Ignore text deltas even when their parent item isn't present in memory.
function patch(state,shape,{op,path,value}){
  if(!Array.isArray(path)||!['replace','add','remove'].includes(op))return
  if(!path.length){
    if(op!=='remove')return project(shape,value)
    return
  }
  let node=state
  for(const [i,key] of path.entries()){
    shape=field(shape,key)
    if(!shape)return
    if(i!==path.length-1){node=node?.[key];continue}
    if(!node)throw Error('missing patch base')
    if(Array.isArray(node)){
      if(key>node.length||op!=='add'&&key===node.length)throw Error('patch out of range')
      if(op==='remove')node.splice(key,1)
      else if(op==='add')node.splice(key,0,project(shape,value))
      else node[key]=project(shape,value)
    }else if(op==='remove')delete node[key]
    else node[key]=project(shape,value)
  }
}
function latest(state){
  const tail=state.turns?.at(-1)
  if(tail)return tail
  const h=state.turnHistory?.history
  if(!h)return
  for(let i=(h.islands?.length||0)-1;i>=0;i--){
    const entries=h.islands[i]?.entries
    for(let j=(entries?.length||0)-1;j>=0;j--){
      const item=h.entitiesByKey?.[entries[j].value]
      if(item)return item
    }
  }
}
function waiting(state,id){
  const flags=state.threadRuntimeStatus?.activeFlags||[]
  if(flags.includes('waitingOnApproval'))return 'approval'
  if(flags.includes('waitingOnUserInput'))return 'input'
  for(const r of state.requests||[]){
    if(r.params?.turnId&&r.params.turnId!==id)continue
    if(r.method==='item/tool/requestUserInput')return 'input'
    if(['item/commandExecution/requestApproval','item/fileChange/requestApproval','item/permissions/requestApproval'].includes(r.method))return 'approval'
  }
  return ''
}

function activity(room,{titles=true}={}){
  const shape=schema(titles)
  const sessions=new Map()
  let lastScan
  function forget(sid){
    if(sessions.get(sid)?.running)room.event({phase:'end',sid,tid:''})
    sessions.delete(sid)
  }
  function session(host,id){
    // Local hooks and Desktop share identifiers. Remote hosts get separate
    // namespaces, even when two workspaces are copies of the same profile.
    const local=host==='local'
    const sid=digest(local?id:JSON.stringify([host,id]))
    let s=sessions.get(sid)
    if(!s){
      if(sessions.size>=256){
        const victim=[...sessions.values()].find(v=>!v.running)||sessions.values().next().value
        forget(victim.sid)
      }
      s={sid,local,tid:'',running:false}
    }
    sessions.delete(sid)
    sessions.set(sid,s)
    return s
  }
  function accept(s,id,status,kind,title,recent=false){
    const tid=digest(id)
    const send=phase=>room.event({sid:s.sid,tid,phase},titles&&title?()=>title:s.local&&titles?undefined:null,
      kind,s.local?'local':'remote')
    if(s.running&&s.tid!==tid)send('end')
    if(status==='inProgress')send(kind?'ask':'think')
    else if(status==='completed'&&(recent||s.running||s.tid&&s.tid!==tid))send('done')
    else if(s.running&&s.tid===tid)send('interrupt')
    s.tid=tid
    s.running=status==='inProgress'
  }
  function stream(host,id,owner,change){
    const s=session(host,id)
    const {revision,baseRevision,type}=change
    if(s.state&&s.owner===owner&&Number.isInteger(revision)&&revision<=s.revision)return
    if(type==='snapshot'){
      if(!change.conversationState)return
      s.state=project(shape,change.conversationState)
      s.owner=owner
    }else if(type==='patches'){
      if(!s.state||owner!==s.owner||!Array.isArray(change.patches)||
        (Number.isInteger(baseRevision)&&s.revision!==baseRevision)){
        s.state=null
        return 'resync'
      }
      try{
        for(const p of change.patches)s.state=patch(s.state,shape,p)||s.state
      }catch{s.state=null;return 'resync'}
    }else return
    s.revision=revision
    const state=s.state
    if(state.parentThreadId||state.agentNickname||state.source||(state.threadSource&&state.threadSource!=='user')){
      forget(s.sid)
      return 'ignore'
    }
    const t=latest(state),tid=t?.turnId||t?.id
    const runtime=state.threadRuntimeStatus?.type
    if(runtime==='systemError'||runtime==='notLoaded'){
      forget(s.sid)
      return
    }
    // An optimistic turn can lack its ID until Desktop acknowledges the start.
    if(!tid||!['inProgress','completed','failed','interrupted','cancelled'].includes(t.status))return
    accept(s,tid,t.status,t.status==='inProgress'?waiting(state,tid):'',state.title)
  }
  function local(rows,follow,now=Date.now()){
    const seen=new Set()
    for(const row of rows){
      const s=session('local',row.id)
      seen.add(s.sid)
      const signature=row.turnId+'/'+row.status
      if(row.status==='inProgress')follow('local',row.id)
      if(s.db===signature)continue
      const initial=!s.db
      s.db=signature
      // Disk can lag behind the live stream. Never let an older local row
      // replace a wait or announce an old completion after a new IPC turn.
      if(s.state&&s.tid&&s.tid!==digest(row.turnId)&&(initial||s.running||row.status!=='inProgress'))continue
      if(row.status==='inProgress'&&s.state&&s.running)continue
      const recent=!s.tid&&now-lastScan<15000&&row.completed_at>=Math.floor(lastScan/1000)&&
        row.completed_at<=Math.ceil(now/1000)
      accept(s,row.turnId,row.status,'',titles?shortTitle(row.name):'',recent)
    }
    for(const s of sessions.values())if(s.db&&!s.state&&!seen.has(s.sid))forget(s.sid)
    lastScan=now
  }
  function disconnect(){
    for(const s of sessions.values()){
      if(s.owner||s.state)forget(s.sid)
    }
  }
  return {stream,local,disconnect,archive(host,id){forget(session(host,id).sid)}}
}
module.exports={activity}
