// Split only at transparent gutters. Keep the generated pixels and alpha in each tile.
const sharp = require('sharp')
const fs = require('node:fs')
const path = require('node:path')
process.chdir(path.join(__dirname, '..'))
const ids = ['gpt', 'claude', 'deepseek']
const sourceCounts = {
  idle:2, wave:2, work:2, think:2, ask:2, done:2, sleep:2, walk:2,
  tea:4, ramen:4, dance:4, special:4
}
const size = 320
function bounds(alpha, w, h, vertical) {
  const n = vertical ? w : h
  const counts = new Array(n).fill(0)
  for (let i = 0; i < alpha.length; i++) {
    if (alpha[i] > 45) counts[vertical ? i % w : Math.floor(i / w)]++
  }
  return [0, ...[1,2,3].map(k => {
    const mid = Math.round(n * k / 4)
    const search = Array.from({length: 65}, (_, i) => mid - 32 + i)
    function cost(i) { return (counts[i-1]+counts[i]+counts[i+1])*100 + Math.abs(i-mid) }
    const p = search.sort((a,b) => cost(a)-cost(b))[0]
    if (counts[p] > 0) console.warn('Check gutter', vertical ? 'x' : 'y', p, counts[p])
    return p
  }), n]
}
// A sheet's visual grid may have a different pitch from the PNG dimensions.
// Register consecutive poses against the same anchor instead of moving the
// entire character sideways each time they blink or raise a cup.
function register(frame,dx,dy){
  let left=size,top=size,right=0,bottom=0
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if (frame[(y*size+x)*4+3] < 36) continue
    left=Math.min(x,left); right=Math.max(x,right)
    top=Math.min(y,top); bottom=Math.max(y,bottom)
  }
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
  dx=clamp(dx,2-left,size-3-right)
  dy=clamp(dy,2-top,size-3-bottom)
  const output=Buffer.alloc(frame.length)
  for(let y=Math.max(0,-dy);y<size-Math.max(dy,0);y++){
    const start=(y*size+Math.max(0,-dx))*4
    frame.copy(output,start+4*(dy*size+dx),start,start+(size-Math.abs(dx))*4)
  }
  return output
}
const anchors = {
  'gpt': [[-20,-7,5,17],[-3,3,6,12]],
  'gpt-play': [[-20,-8,3,15],[-1,8,6,5]],
  'claude': [[-12,-10,-9,-7],[2,10,8,14]],
  'claude-play': [[-18,-13,-8,1],[-5,7,7,1]],
  'deepseek': [[-7,-7,-7,-6],[3,10,7,14]],
  'deepseek-play': [[-8,-7,-7,-6],[-5,1,5,-1]]
}
async function tiles(file) {
  const [dx,dy]=anchors[path.basename(file,'.png')]
  const { data, info } = await sharp(file).extractChannel('alpha').raw().toBuffer({ resolveWithObject:true })
  const xs = bounds(data, info.width, info.height, true)
  const ys = bounds(data, info.width, info.height, false)
  const frames = []
  console.log(file, xs, ys)
  for (let i = 0; i < 16; i++) {
    const row = i>>2, col = i%4, left = xs[col], top = ys[row]
    const raw = await sharp(file).extract({ left,top,width:xs[col+1]-left,height:ys[row+1]-top })
      .resize(size,size,{fit:'contain',background:'#0000'}).raw().toBuffer()
    // Remove near-transparent encoder noise in the gutters before compression.
    for (let k=3; k<raw.length; k+=4) {
      if (raw[k] <= 14) raw.fill(0,k-3,k+1)
    }
    frames.push(register(raw,dx[col],dy[row]))
  }
  return frames
}
async function build(id) {
  const out = 'art/frames/' + id
  fs.mkdirSync(out,{recursive:true})
  const frames = await tiles('art/sheets/'+id+'.png')
  const extra = 'art/sheets/'+id+'-play.png'
  if (fs.existsSync(extra)) frames.push(...await tiles(extra))
  for (const [name,count] of Object.entries(sourceCounts)) {
    const batch = frames.splice(0, count)
    if (batch.length!==count) throw Error('Missing source poses '+id+'/'+name)
    const raw = {width:size,height:size,channels:4}
    for (const [i,frame] of batch.entries()) {
      await sharp(frame,{raw}).png().toFile(out+'/'+name+'-'+(i+1)+'.png')
    }
  }
}
if (require.main === module) (async()=>{
  for(const id of ids) await build(id)
  await sharp('art/meadow.png').webp({quality:91}).toFile('plugins/codex-pet/public/meadow.webp')
  await sharp('art/frames/deepseek/idle-1.png').resize(128).png().toFile('plugins/codex-pet/public/icon.png')
})()
module.exports = { ids }
