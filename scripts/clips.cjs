'use strict'
// Render the actual release clips, with a common neutral start/end pose for
// gestures, not an alpha dissolve between two finished character pictures.
const fs=require('node:fs')
const path=require('node:path')
const {encode,motion,character}=require('./export.cjs')
const {lengths,sample,mix,ease,player}=motion
// A 144px desktop pet does not need two full 320px alpha decodes per
// refresh. Keep the larger master exports independent of this playback budget.
const size=256,fps=30
const rate=key=>key==='idle'||key==='sleep-loop'?24:fps
const folder=path.resolve('plugins/codex-pet/public/clips')
const actions=[...Object.keys(lengths),'walk-left','sleep-loop']
function seconds(key){return key==='walk'||key==='walk-left'?4:key==='sleep-loop'?lengths.sleep:lengths[key]}
function animator(id,action){
  const key=action==='walk-left'?'walk':action==='sleep-loop'?'sleep':action
  const stride=player(id,key,-1)
  if(action==='walk-left')stride.face(-1,-1)
  return n=>{
    const length=seconds(action),t=n*length,rest=sample(id,'idle',5*n,5*n)
    if(key==='idle')return {pose:rest,name:key,amount:1}
    const p=key==='walk'?stride.frame(t).pose:sample(id,key,t,5*n)
    if(action==='sleep-loop')return {pose:p,name:key,amount:1}
    const enter=key==='walk'?.23:key==='done'?.21:key==='sleep'?.74:.48
    const leave=key==='walk'?.26:key==='done'?.35:key==='sleep'?.7:.52
    const k=ease(Math.min(t/enter,(length-t)/leave))
    const pose=mix(rest,p,k)
    pose.phase=key==='walk'?p.phase:n===1?0:n
    return {pose,name:key,amount:ease((k-.33)/.67)}
  }
}
async function build(id,key,draw){
  const at=animator(id,key)
  const file=path.join(folder,id,key+'.webm')
  fs.mkdirSync(path.dirname(file),{recursive:true})
  const hz=rate(key),count=Math.round(seconds(key)*hz)
  const tmp=file+'.'+process.pid+'.part.webm'
  await encode(size,size,hz,count,(c,i)=>{
    const {pose,name,amount}=at(i/count)
    c.save();c.scale(size/320,size/320)
    draw(c,pose,name,amount)
    c.restore()
  },['-an','-c:v','libvpx-vp9','-b:v','0','-crf','26','-pix_fmt','yuva420p',
    '-deadline','good','-cpu-used','5','-row-mt','1','-threads','2','-g','120',
    '-auto-alt-ref','0','-lag-in-frames','0','-metadata:s:v:0','alpha_mode=1',tmp])
  fs.renameSync(tmp,file)
  console.log(id,key,count)
}
async function main(){
  const queue=[]
  for(const id of Object.keys(motion.models)){
    if(process.argv[2]&&process.argv[2]!=='all'&&process.argv[2]!==id)continue
    const draw=await character(id)
    for(const key of actions)if(!process.argv[3]||process.argv.slice(3).includes(key))queue.push(()=>build(id,key,draw))
  }
  if(!queue.length)throw Error('Unknown character or action')
  const worker=async()=>{while(queue.length)await queue.shift()()}
  await Promise.all(Array.from({length:Number(process.env.PET_BUILD_JOBS)||5},worker))
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={animator,actions,folder,fps,seconds,rate,size}
