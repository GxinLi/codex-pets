'use strict'
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {ids}=require('../plugins/codex-pet/public/room.js')
const {clipsFor}=require('../plugins/codex-pet/public/rig/actions.js')
function checkClips(plugin){
  const folder=path.join(plugin,'public/clips')
  const expected=ids.flatMap(id=>clipsFor(id).map(k=>path.join(id,k+'.webm')))
  const actual=fs.readdirSync(folder,{recursive:true}).filter(file=>file.endsWith('.webm'))
  assert.deepEqual(actual.sort(),expected.sort(),'Use npm run build:clips before packaging')
}
function prepareClient(plugin){
  checkClips(plugin)
  const ws=path.dirname(require.resolve('ws/package.json'))
  assert.equal(require(path.join(ws,'package.json')).version,require('../package.json').dependencies.ws)
  assert(fs.existsSync(path.join(ws,'LICENSE')))
  fs.cpSync(ws,path.join(plugin,'node_modules/ws'),{recursive:true})
}
module.exports={checkClips,prepareClient}
