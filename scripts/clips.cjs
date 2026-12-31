'use strict'
// Pre-render complete transparent clips. The player never warps a frame.
const fs=require('node:fs')
const path=require('node:path')
const {setTimeout:delay}=require('node:timers/promises')
const {encode,motion,character}=require('./export.cjs')
const {articulated}=require('./articulated.cjs')
const {clipsFor}=require('../plugins/codex-pet/public/rig/actions.js')
const {pin}=require('../plugins/codex-pet/public/rig/ground.js')
const {referenceFor}=require('../plugins/codex-pet/public/rig/turns.js')
const {sharpen}=require('./ink.cjs')
const {lengths,sample,mix,ease,player,walkTurn}=motion
// Preserve the 320px master through playback on high-DPI displays.
const size=320,fps=motion.clipRate
// Preserve the tiny changes in breathing and other quiet gestures. Frequent
// keyframes can pulse at one-second intervals when little else is moving.
const breathing=new Set(['idle','sleep','sleep-loop'])
const fineMotion=new Set([...breathing,'cool-cheek','pat-cheeks','magnify','cube'])
const rate=()=>fps
const codec=(id,key)=>motion.filmFor(id,key)?'libvpx-vp9':'libvpx'
const folder=path.resolve('plugins/codex-pet/public/clips')
const seconds=(key,id)=>motion.playSeconds(id,key)
async function publish(tmp,file){
  // Windows can retain a short-lived handle on a just-closed encode.
  for(let i=0;;i++){
    try{return await fs.promises.rename(tmp,file)}
    catch(error){
      if(i===6||!['EPERM','EBUSY','EACCES'].includes(error.code))throw error
      await delay(50*2**i)
    }
  }
}
function animator(id,action){
  if(action==='sleep-start'||action==='sleep-end'){
    const down=animator(id,'sleep')
    return n=>down(.30*(action==='sleep-start'?n:1-n))
  }
  if(action==='drag'){
    // Alternate the suspended feet and let the arms catch up as the
    // character swings. Both ends return to the same foot contact.
    const at=animator(id,'balance')
    return n=>at(.445+(id==='gpt'?-.235:.235)*Math.cos(2*Math.PI*n))
  }
  const key=action==='walk-left'?'walk':action==='sleep-loop'?'sleep':action
  const stride=player(id,key,-lengths.walk)
  if(action==='walk-left')stride.face(-1,-lengths.walk)
  return n=>{
    const length=motion.sourceSeconds(action),t=n*length,rest=sample(id,'idle',5*n,5*n)
    if(key==='idle')return {pose:rest,name:key,amount:1}
    const p=key==='walk'?stride.frame(t).pose:sample(id,key,t,5*n)
    if(action==='sleep-loop')return {pose:{...p,dream:1},name:key,amount:1}
    const enter=key==='walk'?walkTurn:key==='done'?.34:key==='sleep'?.82:.58
    const leave=key==='walk'?walkTurn:key==='done'?.43:key==='sleep'?.84:.62
    const k=ease(Math.min(t/enter,(length-t)/leave))
    const pose=mix(rest,p,k)
    pose.phase=key==='walk'?p.phase:n===1?0:n
    return {pose,name:key,amount:k}
  }
}
async function build(id,key,draw){
  const at=animator(id,key)
  const file=path.join(folder,id,key+'.webm')
  fs.mkdirSync(path.dirname(file),{recursive:true})
  const hz=rate(key,id),count=Math.round(seconds(key,id)*hz)
  const tmp=file+'.'+process.pid+'.part'
  const film=motion.filmFor(id,key)
  if(film){
    // Preserve the checked-in masters during normal builds. Reimport
    // from a local assets/webm directory only when explicitly requested.
    if(!process.env.DSH_WEBM_DIR){
      if(fs.existsSync(file))return
      throw Error('Missing '+file+'. Set DSH_WEBM_DIR to the dsh-pet 0.4.1 assets/webm directory.')
    }
    const source=path.resolve(process.env.DSH_WEBM_DIR,film+'.webm')
    fs.copyFileSync(source,tmp)
    await publish(tmp,file)
    console.log(id,key,film,count)
    return
  }
  const quality=['-b:v','6800k','-crf',fineMotion.has(key)?'5':'7','-deadline','realtime',
    '-cpu-used','8','-threads','1']
  const ink=referenceFor(id,key)?null:sharpen(size)
  let ground
  await encode(size,size,hz,count,(c,i)=>{
    const {pose,name,amount}=at(i/count)
    ground=pose
    draw(c,pose,name,amount,key)
  },['-an','-c:v',codec(id,key),...quality,'-pix_fmt','yuva420p','-g',String(breathing.has(key)?4*hz:hz),
    '-auto-alt-ref','0','-lag-in-frames','0','-metadata:s:v:0','alpha_mode=1','-f','webm',tmp],data=>{
    pin(data,size,key,ground)
    if(ink)ink(data)
  })
  await publish(tmp,file)
  console.log(id,key,count)
}
async function main(){
  const queue=[]
  for(const id of Object.keys(motion.models)){
    if(process.argv[2]&&process.argv[2]!=='all'&&process.argv[2]!==id)continue
    const draw=await (id==='deepseek'?character(id):articulated(id))
    for(const key of clipsFor(id))if(!process.argv[3]||process.argv.slice(3).includes(key))queue.push(()=>build(id,key,draw))
  }
  if(!queue.length)throw Error('Unknown character or action')
  const worker=async()=>{while(queue.length)await queue.shift()()}
  await Promise.all(Array.from({length:Number(process.env.PET_BUILD_JOBS)||5},worker))
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={animator,clipsFor,folder,fps,seconds,rate,size,codec}
