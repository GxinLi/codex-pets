'use strict'
const {createCanvas,ImageData}=require('@napi-rs/canvas')
const {execFileSync}=require('node:child_process')
const {encode}=require('./export.cjs')
const {ids,catalog}=require('../plugins/codex-pet/public/room.js')
const {size,seconds}=require('./clips.cjs')
require('node:fs').mkdirSync('preview',{recursive:true})
// Decode the actual desktop clips, retaining their original frame times.
const scenes=[
  ['dance'],['camera','mirror','rice'],['ukulele','chess','cube'],
  ['checklist','mug','abacus'],['cheer-up','tea-timer','gamepad'],
  ['paint'],['read'],['work'],['walk','walk-left','walk']
]
const count=scenes.map(keys=>30*Math.max(...keys.map(seconds)))
const W=924,H=348
const pad=22,w=284,space=14
const framesize=size*size*4
function load(id,key){
 const file='plugins/codex-pet/public/clips/'+id+'/'+key+'.webm'
 const data=execFileSync(process.env.FFMPEG_BIN||'ffmpeg',['-v','error','-threads','2','-filter_threads','1','-c:v','libvpx-vp9','-i',file,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:1<<27})
 return {data,length:data.length/framesize}
}
const bg=scenes.map(keys=>{
 const cv=createCanvas(W,H),c=cv.getContext('2d')
 c.fillStyle='#faf8f4';c.fillRect(0,0,W,H)
 for(const k of [0,1,2]){
  const x=pad+k*(w+space)
  c.beginPath();c.roundRect(x,16,w,H-32,17);c.fillStyle=['#eceaf2','#f6e7da','#e2ecf1'][k];c.fill()
  const name=keys[k]||keys[0]
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 17px "Noto Sans CJK SC"';c.fillStyle=['#5f5774','#805333','#3f5b72'][k]
  c.fillText(['白龙','橘子','大肥鱼'][k]+'  ·  '+(name.startsWith('walk')?'侧身散步':catalog[name].label),x+w*.5,46)
 }
 return cv
})
const sprite=createCanvas(size,size),ctx=sprite.getContext('2d')
let clip=-1,tracks
encode(W,H,30,count.reduce((a,b)=>a+b), (c,i)=>{
 let m=0,j=i
 while(j>=count[m])j-=count[m++]
 if(clip!==m){
   clip=m;tracks=ids.map((id,k)=>load(id,scenes[m][k]||scenes[m][0]))
 }
 c.drawImage(bg[m],0,0)
 for(let k=0;k<3;k++){
   const {data,length}=tracks[k],f=Math.min(j,length-1)
   ctx.putImageData(new ImageData(new Uint8ClampedArray(data.buffer,data.byteOffset+f*framesize,framesize),size,size),0,0)
   c.drawImage(sprite,pad+k*(w+space)+(w-size)*.5,62)
 }
},['-an','-c:v','libx264','-pix_fmt','yuv420p','-threads','5','-preset','veryfast','-crf','14','-movflags','+faststart','preview/turns.mp4']).then(()=>console.log(count,'desktop frames'))
