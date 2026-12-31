'use strict'
// Render the same whole drawings used by the offline player. FFmpeg is
// only needed to make portable animation files, never to run the pets.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {spawn}=require('node:child_process')
const {pipeline}=require('node:stream/promises')
const path=require('node:path')
const fs=require('node:fs')
const sharp=require('sharp')
const motion=require('../plugins/codex-pet/public/rig/motion.js')
const {make}=require('../plugins/codex-pet/public/rig/render.js')
const {articulated}=require('./articulated.cjs')
const pub='plugins/codex-pet/public'
const fps=30
process.chdir(path.resolve(__dirname,'..'))
function ffmpeg(args){
  return spawn(process.env.FFMPEG_BIN||'ffmpeg',
    ['-hide_banner','-loglevel','error','-y','-filter_threads','1','-filter_complex_threads','1',...args],
    {stdio:['pipe','ignore','inherit']})
}
function completed(proc){
  return new Promise((resolve,reject)=>{
    proc.once('error',reject)
    proc.once('close',(code,signal)=>code===0?resolve():reject(Error('FFmpeg failed: '+(signal||code))))
  })
}
async function encode(width,height,rate,count,draw,outputs,finish){
  const proc=ffmpeg(['-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,
    '-framerate',String(rate),'-i','pipe:0',...outputs])
  const canvas=createCanvas(width,height), c=canvas.getContext('2d')
  async function* frames(){
    for(let i=0;i<count;i++){
      c.clearRect(0,0,width,height)
      draw(c,i,canvas)
      const {data}=c.getImageData(0,0,width,height)
      if(finish)finish(data,i)
      yield Buffer.from(data.buffer,data.byteOffset,data.byteLength)
    }
  }
  await Promise.all([completed(proc),pipeline(frames(),proc.stdin)])
}
const characters=new Map()
function character(id){
  if(!characters.has(id)){
    const base=pub+'/rig/'+id
    const sources=[loadImage(base+'.webp'),loadImage(base+'-film.webp')]
    if(id==='deepseek')sources.push(loadImage(base+'-pivots.webp'))
    characters.set(id,Promise.all(sources)
      .then(([image,film,pivots])=>make(id,image,film,require('./cel-motion.cjs').interpolate(),pivots)))
  }
  return characters.get(id)
}
async function clip(id,name,draw){
  const count=Math.round(motion.lengths[name]*fps)
  const webm='art/webm/'+id+'/'+name+'.webm',webp='art/exports/webp/'+id+'/'+name+'.webp'
  for(const file of [webm,webp])fs.mkdirSync(path.dirname(file),{recursive:true})
  await encode(320,320,fps,count,(c,i)=>{
    // Breathing is a separate real-time clock in the live player. Fit one
    // breath into each exported cycle, excluding the duplicate endpoint.
    const n=i/count
    draw(c,motion.sample(id,name,n*motion.lengths[name],5*n),name)
  },[
    '-an','-c:v','libvpx-vp9','-b:v','0','-crf','17','-pix_fmt','yuva420p','-deadline','good',
    // Keep the VP9 color and alpha encoders in lockstep even on short loops.
    '-cpu-used','4','-row-mt','1','-threads','2','-auto-alt-ref','0','-lag-in-frames','0',
    '-metadata:s:v:0','alpha_mode=1',webm,
    '-an','-c:v','libwebp_anim','-quality','93','-compression_level','2','-loop','0','-pix_fmt','yuva420p',webp
  ])
  const info=await sharp(webp,{animated:true}).metadata()
  const millis=info.delay?.reduce((a,b)=>a+b,0)
  if(info.pages!==count||!info.hasAlpha||info.loop!==0||Math.abs(millis-1000*count/fps)>2)
    throw Error('Unexpected WebP metadata '+webp+' '+JSON.stringify([info.pages,info.hasAlpha,info.loop,millis]))
  console.log(id,name,count,'frames')
}
async function exportAll(){
  const queue=[]
  for(const id of Object.keys(motion.models)){
    if(process.argv[2]&&process.argv[2]!==id)continue
    const draw=await (id==='deepseek'?character(id):articulated(id))
    for(const name of motion.keysFor(id)){
      if(process.argv[3]&&!process.argv.slice(3).includes(name))continue
      queue.push(()=>clip(id,name,draw))
    }
  }
  if(!queue.length)throw Error('Expected a character and an action.')
  async function worker(){while(queue.length)await queue.shift()()}
  await Promise.all(Array.from({length:Number(process.env.PET_BUILD_JOBS)||4},worker))
}
if(require.main===module)exportAll().catch(e=>{console.error(e);process.exitCode=1})
module.exports={ffmpeg,completed,encode,motion,character}
