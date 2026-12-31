'use strict'
const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')
const { Room } = require('../public/room.js')
const {sessionName}=require('./titles.cjs')

const publicDir = path.join(__dirname, '../public')
const runtimeDir = process.env.CODEX_PET_RUNTIME || path.resolve(__dirname, '../../../.runtime')
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.webp':'image/webp', '.svg':'image/svg+xml', '.png':'image/png' }
const defaultPort = Number(process.env.CODEX_PET_PORT || 47431)

function read(file) {
  try { return JSON.parse(fs.readFileSync(file,'utf8')) } catch { return null }
}
function save(file,data) {
  try {
    fs.mkdirSync(path.dirname(file),{recursive:true})
    fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2),{mode:0o600})
    fs.renameSync(file+'.tmp',file)
  } catch (err) { console.warn('本次设置仅在内存中保留。',err.message) }
}

async function handleCommand(req,res,run) {
  function reply(status){res.writeHead(status);res.end()}
  if(req.headers['x-pet-client']!=='1'||req.headers['content-type']!=='application/json')return reply(403)
  try {
    let body=''
    req.setEncoding('utf8')
    for await(const chunk of req){
      if(body.length+chunk.length>4096)return reply(413)
      body+=chunk
    }
    reply(run(JSON.parse(body))?204:400)
  } catch {reply(400)}
}

// SSH forwards to this restricted listener only. Never expose desktop preferences,
// arbitrary messages, dashboard files or event history over the reverse tunnel.
function hookReceiver(onEvent,remotePort=47431) {
  const server=http.createServer({requestTimeout:5000,headersTimeout:5000},(req,res)=>{
    if(req.headers.origin||req.headers.host!=='127.0.0.1:'+remotePort||req.headers['sec-fetch-site']){
      res.writeHead(403);return res.end()
    }
    if(req.method==='GET'&&req.url==='/status'){
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
      return res.end('{"mode":"hooks-only"}')
    }
    if(req.method!=='POST'||req.url!=='/hook'){res.writeHead(403);return res.end()}
    return handleCommand(req,res,onEvent)
  })
  return {
    listen:()=>new Promise((resolve,reject)=>{
      server.once('error',reject)
      server.listen(0,'127.0.0.1',()=>resolve(server.address().port))
    }),
    close(){server.close();server.closeAllConnections()}
  }
}

