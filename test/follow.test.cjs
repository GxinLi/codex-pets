'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const {setTimeout:delay}=require('node:timers/promises')
const {request}=require('node:http')
const {link,reason,sshArgs,ownerAlive}=require('../plugins/codex-pet/app/follow.cjs')
const {reduceHook}=require('../plugins/codex-pet/hooks/relay.cjs')
const {Room}=require('../plugins/codex-pet/public/room.js')
const fs=require('node:fs'),path=require('node:path')
test('only a live local owner with the matching session marker enables follow mode',t=>{
 const dir=fs.mkdtempSync(path.join(__dirname,'.test-owner-'))
 const flag=path.join(dir,'session-'+process.pid)
 t.after(()=>fs.rmdirSync(dir))
 assert(!ownerAlive(dir,'../1'))
 assert(!ownerAlive(dir,process.pid))
 fs.writeFileSync(flag,'running')
 t.after(()=>{if(fs.existsSync(flag))fs.unlinkSync(flag)})
 assert(ownerAlive(dir,process.pid))
 fs.unlinkSync(flag)
 assert(!ownerAlive(dir,process.pid))
})
test('devbox uses only an event receiver, retries failures and stops with its owner',async t=>{
 const procs=[],status=[],notices=[]
 const room=new Room({},n=>{if(n)notices.push(n)})
 let port
 function start(exe,args,opts){
   assert(opts.windowsHide)
   assert.equal(args.at(-1),'devbox')
   assert(args.includes('BatchMode=yes')&&args.includes('StrictHostKeyChecking=yes'))
   const addr=args[args.indexOf('-R')+1]
   assert.match(addr,/^127\.0\.0\.1:47431:127\.0\.0\.1:\d+$/)
   port=Number(addr.split(':').at(-1))
   const proc=new EventEmitter()
   proc.stderr=new EventEmitter()
   proc.kill=()=>{proc.killed=true;proc.emit('close')}
   procs.push(proc)
   return proc
 }
 const ssh=link(room,s=>status.push(s),{start,retry:12,host:'devbox'})
 t.after(()=>ssh.close())
 await ssh.open()
 const send=(route='/hook',data,overrides={})=>new Promise((resolve,reject)=>{
   const req=request({hostname:'127.0.0.1',port,path:route,method:data?'POST':'GET',
     headers:{Host:'127.0.0.1:47431','Content-Type':'application/json','X-Pet-Client':'1',...overrides}},
     res=>{let body='';res.on('data',s=>body+=s);res.on('end',()=>resolve([res.statusCode,body]))})
   req.on('error',reject);req.end(JSON.stringify(data))
 })
 assert.deepEqual(await send('/status'),[200,'{"mode":"hooks-only"}'])
 for(const route of ['/events','/control','/','/room.js']){
   assert.equal((await send(route,{type:'hide',id:'gpt'}))[0],403)
   assert.equal((await send(route))[0],403)
 }
 assert.equal((await send('/hook',{phase:'made-up'}))[0],400)
 assert.equal((await send('/hook',{},{Origin:'https://example.com'}))[0],403)
 for(const name of ['PermissionRequest','PermissionRequest','Stop','Stop']){
   const event=reduceHook({hook_event_name:name,turn_id:'t',session_id:'s'})
   assert.equal((await send('/hook',event))[0],204)
 }
 assert.equal(notices.length,0)
 assert.deepEqual(room.snapshot().recent.map(r=>r.phase),['done','ask'])
 assert.equal(room.snapshot().pets.gpt.action,'done')
 assert.equal(status.at(-1),'已收到远程任务状态')
 const event=reduceHook({hook_event_name:'UserPromptSubmit',turn_id:'t2',session_id:'s'})
 assert.equal((await send('/hook',event))[0],204)
 room.event({...event,sid:'b'.repeat(16)},null,'','local')
 assert.deepEqual(room.snapshot().sources,{local:1,remote:1})
 procs[0].stderr.emit('data','Permission denied (publickey)')
 procs[0].emit('close')
 assert.deepEqual(room.snapshot().sources,{local:1,remote:0})
 assert.match(status.at(-1),/免交互/)
 await delay(50)
 assert.equal(procs.length,2)
 ssh.reconnect()
 assert(procs[1].killed)
 assert.equal(procs.length,3)
 ssh.close()
 assert(procs[2].killed)
 await delay(45)
 assert.equal(procs.length,3)
 assert.throws(()=>sshArgs(0))
 assert.match(reason('remote port forwarding failed'),/端口转发/)
})
