'use strict'
// A read-only connection check. No web server, state directory or titles.
const {setTimeout:delay}=require('node:timers/promises')
const {create,runtimeDir}=require('../plugins/codex-pet/app/server.cjs')
const {settings}=require('../plugins/codex-pet/app/config.cjs')

async function check(){
  const options=settings(runtimeDir)
  if(!['auto','observer'].includes(options.mode))throw Error('请使用 auto 或 observer 检查 Codex 会话。')
  const service=create({directory:null,port:0,titles:false})
  try{
    await service.observe({...options,titles:false})
    const until=Date.now()+(options.mode==='observer'?22000:5000)
    let state,ready=false
    do{
      await delay(250)
      state=service.state()
      const {desktop,index,ssh}=state.connections
      ready=options.mode==='observer'?(desktop||index)&&ssh:desktop||index
      if(ready)break
    }while(Date.now()<until)
    console.log(state.connection)
    for(const [key,label] of [['local','本机'],['remote','远程']]){
      const list=state.sessions.filter(s=>s.source===key)
      const count=phase=>list.filter(s=>s.state===phase).length
      console.log(label,list.length,'· 进行中',count('active'),'· 等待',count('waiting'),
        '· 空闲',count('idle'),'· 未加载',count('unloaded'))
    }
    if(!ready)process.exitCode=1
  }finally{service.close()}
}
check().catch(error=>{console.error(error.message);process.exitCode=1})
