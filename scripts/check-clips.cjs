'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const {folder,clipsFor,rate,size,seconds,codec}=require('./clips.cjs')
const {models,filmFor}=require('../plugins/codex-pet/public/rig/motion.js')

// A codec can produce different packets for a nearly stationary drawing.
// Compare visible luma on a dark desktop, including the alpha plane.
function change(a,b){
  const bytes=a.length,pixels=bytes*2/5
  let sum=0
  for(let i=0,j=bytes-pixels;i<pixels;i++,j++)
    sum+=Math.abs((a[i]-46)*a[j]-(b[i]-46)*b[j])
  return sum/(pixels*255)
}
function cadence(deltas){
  const peaks=[]
  let still=0,longest=0,maximum=0
  for(let i=0;i<deltas.length;i++){
    const d=deltas[i]
    still=d<.035?still+1:0
    longest=Math.max(longest,still)
    if(d>deltas[maximum])maximum=i
    // Keep isolated accents for review. They can also be deliberate
    // blinks, flashes or the exact moment a prop comes into contact.
    if(d>Math.max(.7,2*deltas[i-1],2*deltas[i+1]))peaks.push(i+1)
  }
  return {peaks,longest,maximum:maximum+1,delta:+deltas[maximum].toFixed(3)}
}
function inspect(id,action,dir=folder){
  const file=path.join(dir,id,action+'.webm'),fps=rate(action,id)
  const name=id+'/'+action,count=Math.round(fps*seconds(action,id))
  const film=!!filmFor(id,action)
  const width=film?640:size,height=film?360:size,pixels=width*height,bytes=pixels*5/2
  const dec=spawnSync(process.env.FFMPEG_BIN||'ffmpeg',['-hide_banner','-nostats','-filter_threads','1',
    '-threads','2','-c:v',codec(id,action),'-i',file,'-vf','showinfo','-pix_fmt','yuva420p',
    '-vsync','0','-threads','1','-f','rawvideo','pipe:1'],{maxBuffer:bytes*(count+2)})
  if(dec.error)throw dec.error
  const log=dec.stderr.toString()
  assert.equal(dec.status,0,log.slice(-800))
  assert(log.includes('s:'+width+'x'+height+' '),name+' unexpected dimensions')
  const times=Array.from(log.matchAll(/\bn:\s*\d+\s+pts:\s*\d+\s+pts_time:\s*([\d.]+)/g),m=>Number(m[1]))
  assert.equal(times.length,count,name+' timestamp count')
  assert.equal(dec.stdout.length,count*bytes,name+' frame count')
  const deltas=[],errors=[]
  let prior,holds=0,maxTimingError=0,maxEdge=0
  for(let n=0;n<count;n++){
    const packet=dec.stdout.subarray(n*bytes,(n+1)*bytes)
    const frame=packet.subarray(bytes-pixels)
    maxTimingError=Math.max(maxTimingError,Math.abs(times[n]-n/fps)*1000)
    let coverage=0,edge=0
    for(let j=0;j<frame.length;j+=37)if(frame[j]>127)coverage++
    for(let j=0;j<width;j++)edge=Math.max(edge,frame[j],frame[pixels-1-j])
    for(let j=0;j<height;j++)edge=Math.max(edge,frame[j*width],frame[(j+1)*width-1])
    maxEdge=Math.max(maxEdge,edge)
    if(!film)coverage*=(320/size)**2
    // In the original balloon take the burst of confetti flies offscreen.
    // Continue to check the character and the presence of transparency.
    const burst=film&&action==='balloon'&&n>=65&&n<=106
    if((!burst&&edge>=15)||coverage<=400||coverage>=2000)errors.push('alpha/crop at '+n)
    if(prior){
      const same=packet.equals(prior)
      if(same){
        holds++
        // Retain the original timing, including brief authored holds.
        if(!film)errors.push('held frame at '+n)
      }
      deltas.push(change(packet,prior))
    }
    prior=packet
  }
  if(maxTimingError>1.01)errors.push('timestamp drift')
  const seam=change(prior,dec.stdout.subarray(0,bytes))
  return {name,count,fps,width,height,film,holds,maxEdge,maxTimingError:+maxTimingError.toFixed(3),
    seam:+seam.toFixed(3),...cadence(deltas),errors}
}
function main(keys){
  const results=[]
  let failed=0
  for(const id in models){
    for(const action of clipsFor(id)){
      if(keys.length&&!keys.includes(action)&&!keys.includes(id+'/'+action))continue
      try{
        const info=inspect(id,action)
        results.push(info)
        if(info.errors.length)throw Error(info.errors.slice(0,5).join(', '))
      }catch(err){
        console.error(id+'/'+action,err.message)
        failed++
      }
    }
  }
  if(process.env.PET_CLIP_REPORT)fs.writeFileSync(process.env.PET_CLIP_REPORT,JSON.stringify(results,null,2))
  console.log(results.length,'clips,',results.reduce((n,r)=>n+r.count,0),'frames,',failed,'failed')
  assert.equal(failed,0,'Clip verification failed')
  assert(results.length>0,'No matching actions')
}
if(require.main===module)main(process.argv.slice(2))
module.exports={inspect,cadence,change}
