'use strict'
const {application}=require('./application.cjs')

function monitor(room,update,options){
  const {mode,host}=options
  if(mode==='standalone')return {
    open(){update('独立陪伴',false)},reconnect(){},close(){}
  }
  const sources=[]
  const statuses=new Map()
  const report=key=>(text,connected,sessions=[],links={})=>{
    statuses.set(key,{text,connected,sessions,links})
    const current=[...statuses.values()]
    const order={waiting:0,active:1,idle:2,unloaded:3}
    const list=current.flatMap(s=>s.sessions).sort((a,b)=>order[a.state]-order[b.state])
    update(current.map(s=>s.text).join(' · '),mode==='hooks'||current.some(s=>s.connected),list,
      {...statuses.get('app')?.links,ssh:!!statuses.get('ssh')?.connected})
  }
  if(mode!=='hooks'){
    sources.push(application(room,report('app'),{...options,localOnly:mode==='observer',requireDesktop:mode==='auto'}))
  }
  if(mode!=='auto'&&host){
    const ssh=mode==='observer'?require('./observer.cjs').observer:require('./follow.cjs').link
    const remote=report('ssh')
    sources.push(ssh(room,(text,ready,list)=>remote('SSH '+text,ready,list),options))
  }
  return {
    open(){
      if(mode==='hooks')report('app')('本机 Hooks 待命')
      return Promise.all(sources.map(s=>s.open()))
    },
    reconnect(){for(const s of sources)s.reconnect()},
    close(){for(const s of sources)s.close()}
  }
}
module.exports={monitor}