function create({port=defaultPort, directory=runtimeDir, onChange, onHome, desktop=false,
  titles=process.env.CODEX_PET_TITLES!=='0'} = {}) {
  const file = directory && path.join(directory,'settings.json')
  const clients = new Set()
  const disconnected={desktop:false,index:false,ssh:false}
  let previous = '', connection = '独立陪伴', watch, options, sessions=[],connections=disconnected
  const saved=(file && read(file)) || {}
  const demo='decade0000000000'
  const room = new Room(saved,publish,Date.now,titles?sid=>sid===demo?'桌宠演示':sessionName(sid):null,false)
  // Persist the opt-out separately from the transient IPC state. A reset
  // of sizes and gestures should never opt a user back into monitoring.
  let linkCodex=saved.linkCodex!==false
  const locked=()=>options?.mode==='standalone'
  const state = () => ({...room.snapshot(), desktop, connection, connections, sessions,
    linkCodex:linkCodex&&!locked(),linkLocked:locked()})
  function detach(){
    const old=watch
    watch=null
    sessions=[]
    connections=disconnected
    old?.close()
  }
  async function observe(config){
    options=config
    detach()
    if(!linkCodex||locked()){
      room.stopMonitoring()
      connection='独立陪伴'
      publish()
      return
    }
    const current=watch=require('./monitor.cjs').monitor(room,(status,ready,list,links)=>{
      if(watch!==current)return
      connection=status
      sessions=list||[]
      connections={...disconnected,...links}
      // A configured hook listener alone cannot confirm a Desktop connection.
      room.setLinked(ready,config.mode==='auto')
      publish()
    },{...options,titles:titles&&options.titles!==false})
    try{await current.open()}
    catch{
      if(watch!==current)return
      detach()
      room.stopMonitoring()
      connection='独立陪伴 · 连接失败'
      publish()
    }
  }
  function setLink(value){
    if(typeof value!=='boolean'||locked()||!options)return false
    if(value===linkCodex)return true
    linkCodex=value
    void observe(options)
    return true
  }
  function publish() {
    const snapshot = state()
    const preferences={...snapshot.settings,linkCodex}
    const settings = JSON.stringify(preferences)
    if (file && settings !== previous) save(file,preferences)
    previous = settings
    for (const response of clients) response.write('data: '+JSON.stringify({snapshot})+'\n\n')
    onChange?.(snapshot)
  }
  previous = JSON.stringify(saved)
  const server = http.createServer(async (req,res) => {
    const reply = (status=204, body='', mime='text/plain') => {
      res.writeHead(status,{'Content-Type':mime})
      res.end(body)
    }
    const addr = server.address()
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; object-src 'none'")
    res.setHeader('Cache-Control','no-store')
    // Protect the loopback service from cross-origin form posts, fetches and DNS rebinding.
    if (!addr || !['127.0.0.1:'+addr.port,'localhost:'+addr.port].includes(req.headers.host) ||
        (req.headers.origin && req.headers.origin !== 'http://'+req.headers.host) ||
        req.headers['sec-fetch-site'] === 'cross-site') return reply(403)
    const route = req.url.split('?')[0]
    if (req.method === 'POST' && ['/hook','/control'].includes(route)) {
      return handleCommand(req,res,data=>{
        if(route==='/control' && onHome && data.type==='home'){onHome();return true}
        if(route==='/control' && data.type==='linkCodex')return setLink(data.value)
        if(route==='/control' && data.type==='reconnect' && watch){reconnect();return true}
        if(route==='/hook' && (!linkCodex||locked()) && data.sid!==demo)return false
        return route==='/hook'?room.event(data):room.command(data)
      })
    }
    if (req.method !== 'GET') return reply(405)
    if (route === '/events') {
      res.writeHead(200,{'Content-Type':'text/event-stream','Connection':'keep-alive','X-Accel-Buffering':'no'})
      clients.add(res)
      res.on('close',()=>clients.delete(res))
      return res.write('data: '+JSON.stringify({snapshot:state()})+'\n\n')
    }
    if (route === '/status') return reply(200,JSON.stringify(state()),'application/json; charset=utf-8')
    const name = route === '/' ? 'index.html' : route.slice(1)
    if (!/^(?:[\w-]+\/)*[\w-]+\.(?:html|css|js|webp|png|svg|webm)$/.test(name)) return reply(404)
    const filePath = path.join(publicDir,name)
    if(name.endsWith('.webm')){
      // Video elements issue range requests when loading and looping.
      return fs.stat(filePath,(err,stat)=>{
        if(err||!stat.isFile())return reply(404)
        const {size}=stat,range=req.headers.range
        const bytes=range&&/^bytes=(\d+)-(\d*)$/.exec(range)
        const start=bytes?Number(bytes[1]):0
        const end=bytes?.[2]?Math.min(size-1,Number(bytes[2])):size-1
        if((range&&!bytes)||start>end){
          res.setHeader('Content-Range','bytes */'+size)
          return reply(416)
        }
        res.setHeader('Accept-Ranges','bytes')
        if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
        res.writeHead(range?206:200,{'Content-Type':'video/webm','Content-Length':end-start+1})
        const stream=fs.createReadStream(filePath,{start,end})
        stream.on('error',()=>res.destroy())
        res.on('close',()=>stream.destroy())
        stream.pipe(res)
      })
    }
    fs.readFile(filePath,(err,buf) => err ? reply(404) : reply(200,buf,types[path.extname(name)]))
  })
  const tick = setInterval(() => room.tick(),100)
  const pulse = setInterval(() => { for (const res of clients) res.write(': ping\n\n') },20000)
  tick.unref()
  pulse.unref()
  function close() {
    detach()
    clearInterval(tick)
    clearInterval(pulse)
    for (const res of clients) res.end()
    server.close()
    server.closeAllConnections()
  }
  const listen = () => new Promise((resolve,reject) => {
    server.once('error',reject)
    server.listen(port,'127.0.0.1',()=>resolve('http://127.0.0.1:'+server.address().port))
  })
  function reconnect(){
    if(watch)watch.reconnect()
    else if(options&&linkCodex&&!locked())void observe(options)
  }
  return { listen, close, room, state, observe, setLink, reconnect }
}
async function main() {
  const options=require('./config.cjs').settings(runtimeDir)
  const service = create({titles:options.titles})
  try {
    const url = await service.listen()
    await service.observe(options)
    for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>service.close())
    console.log('桌角小队已启动，请打开 '+url+'  ·  Ctrl+C 退出')
  } catch (err) {
    service.close()
    console.error(err.code === 'EADDRINUSE' ? '端口已占用。若桌宠已运行，请打开 http://127.0.0.1:'+defaultPort : err.message)
    process.exitCode = 1
  }
}
module.exports = { create, main, publicDir, runtimeDir, read, save, defaultPort, hookReceiver }
if (require.main === module) main()
