'use strict'
const { spawn } = require('node:child_process')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
// A one-run opt-out works for both Electron and the browser fallback.
if(process.argv.includes('--standalone'))process.env.CODEX_PET_MODE='standalone'
const hasDisplay = process.platform !== 'linux' || process.env.DISPLAY || process.env.WAYLAND_DISPLAY
if (hasDisplay && require('node:fs').existsSync(path.join(root, 'node_modules/electron'))) {
  const child = spawn(require('electron'), [path.join(root, 'plugins/codex-pet/app/desktop.cjs')], {stdio:'inherit'})
  child.on('exit', code => process.exitCode = code || 0)
  for (const signal of ['SIGTERM','SIGINT']) process.once(signal, () => child.kill(signal))
} else {
  console.log('当前没有图形桌面或尚未安装 Electron，使用浏览器模式。')
  require('../plugins/codex-pet/app/server.cjs').main()
}
