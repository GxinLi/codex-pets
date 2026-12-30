'use strict'
// Draw the launcher badge from the project's own three portraits. The tray
// has separate vector artwork with details large enough for a 16px slot.
const fs=require('node:fs')
const path=require('node:path')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const sharp=require('sharp')
const {Data}=require('resedit')
const atlas=require('../plugins/codex-pet/public/rig/atlas.js')
const root=path.resolve(__dirname,'..'),pub=path.join(root,'plugins/codex-pet/public')
const sizes=[16,20,24,32,40,48,64,96,128,256]
async function portrait(){
  const surface=createCanvas(768,768),c=surface.getContext('2d')
  c.scale(3,3)
  function tile(margin,fill){
    c.beginPath();c.roundRect(margin,margin,256-2*margin,256-2*margin,55)
    c.fillStyle=fill;c.fill()
  }
  const bg=c.createLinearGradient(20,0,200,260)
  bg.addColorStop(0,'#66c5a4');bg.addColorStop(.48,'#328a7a');bg.addColorStop(1,'#164453')
  tile(3,'#193f4b');tile(6,'#d4f4df');tile(9,bg)
  async function face(id,key,cx,cy,radius,angle,bounds){
    const source=await loadImage(path.join(pub,'rig',id+'.webp'))
    c.save();c.translate(cx,cy);c.rotate(angle)
    c.shadowBlur=15;c.shadowOffsetY=9;c.shadowColor='#112c41a8'
    c.beginPath();c.arc(0,0,radius+3.4,0,Math.PI*2);c.fillStyle='#fff5df';c.fill()
    c.shadowColor='transparent'
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.clip()
    c.fillStyle=({gpt:'#cac1df',claude:'#eaa063',deepseek:'#8facc9'})[id];c.fill()
    const [ax,ay]=atlas[id][key],[x,y,size]=bounds
    c.drawImage(source,ax+x,ay+y,size,size,-radius,-radius,2*radius,2*radius)
    c.restore()
  }
  await face('claude','wave',72,174,57,-.115,[75,24,148])
  await face('deepseek','idle',184,174,57,.115,[85,29,159])
  await face('gpt','idle',128,76,64,0,[77,12,166])
  return surface.toBuffer('image/png')
}
async function render(){
  const main=await portrait()
  const tray=fs.readFileSync(path.join(pub,'mark.svg'))
  for(const [name,source] of [['icon',main],['tray',tray]]){
    const ico=new Data.IconFile()
    for(const size of sizes){
      const image=await sharp(source,{density:288}).resize(size,size).ensureAlpha().png().toBuffer()
      ico.icons.push({data:new Data.RawIconItem(image,size,size,32)})
      if(size===(name==='icon'?256:32))fs.writeFileSync(path.join(pub,name+'.png'),image)
    }
    fs.writeFileSync(path.join(pub,name+'.ico'),Buffer.from(ico.generate()))
  }
}
if(require.main===module)render().catch(e=>{console.error(e);process.exitCode=1})
module.exports={render,sizes}
