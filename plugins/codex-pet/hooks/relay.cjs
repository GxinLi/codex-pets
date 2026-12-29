'use strict'
const http = require('node:http')
const { createHash } = require('node:crypto')

const phases = Object.freeze({
  UserPromptSubmit: 'think', PreToolUse: 'work', PostToolUse: 'think',
  PreCompact: 'compact', PostCompact: 'think', PermissionRequest: 'ask',
  Stop: 'done', Interrupt: 'interrupt', SessionEnd: 'end'
})
function digest(value) {
  return createHash('sha256').update(String(value)).digest('hex').slice(0, 16)
}

function reduceHook(hook) {
  if (!hook || !Object.hasOwn(phases, hook.hook_event_name) || hook.agent_id) return null
  let phase = phases[hook.hook_event_name]
  if (phase === 'work') {
    if (/^(apply_patch|Edit|Write)$/i.test(hook.tool_name)) phase = 'edit'
    else if (/^(Bash|shell|exec_command)$/i.test(hook.tool_name)) phase = 'run'
    else if (/^request_user_input(_async)?$/.test(hook.tool_name)) phase = 'ask'
  }
  // Allow-list only. Never relay transcripts, tool inputs, messages or filesystem paths.
  return { phase, sid: digest(hook.session_id || 'local'), tid: hook.turn_id ? digest(hook.turn_id) : '' }
}

function post(path, data) {
  return new Promise((resolve, reject) => {
    const request = http.request({
      hostname: '127.0.0.1', port: Number(process.env.CODEX_PET_PORT || 47431),
      path, method: 'POST', agent: false,
      headers: { 'Content-Type': 'application/json', 'X-Pet-Client': '1' }
    }, response => {
      response.resume()
      if (response.statusCode === 204) resolve()
      else reject(new Error('HTTP ' + response.statusCode))
    })
    const limit = setTimeout(() => request.destroy(new Error('timeout')), 400)
    request.once('close', () => clearTimeout(limit))
    request.once('error', reject)
    request.end(JSON.stringify(data))
  })
}

async function run() {
  try {
    const parts = []
    let total = 0
    for await (const part of process.stdin) {
      total += part.length
      if (total <= 16 * 1024 * 1024) parts.push(part)
    }
    if (total > 16 * 1024 * 1024) return
    const event = reduceHook(JSON.parse(Buffer.concat(parts).toString('utf8')))
    if (event) await post('/hook', event)
  } catch {
    // The pet can be offline. A hook must never interrupt Codex or change its output.
  }
}
module.exports = { reduceHook, run, post, phases }
if (require.main === module) run()
