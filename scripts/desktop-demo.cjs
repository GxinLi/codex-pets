'use strict'
// Compose the shipped clips at native resolution. Do not re-render or tween.
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const path=require('node:path')
const {ids}=require('../plugins/codex-pet/public/room.js')
const {folder,seconds,size,fps}=require('./clips.cjs')
process.chdir(path.resolve(__dirname,'..'))
const plan=[
  ['special','read','tea','paint','bake','wave','idle'],
  ['read','tea','paint','bake','wave','special','idle'],
  ['tea','paint','bake','wave','special','read','idle']
]
const count=list=>list.reduce((n,k)=>n+Math.round(seconds(k)*fps),0)
const frames=count(plan[0])
if(!plan.every(list=>count(list)===frames))throw Error('Expected matching playback duration')
fs.mkdirSync('.work',{recursive:true})
fs.mkdirSync('preview',{recursive:true})
const tmp=fs.mkdtempSync('.work/playback-')
try{
  const width=size*3+120,height=size+80
  const cmd=['-loglevel','error','-y','-filter_complex_threads','2','-threads','1','-loop','1','-framerate',String(fps),'-i','art/meadow.png']
  const chain=[`[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},format=yuv444p[b0]`]
  for(const [i,id] of ids.entries()){
    const list=path.join(tmp,id+'.txt')
    const dir=path.relative(tmp,path.join(folder,id)).replaceAll('\\','/')
    fs.writeFileSync(list,plan[i].map(key=>'file '+dir+'/'+key+'.webm\nduration '+seconds(key)+'\n').join(''))
    cmd.push('-threads','2','-c:v','libvpx-vp9','-f','concat','-safe','0','-i',list)
    chain.push(`[${i+1}:v]fps=${fps},format=yuva444p[v${i}]`)
    chain.push(`[b${i}][v${i}]overlay=x=${40+i*(size+20)}:y=36:format=yuv444[b${i+1}]`)
  }
  cmd.push('-filter_complex',chain.join(';'),'-map','[b3]','-frames:v',String(frames),'-an','-threads','4',
    '-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart','preview/desktop.mp4')
  execFileSync(process.env.FFMPEG_BIN||'ffmpeg',cmd,{stdio:'inherit'})
  console.log('Desktop preview',frames,'frames')
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
