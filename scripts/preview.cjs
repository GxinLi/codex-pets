'use strict'
// Assemble a shareable HTML preview, with no runtime dependency or network requests.
const fs = require('node:fs')
const path = require('node:path')
const {ids} = require('../plugins/codex-pet/public/room.js')
const root = path.resolve(__dirname,'../plugins/codex-pet/public')
const read = file => fs.readFileSync(path.join(root,file),'utf8')
const data = (file,mime='image/webp') => 'data:'+mime+';base64,'+fs.readFileSync(path.join(root,file)).toString('base64')
const {createCanvas}=require('@napi-rs/canvas')
const sharp=require('sharp')
const {character,motion}=require('./export.cjs')
// One small sheet per character replaces 34 live canvas renders in the picker.
// The order follows the action registry, including third-party additions.
async function thumbnails(id){
  const draw=await character(id),keys=Object.keys(motion.stills)
  const side=96,cols=6
  const image=createCanvas(cols*side,Math.ceil(keys.length/cols)*side)
  const c=image.getContext('2d')
  for(const [index,key] of keys.entries()){
    const n=motion.stills[key]
    c.save();c.translate(index%cols*side,Math.floor(index/cols)*side)
    c.scale(side/320,side/320)
    draw(c,motion.sample(id,key,n*motion.lengths[key],n*5),key)
    c.restore()
  }
  await sharp(image.toBuffer('image/png')).webp({quality:90}).toFile(path.join(root,'rig/'+id+'-thumbs.webp'))
}
function assemble(){
  const files={}
  for(const id of ids){
    for(const suffix of ['','-thumbs']){
      const file='rig/'+id+suffix+'.webp'
      files[file]=data(file)
    }
  }
  const page=read('index.html')
  const scripts=Array.from(page.matchAll(/<script defer src="([^"]+)"><\/script>/g),m=>'<script>'+read(m[1])+'</script>').join('\n')
  const html = page
    .replace('<link rel="stylesheet" href="room.css">',()=>'<style>'+read('room.css').replace('url(meadow.webp)','url('+data('meadow.webp')+')')+'</style>')
    .replaceAll('mark.svg',data('mark.svg','image/svg+xml'))
    .replace(/\s*<script defer src="[^"]+"><\/script>/g,'')
    .replace('</body>',()=>'<script>window.framesByPath='+JSON.stringify(files)+'</script>\n'+scripts+'\n</body>')
  return html
}
async function build(){
  for(const id of ids)await thumbnails(id)
  const html=assemble()
  fs.mkdirSync(path.resolve(__dirname,'../preview'),{recursive:true})
  fs.writeFileSync(path.resolve(__dirname,'../preview/pet.html'),html)
}
module.exports={assemble}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
