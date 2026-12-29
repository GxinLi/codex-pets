'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const sharp=require('sharp')
const root=path.resolve(__dirname,'../plugins/codex-pet/public/rig')
const code=fs.readFileSync(path.join(root,'stage.js'),'utf8')+'\nPetStage'
const PetMotion=require(path.join(root,'motion.js'))
const {size,rate,clipsFor}=require('../scripts/clips.cjs')

test('the picker only decodes small static sheets even after changing members',async()=>{
  const images=[]
  let calls=0
  const context={window:{},performance,PetMotion,
    Image:class {
      async decode(){this.naturalWidth=576;images.push(this.src)}
    }}
  const stage=vm.runInNewContext(code,context)
  const tiles=PetMotion.keysFor('gpt').map(()=>({dataset:{},getContext:()=>({drawImage(){calls++}})}))
  for(const id of Object.keys(PetMotion.models)){
    const keys=PetMotion.keysFor(id)
    const file=id+'-thumbs.webp'
    const {width,height,pages}=await sharp(path.join(root,file)).metadata()
    assert.equal(width,576)
    assert.equal(height,Math.ceil(keys.length/6)*96)
    assert(!pages||pages===1)
    for(const [k,key] of keys.entries())stage.play(tiles[k],id,key,true)
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(images.at(-1),'rig/'+file)
  }
  assert.equal(images.length,3)
  assert.equal(calls,3*tiles.length)
})

test('only the visible clip stays loaded, including rapid requests, hide and resume',()=>{
  const layers=[],handlers=new Map(),timers=new Set()
  let clock=0,frame
  const document={hidden:false,addEventListener:(k,h)=>handlers.set(k,h),
    removeEventListener:k=>handlers.delete(k),
    createElement(tag){
      if(tag==='canvas')return {getContext:()=>({drawImage(){},getImageData:()=>({data:[0,0,0,0]})})}
      return {style:{},setAttribute(){},hasAttribute(k){return !!this[k]},removeAttribute(k){delete this[k]},
        pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},load(){},remove(){this.gone=true},
        requestVideoFrameCallback(fn){this.ready=fn;return 1},cancelVideoFrameCallback(){this.ready=null}}
    }}
  const context={window:{},PetMotion,document,performance:{now:()=>clock},
    requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:()=>{frame=null},
    setTimeout:f=>{timers.add(f);return f},clearTimeout:f=>timers.delete(f)}
  const stage=vm.runInNewContext(code,context)
  // A normal pet window must never allocate a full-size canvas context.
  const canvas={style:{},dataset:{},after:el=>layers.push(el)}
  const loaded=()=>layers.filter(v=>v.src)
  const play=name=>stage.play(canvas,'gpt',name)
  play('idle')
  assert.equal(layers.length,2)
  const initial=loaded()[0]
  initial.onplaying();initial.ready()
  play('read')
  const back=loaded().find(v=>v!==initial)
  back.onplaying()
  const obsolete=back.ready
  play('paint')
  obsolete()
  assert.equal(initial.style.opacity,'1')
  back.onplaying();back.ready()
  assert.equal(loaded().length,2)
  frame(100)
  assert.equal(initial.style.opacity,'0.5')
  assert.equal(back.style.opacity,'0.5')
  assert.equal(initial.style.mixBlendMode,'plus-lighter')
  frame(200)
  assert.equal(loaded().length,1)
  assert.equal(initial.src,undefined)
  assert.match(back.src,/paint\.webm$/)
  play('tea')
  initial.onplaying();initial.ready()
  frame(100)
  play('wave');play('ask')
  assert.equal(loaded().length,2)
  assert.match(back.src,/paint\.webm$/)
  frame(200)
  assert.match(back.src,/ask\.webm$/)
  back.onplaying();back.ready()
  frame(100)
  document.hidden=true;handlers.get('visibilitychange')()
  assert.equal(loaded().length,0)
  assert.equal(frame,null)
  assert.equal(timers.size,0)
  clock=7200
  document.hidden=false;handlers.get('visibilitychange')()
  assert.match(loaded()[0].src,/idle\.webm$/)
  stage.pause(canvas)
  assert.equal(loaded().length,0)
  assert.equal(handlers.size,0)
  assert.equal(timers.size,0)
  assert(layers.every(v=>v.gone))
})

test('the desktop decode budget stays independent from the 320px art exports',()=>{
  assert.equal(size,256)
  for(const id of Object.keys(PetMotion.models))for(const action of clipsFor(id))assert.equal(rate(action),['idle','sleep-loop'].includes(action)?24:30)
})
