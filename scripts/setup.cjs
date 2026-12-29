'use strict'
const { spawnSync } = require('node:child_process')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
for (const args of [['plugin','marketplace','add','.'],['plugin','add','codex-pets@codex-pets']]) {
  const result = spawnSync('codex', args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
  if (result.error) console.error(result.error.message)
  if (result.status !== 0) process.exit(result.status || 1)
}
console.log('请重开本地 Codex，在 /hooks 或「设置 → Hooks」中检查并信任 codex-pets。')
