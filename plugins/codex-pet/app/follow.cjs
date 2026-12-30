'use strict'
const {spawn}=require('node:child_process')
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const path=require('node:path')
const {hookReceiver}=require('./server.cjs')
const {channel,remoteCommand}=require('./titles.cjs')
const {portNumber,sshHost}=require('./config.cjs')

// A session marker exists only while the launcher sees the desktop GUI.
// Signal zero asks whether the launcher still exists. It sends no signal.
function ownerAlive(dir,owner){
  if(!/^[1-9]\d{0,9}$/.test(owner)||!fs.existsSync(path.join(dir,'session-'+owner)))return false
  try{process.kill(Number(owner),0);return true}catch(err){return err.code==='EPERM'}
}
function sshExecutable(){
  const system=path.join(process.env.SystemRoot||'','System32','OpenSSH','ssh.exe')
  return process.platform==='win32'&&fs.existsSync(system)?system:'ssh'
}
function sshArgs(port,host,remotePort=47431,titles=false){
  return [...(titles?[]:['-N']),'-T','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes',
    '-o','ExitOnForwardFailure=yes','-o','ConnectTimeout=10',
    '-o','ServerAliveInterval=15','-o','ServerAliveCountMax=2',
    '-o','ControlMaster=no','-o','ControlPath=none',
    '-R','127.0.0.1:'+portNumber(remotePort)+':127.0.0.1:'+portNumber(port),sshHost(host),
    ...(titles?[remoteCommand]:[])]
}
function reason(detail){
  if(/ENOENT/.test(detail))return '请安装 Windows OpenSSH'
  if(/host key verification|host identification/i.test(detail))return '请先核对 SSH 主机密钥'
  if(/permission denied|authentication failed/i.test(detail))return '请配置 SSH 免交互登录'
  if(/forwarding failed|cannot listen/i.test(detail))return '远端端口转发失败，请检查旧隧道'
  if(/resolve hostname/i.test(detail))return '请检查 SSH 别名'
  return 'SSH 已断开'
}
function link(room,update,{host,remotePort=47431,titles=false,start=spawn,retry=3000}={}){
  sshHost(host);portNumber(remotePort)
  let reader,useTitles=titles
  let child,timer,hint,port,delay=retry,closed=false,received=false
  const receiver=hookReceiver(event=>{
    if(!/^[a-f0-9]{16}$/.test(event?.sid))return false
    const sid=createHash('sha256').update(host+'/'+event.sid).digest('hex').slice(0,16)
    const ok=room.event({...event,sid},reader?()=>reader.lookup(event.sid):null,'','remote')
    if(ok&&!received){received=true;clearTimeout(hint);delay=retry;update('已收到远程任务状态')}
    return ok
  },remotePort)
  function connect(){
    if(closed||child||!port)return
    clearTimeout(timer)
    received=false
    update('连接中，等待任务状态')
    const exe=sshExecutable()
    const proc=child=start(exe,sshArgs(port,host,remotePort,useTitles),
      {windowsHide:true,stdio:useTitles?['pipe','pipe','pipe']:['ignore','ignore','pipe']})
    if(useTitles)reader=channel(proc)
    hint=setTimeout(()=>{if(!received&&child===proc)update('SSH 运行中，等待插件事件')},5000)
    let detail=''
    proc.stderr?.on('data',b=>{detail=(detail+b.toString()).slice(-1800)})
    proc.once('error',e=>{detail+=e.code})
    proc.once('close',code=>{
      if(proc!==child||closed)return
      clearTimeout(hint)
      child=null
      room.endSource('remote')
      reader?.close();reader=null
      if(useTitles&&Number.isInteger(code)&&code!==255){
        useTitles=false
        update('标题索引不可用，正在切换为仅提醒')
        timer=setTimeout(connect,retry)
        return
      }
      update(reason(detail)+'，'+Math.ceil(delay/1000)+' 秒后重试')
      timer=setTimeout(connect,delay)
      delay=Math.min(delay*2,60000)
    })
  }
  function disconnect(){
    clearTimeout(timer);clearTimeout(hint)
    const old=child
    child=null
    room.endSource('remote')
    reader?.close();reader=null
    old?.kill()
  }
  return {
    async open(){port=await receiver.listen();connect()},
    reconnect(){disconnect();useTitles=titles;delay=retry;connect()},
    close(){closed=true;disconnect();receiver.close()}
  }
}
module.exports={ownerAlive,sshArgs,link,reason,sshExecutable}
