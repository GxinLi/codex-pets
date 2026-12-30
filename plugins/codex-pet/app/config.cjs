'use strict'
const fs=require('node:fs')
const path=require('node:path')

function portNumber(value){
  const n=Number(value)
  if(!Number.isInteger(n)||n<1||n>65535)throw Error('端口必须是 1 到 65535 之间的整数。')
  return n
}
function sshHost(value){
  // A single destination argument, never SSH flags or a shell command.
  if(typeof value!=='string'||!/^(?:[\w.][\w.-]*@)?[\w][\w.-]{0,252}$/.test(value))
    throw Error('请在 pet.config.json 填写有效 SSH 别名，例如 devbox。')
  return value
}
function settings(runtime,env=process.env){
  const file=path.resolve(runtime,'../pet.config.json')
  const cfg=env.CODEX_PET_MODE!=='standalone'&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')):{}
  const dest=env.CODEX_PET_SSH_HOST??cfg.sshHost??''
  const mode=env.CODEX_PET_MODE??cfg.mode??'auto'
  if(mode==='standalone')return {mode,host:'',remotePort:47431,titles:false}
  if(!['auto','standalone','observer','hooks'].includes(mode))throw Error('mode 应为 auto、standalone、observer 或 hooks。')
  if(mode==='observer'&&!dest)throw Error('请为 observer 模式指定 sshHost。')
  return {
    mode,
    // Old installations may still have an alias. Only explicit compatibility
    // modes are allowed to spawn a separate SSH client.
    host:mode==='auto'||dest===''?'':sshHost(dest),
    remotePort:portNumber(env.CODEX_PET_REMOTE_PORT??cfg.remotePort??47431),
    titles:env.CODEX_PET_TITLES!==undefined?env.CODEX_PET_TITLES==='1':cfg.sessionTitles!==false
  }
}
module.exports={portNumber,sshHost,settings}
