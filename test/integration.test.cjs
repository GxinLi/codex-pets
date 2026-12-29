'use strict'
const {test} = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const {spawn} = require('node:child_process')
const {create} = require('../plugins/codex-pet/app/server.cjs')
const {phases} = require('../plugins/codex-pet/hooks/relay.cjs')
const {hooks} = require('../plugins/codex-pet/hooks/hooks.json')
const root=path.resolve(__dirname,'../plugins/codex-pet')
function relay(event,url) {
  return new Promise((resolve,reject)=>{
    const proc=spawn(hooks.Stop[0].hooks[0].command,{
      env:{...process.env,CODEX_PET_PORT:new URL(url).port,PLUGIN_ROOT:root},
      shell:true,timeout:3000
    })
    const chunks=[]
    proc.stdout.on('data',c=>chunks.push(c))
    proc.stderr.on('data',c=>chunks.push(c))
    proc.on('error',reject)
    proc.once('close',code=>resolve([code,Buffer.concat(chunks).toString()]))
    proc.stdin.end(typeof event==='string'?event:JSON.stringify(event))
  })
}
test('actual installed command handles JSON, truncated stdin, and service shutdown quietly',async t=>{
  const server=create({directory:null,port:0})
  const url=await server.listen()
  t.after(()=>server.close())
  assert.deepEqual(Object.keys(hooks).sort(),Object.keys(phases).sort())
  for(const hook_event_name of ['UserPromptSubmit','PreToolUse','PermissionRequest','Stop','Stop']){
    const input={hook_event_name,turn_id:'T',session_id:'S',prompt:'private-prompt',last_assistant_message:'private-result'}
    assert.deepEqual(await relay(input,url),[0,''])
  }
  const state=await (await fetch(url+'/status')).json()
  assert.equal(state.running,0)
  assert.equal(state.recent.length,2)
  assert.equal(state.pets.gpt.action,'done')
  assert(!JSON.stringify(state).includes('private-'))
  assert.deepEqual(await relay('{',url),[0,''])
  server.close()
  assert.deepEqual(await relay({hook_event_name:'Stop'},url),[0,''])
})
test('the local service rejects cross-site writes, oversized payloads and unknown assets',async t=>{
  const server=create({directory:null,port:0})
  const url=await server.listen()
  t.after(()=>server.close())
  const post=(body,headers={})=>fetch(url+'/control',{method:'POST',headers:{'Content-Type':'application/json','X-Pet-Client':'1',...headers},body})
  const cmd=JSON.stringify({type:'hide',id:'gpt'})
  assert.equal((await post(cmd,{origin:'https://example.com'})).status,403)
  assert.equal((await post(cmd,{'X-Pet-Client':'0'})).status,403)
  assert.equal((await post('x'.repeat(8192))).status,413)
  assert.equal((await post('{')).status,400)
  assert.equal((await fetch(url+'/%2e%2e%2fhooks/relay.cjs')).status,404)
  assert.equal((await post(cmd,{origin:url})).status,204)
  assert.deepEqual(server.state().settings.enabled,['claude','deepseek'])
})
