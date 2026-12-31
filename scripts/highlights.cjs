'use strict'
// Sample the actual WebM/alpha tracks at their authored speed. This also
// gives a small contact sheet for checking color across the two sources.
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const path=require('node:path')
const {createCanvas,loadImage,ImageData}=require('@napi-rs/canvas')
const {ids,cast}=require('../plugins/codex-pet/public/room.js')
const {motion,encode}=require('./export.cjs')
const {folder,size,fps,rate,codec}=require('./clips.cjs')
const width=900,height=320
const frames=(id,key)=>Math.round(motion.playSeconds(id,key)*fps)
function decode(id,key,hz=fps){
  const wide=!!motion.filmFor(id,key)
  const sourceRate=rate(key,id)
  const w=wide?384:size,h=wide?216:size,stride=w*h*4
  const tile=createCanvas(w,h),surface=tile.getContext('2d')
  const bytes=execFileSync(process.env.FFMPEG_BIN||'ffmpeg',[
    '-loglevel','error','-filter_threads','1','-threads','2','-c:v',codec(id,key),'-i',path.join(folder,id,key+'.webm'),
    '-vf',wide?'scale='+w+':'+h+':flags=area':'null','-vsync','0','-pix_fmt','rgba','-f','rawvideo','pipe:1'
  ],{maxBuffer:(frames(id,key)+3)*stride})
  if(!bytes.length)throw Error('No frames in '+key)
  return (ctx,index,x,y,side)=>{
    const offset=Math.min(Math.floor(index*sourceRate/hz)*stride,bytes.length-stride)
    const pixels=new Uint8ClampedArray(bytes.buffer,bytes.byteOffset+offset,stride)
    surface.putImageData(new ImageData(pixels,w,h),0,0)
    ctx.save()
    ctx.filter=motion.grades[id]
    if(wide)ctx.drawImage(tile,x-side/2,y-side/8,side*2,side*1.125)
    else ctx.drawImage(tile,x,y,side,side)
    ctx.restore()
  }
}

async function build(plan){
  fs.mkdirSync('preview',{recursive:true})
  const strip=createCanvas(768,210),ink=strip.getContext('2d')
  ink.fillStyle='#191a1d';ink.fillRect(0,0,strip.width,strip.height)
  const sky=await loadImage('art/meadow.png')
  const bg=createCanvas(width,height),c=bg.getContext('2d')
  const scale=Math.max(width/sky.width,height/sky.height)
  c.drawImage(sky,(width-sky.width*scale)/2,(height-sky.height*scale)/2,sky.width*scale,sky.height*scale)
  const tracks=ids.map((id,i)=>{
    const x=166+i*284
    c.save();c.translate(x,276);c.scale(98,14)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,'#50432777');g.addColorStop(1,'#51472c00')
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    const cues=plan?[...plan[i]]:[...cast[id].highlights.slice(0,3),'work','ask']
    const duration=cues.reduce((sum,key)=>sum+frames(id,key),0)
    let start=0,stop=0,draw
    return {duration,render(ctx,t){
      if(t===stop){
        const key=cues.shift()||'idle'
        draw=decode(id,key)
        start=stop
        stop+=frames(id,key)
        if(!plan&&id==='deepseek'){
          if(key==='work')draw(ink,Math.round(4.3*fps),0,9,192)
          if(key==='ask'){
            draw(ink,0,192,9,192)
            draw(ink,Math.round(2.1*fps),384,9,192)
          }
          if(key==='idle')draw(ink,Math.round(2.5*fps),576,9,192)
        }
      }
      draw(ctx,t-start,x-size/2,34,size)
    }}
  })
  const count=Math.max(...tracks.map(t=>t.duration))+fps
  await encode(width,height,fps,count,(ctx,t)=>{
    ctx.drawImage(bg,0,0)
    for(const track of tracks)track.render(ctx,t)
  },['-an','-threads','3','-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart',
    plan?'preview/desktop.mp4':'preview/highlights.mp4'])
  if(!plan)fs.writeFileSync('preview/deepseek.png',strip.toBuffer('image/png'))
}
module.exports={build,decode}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
