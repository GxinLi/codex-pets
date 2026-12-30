'use strict'
const {application}=require('./application.cjs')

function monitor(room,update,options){
  const {mode,host}=options
  if(mode==='standalone')return {
    open(){update('独立陪伴',false)},reconnect(){},close(){}
  }
  const sources=[]
  const statuses=new Map()
  const report=key=>(text,connected)=>{
    statuses.set(key,text)
    update([...statuses.values()].join(' · '),mode!=='auto'||connected===true)
  }
  if(mode!=='hooks'){
    sources.push(application(room,report('app'),{...options,localOnly:mode==='observer',requireDesktop:mode==='auto'}))
  }
  if(mode!=='auto'&&host){
    const ssh=mode==='observer'?require('./observer.cjs').observer:require('./follow.cjs').link
    sources.push(ssh(room,text=>report('ssh')('SSH '+text),options))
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
