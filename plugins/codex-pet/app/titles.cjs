'use strict'
function shortTitle(value){
  if(typeof value!=='string')return ''
  let title=value.split(/[\r\n]/,1)[0].replace(/[\p{Cc}\p{Cf}]/gu,' ')
    .replace(/[#*_~]+/g,' ').replace(/\s+/g,' ').trim()
  if(!title||/https?:|(?:^|\s)(?:[A-Za-z]:[\\/]|~?\/)|\b(?:sk-|ghp_|token\b|password\b|bearer\b)|[a-z0-9_-]{30,}|密钥|密码/i.test(title))return ''
  title=title.replace(/^(?:请帮我|请你|帮我|请|关于)\s*/u,'')
    .split(/\s+[|·—]\s+|[，。！？：；]/u,1)[0].trim()
  let width=0,out=''
  for(const c of title){
    width+=c.codePointAt(0)>255?2:1
    if(width>24)return out.trimEnd()+'…'
    out+=c
  }
  return out
}

// Keep both functions self-contained. The same fixed lookup runs locally or
// over the authenticated SSH channel. Only the display name ever leaves it.
function sessionName(sid,home){
  const fs=require('node:fs'),path=require('node:path')
  const {createHash}=require('node:crypto')
  if(!/^[a-f0-9]{16}$/.test(sid))return ''
  const root=home||process.env.CODEX_HOME||path.join(require('node:os').homedir(),'.codex')
  let fd
  try{
    fd=fs.openSync(path.join(root,'session_index.jsonl'),'r')
    const stat=fs.fstatSync(fd)
    if(!stat.isFile())return ''
    // Search newest names first. Bound the I/O even for long-lived profiles.
    const data=Buffer.alloc(Math.min(stat.size,2*1024*1024))
    const size=fs.readSync(fd,data,0,data.length,stat.size-data.length)
    const lines=data.toString('utf8',0,size).split('\n')
    for(let i=lines.length-1;i>=0;i--){
      if(!lines[i]||lines[i].length>8192)continue
      let entry
      try{entry=JSON.parse(lines[i])}catch{continue}
      if(typeof entry?.id!=='string'||createHash('sha256').update(entry.id).digest('hex').slice(0,16)!==sid)continue
      if(typeof entry.thread_name!=='string')return ''
      return shortTitle(entry.thread_name)
    }
  }catch{
    // Metadata is optional. Never fall back to user messages or transcripts.
  }finally{if(fd!==undefined)fs.closeSync(fd)}
  return ''
}

function serve(){
  const lines=require('node:readline').createInterface({input:process.stdin})
  lines.on('line',sid=>{
    if(!/^[a-f0-9]{16}$/.test(sid))return
    process.stdout.write('PET '+sid+' '+JSON.stringify(sessionName(sid))+'\n')
  })
}

// POSIX SSH host. This command is invariant: requests are data on stdin,
// never shell arguments. No helper files or background daemon on the host.
const source=shortTitle.toString()+'\n'+sessionName.toString()+'\n;('+serve.toString()+')()'
const remoteCommand='PATH="$PATH:$HOME/n/bin:$HOME/.local/bin"; export PATH; '+ "exec node -e '"+source.replaceAll("'","'\\''")+"'"

function channel(proc){
  const pending=new Map()
  let active=true
  const lines=require('node:readline').createInterface({input:proc.stdout})
  function finish(sid,value=''){
    const entry=pending.get(sid)
    if(!entry)return
    clearTimeout(entry.timeout)
    pending.delete(sid)
    entry.resolve(value)
  }
  lines.on('line',line=>{
    const m=/^PET ([a-f0-9]{16}) (.{1,256})$/.exec(line)
    if(!m||!pending.has(m[1]))return
    try{
      const title=JSON.parse(m[2])
      finish(m[1],typeof title==='string'?title:'')
    }catch{finish(m[1])}
  })
  function close(){
    if(!active)return
    active=false
    lines.close()
    for(const sid of pending.keys())finish(sid)
  }
  proc.stdin.on('error',close)
  proc.once('close',close)
  function lookup(sid){
    if(!active||!/^[a-f0-9]{16}$/.test(sid))return ''
    if(pending.has(sid))return pending.get(sid).promise
    if(pending.size>=16)return ''
    const entry={}
    entry.promise=new Promise(resolve=>{entry.resolve=resolve})
    entry.timeout=setTimeout(()=>finish(sid),1400)
    pending.set(sid,entry)
    proc.stdin.write(sid+'\n')
    return entry.promise
  }
  return {lookup,close}
}
module.exports={shortTitle,sessionName,remoteCommand,channel}
