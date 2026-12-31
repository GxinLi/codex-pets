'use strict'
// Pack the approach and first full pivot from the supplied, silent original.
// Match the desktop's centre crop so the same costume is visible
// when a DeepSeek action moves from an original take to the pivot plate.
const {execFileSync}=require('node:child_process')
const path=require('node:path')
const sharp=require('sharp')
const {referenceFrames,referenceColumns}=require('../plugins/codex-pet/public/rig/turns.js')

async function main(){
  const root=path.resolve(__dirname,'..','plugins','codex-pet','public')
  const size=320,stride=4*size*size
  const frames=execFileSync(process.env.FFMPEG_BIN||'ffmpeg',[
    '-loglevel','error','-filter_threads','1','-c:v','libvpx-vp9',
    '-i',path.join(root,'clips','deepseek','dance.webm'),'-map','0:v:0',
    '-vf','crop=320:320:160:40','-frames:v',String(referenceFrames),
    '-pix_fmt','rgba','-threads','1','-f','rawvideo','pipe:1'
  ],{maxBuffer:(referenceFrames+1)*stride})
  if(frames.length!==referenceFrames*stride)throw Error('The supplied pivot has an unexpected frame count')
  const layers=Array.from({length:referenceFrames},(_,i)=>({
    input:frames.subarray(i*stride,(i+1)*stride),
    raw:{width:size,height:size,channels:4},
    left:(i%referenceColumns)*size,top:Math.floor(i/referenceColumns)*size
  }))
  await sharp({create:{width:referenceColumns*size,height:Math.ceil(referenceFrames/referenceColumns)*size,
    channels:4,background:'#0000'}}).composite(layers)
    .webp({lossless:true,effort:3}).toFile(path.join(root,'rig','deepseek-pivots.webp'))
}
main().catch(error=>{console.error(error);process.exitCode=1})
