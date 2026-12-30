'use strict'
const { post, reduceHook } = require('../hooks/relay.cjs')
const { defaultPort } = require('./server.cjs')
const { setTimeout: sleep } = require('node:timers/promises')
const { randomUUID } = require('node:crypto')

async function main([type,id='all',...rest]) {
  if (type === 'status') {
    const res = await fetch('http://127.0.0.1:'+defaultPort+'/status',{signal:AbortSignal.timeout(2000)})
    console.log(JSON.stringify(await res.json(),null,2))
    return
  }
  if (type === 'demo') {
    const turn_id = randomUUID()
    for (const [name,tool,delay] of [
      ['UserPromptSubmit','',2000],['PreToolUse','apply_patch',2300],
      ['PermissionRequest','Bash',3000],['PostToolUse','Bash',1500],['Stop','',0]
    ]) {
      console.log('演示 · '+name)
      const hook = { hook_event_name:name, session_id:'demo',turn_id,tool_name:tool }
      await post('/hook',{...reduceHook(hook),sid:'decade0000000000'})
      await sleep(delay)
    }
    return
  }
  if(type==='size'&&rest.length)return post('/control',{type,id,value:Number(rest[0])})
  const value = ['interval','size'].includes(type) ? Number(id) :
    ['roam','autoSleep','linkCodex'].includes(type) ? id === 'on' : rest.join(' ')
  await post('/control',{type,id:type==='size'?'all':id,value})
}
main(process.argv.slice(2)).catch(err => {
  console.error(err.message === 'HTTP 400' ? '请检查动作、成员和数值，至少保留一只桌宠。' :
    '无法连接桌角小队，请先启动桌宠并检查端口。')
  process.exitCode = 1
})
