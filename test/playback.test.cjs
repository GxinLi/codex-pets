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
const PetTurns=require(path.join(root,'turns.js'))
const PetCels=require(path.join(root,'cels.js'))
const {size,rate,clipsFor}=require('../scripts/clips.cjs')

test('the picker only decodes small static sheets even after changing members',async()=>{
  const images=[]
  let calls=0
  const context={window:{},performance,PetMotion,PetTurns,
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

function desktop(){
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
  const context={window:{},PetMotion,PetTurns,PetCels,document,performance:{now:()=>clock},
    Image:class {naturalWidth=8*size},
    requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:()=>{frame=null},
    setTimeout:f=>{timers.add(f);return f},clearTimeout:f=>timers.delete(f)}
  const stage=vm.runInNewContext(code,context)
  // A normal pet window must never allocate a full-size canvas context.
  const canvas={style:{},dataset:{},after:el=>layers.push(el)}
  const loaded=()=>layers.filter(v=>v.src)
  const play=name=>stage.play(canvas,'gpt',name)
  return {play,layers,loaded,canvas,stage,document,timers,handlers,
    get frame(){return frame},setClock:t=>{clock=t}}
}

test('only the visible clip stays loaded, including rapid requests, hide and resume',()=>{
  const run=desktop()
  const {play,layers,loaded,canvas,stage,document,timers,handlers}=run
  const frame=t=>run.frame(t)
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
  assert.equal(run.frame,null)
  assert.equal(timers.size,0)
  run.setClock(7200)
  document.hidden=false;handlers.get('visibilitychange')()
  assert.match(loaded()[0].src,/idle\.webm$/)
  stage.pause(canvas)
  assert.equal(loaded().length,0)
  assert.equal(handlers.size,0)
  assert.equal(timers.size,0)
  assert(layers.every(v=>v.gone))
})

test('changing a gesture mid-grip finishes the release without overlaying a second set of hands',()=>{
  const run=desktop()
  run.play('camera')
  const [old,next]=run.layers
  old.onplaying();old.ready()
  old.currentTime=2
  old.duration=PetMotion.lengths.camera
  run.play('wave')
  next.onplaying();next.ready()
  assert.equal(next.style.opacity,'0')
  assert(next.paused)
  assert.equal(old.style.opacity,'1')
  assert(old.currentTime>2&&old.currentTime<old.duration)
  assert(old.playbackRate>1)
  run.frame(250)
  assert.equal(old.style.opacity,'1')
  old.currentTime=old.duration
  run.frame(500)
  assert.deepEqual(run.loaded(),[next])
  assert(!next.paused)
  assert.equal(next.style.opacity,'1')
  assert.equal(old.style.opacity,'0')
  assert.equal(next.style.mixBlendMode,'')
  run.stage.pause(run.canvas)
})

test('a stalled release has a deadline and keeps only the latest request',()=>{
  const run=desktop()
  run.play('work')
  const [old,next]=run.layers
  old.onplaying();old.ready()
  old.currentTime=1.5
  run.play('tea')
  next.onplaying();next.ready()
  run.play('ramen')
  run.play('wave')
  assert.match(next.src,/tea\.webm$/)
  run.frame(1300)
  assert.match(old.src,/wave\.webm$/)
  assert.equal(old.style.opacity,'0')
  run.stage.pause(run.canvas)
})

test('offline playback finishes a grip once, even through repeated task cues',async()=>{
  let clock=0,frame
  const draws=[]
  const context={window:{framesByPath:{}},document:{hidden:false},PetMotion,PetTurns,PetCels,
    performance:{now:()=>clock},Image:class {async decode(){}},
    PetRender:{make:()=>((_,pose,key)=>draws.push([key,pose.phase]))},
    requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:()=>{}}
  const stage=vm.runInNewContext(code,context)
  const canvas={dataset:{},isConnected:true,getContext:()=>({clearRect(){}})}
  const play=(name,phase)=>stage.play(canvas,'gpt',name,false,0,false,phase)
  function tick(ms){clock=ms;frame(clock);return draws.at(-1)}
  play('work','edit')
  await new Promise(resolve=>setImmediate(resolve))
  tick(1200)
  play('work','run')
  assert.deepEqual(tick(1350),['work',1.35/PetMotion.lengths.work])
  const exit=PetCels.release('gpt','work',1.35)
  play('camera','play')
  const [closing,phase]=tick(1500)
  assert.equal(closing,'work')
  assert(phase>.76)
  play('read','play')
  assert(tick(1750)[1]>phase)
  const [next,start]=tick(1360+exit.duration*1000)
  assert.equal(next,'read')
  assert(start<.01)
  stage.pause(canvas)
})

test('offline interruptions return from the current bearing at desktop speed',async()=>{
  let clock=0,frame
  const draws=[]
  const draw=(_,pose,key)=>draws.push(key)
  draw.bearing=(_,angle)=>draws.push(angle)
  const context={window:{framesByPath:{}},document:{hidden:false},PetMotion,PetTurns,PetCels,
    performance:{now:()=>clock},Image:class {async decode(){}},PetRender:{make:()=>draw},
    requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:()=>{}}
  const stage=vm.runInNewContext(code,context)
  const canvas={dataset:{},isConnected:true,getContext:()=>({clearRect(){}})}
  stage.play(canvas,'gpt','dance')
  await new Promise(resolve=>setImmediate(resolve))
  clock=PetMotion.lengths.dance*500
  frame(clock)
  stage.play(canvas,'gpt','camera')
  const start=clock
  const duration=PetTurns.turnStep*32
  for(const elapsed of [duration/4,duration/2,duration*.75]){
    clock=start+elapsed
    frame(clock)
    assert(Math.abs(Math.abs(draws.at(-1))-180*(1-elapsed/duration))<1e-8)
  }
  frame(start+duration+30)
  assert.equal(draws.at(-1),'camera')
  stage.pause(canvas)
})

test('offline canvases share one decoded pair of atlases per character',async()=>{
  const reads=[],decodes=[],draws=[]
  const context={window:{framesByPath:{}},document:{hidden:false},PetMotion,PetTurns,PetCels,
    performance:{now:()=>0},fetch:async src=>({blob(){reads.push(src);return src}}),
    createImageBitmap:async src=>{decodes.push(src);return {src}},
    PetRender:{make:(_id,base,film)=>()=>draws.push([base,film])},
    requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}}
  const stage=vm.runInNewContext(code,context)
  for(const key of ['read','work']){
    const canvas={dataset:{},isConnected:true,getContext:()=>({clearRect(){}})}
    stage.play(canvas,'gpt',key)
  }
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(reads,['rig/gpt.webp','rig/gpt-film.webp'])
  assert.deepEqual(decodes,reads)
  assert.equal(draws.length,2)
  assert.equal(draws[0][0],draws[1][0])
  assert.equal(draws[0][1],draws[1][1])
})

test('a slow offline decode cannot skip the pickup or start a superseded gesture',async()=>{
  let clock=0,ready
  const loading=new Promise(resolve=>{ready=resolve})
  const draws=[]
  const context={window:{framesByPath:{}},document:{hidden:false},PetMotion,PetTurns,PetCels,
    performance:{now:()=>clock},Image:class {decode(){return loading}},
    PetRender:{make:()=>((_,pose,key)=>draws.push([key,pose.phase]))},
    requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}}
  const stage=vm.runInNewContext(code,context)
  const canvas={dataset:{},isConnected:true,getContext:()=>({clearRect(){}})}
  stage.play(canvas,'gpt','camera')
  clock=1100
  stage.play(canvas,'gpt','read')
  clock=4000
  ready()
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(draws,[['read',0]])
  stage.pause(canvas)
})

test('an interruption during a back view returns through one solid profile at a time',()=>{
  const run=desktop()
  const {play,layers,canvas,loaded}=run,tiles=[]
  canvas.getContext=()=>({clearRect(){},drawImage(image,x,y,w,h){
    assert.match(image.src,/gpt-turns\.webp$/)
    assert.equal(canvas.width,size)
    tiles.push(8*y/h+x/w)
  }})
  play('dance')
  const [old,next]=layers
  old.onplaying();old.ready()
  old.currentTime=PetMotion.lengths.dance/2
  play('ask')
  next.onplaying();next.ready()
  for(let i=0;i<32;i++){
    run.frame(i*PetTurns.turnStep)
    assert.equal(canvas.style.opacity,'1')
    assert(layers.every(v=>v.paused&&v.style.opacity==='0'))
  }
  assert.deepEqual(tiles,Array.from({length:32},(_,i)=>32+i))
  assert.deepEqual(tiles.filter(i=>i%4===0).map(i=>PetTurns.bearings[i/4]),
    ['back','left157','left135','left112','left90','left67','left45','left22'])
  run.frame(32*PetTurns.turnStep)
  assert.equal(canvas.style.opacity,'0')
  assert.deepEqual(loaded(),[next])
  assert(!next.paused)
  assert.equal(next.style.opacity,'1')
  assert.equal(PetTurns.departure('claude','dance',PetMotion.lengths.dance/2),8)
  assert.equal(PetTurns.departure('claude','walk-left',2),-4)
  assert.equal(PetTurns.departure('claude','walk',2),4)
  run.stage.pause(canvas)
})

test('a delayed first video paint still shows the side of an interrupted turn',()=>{
  const run=desktop(),tiles=[]
  run.canvas.getContext=()=>({clearRect(){},drawImage(_image,x,y,w,h){tiles.push(8*y/h+x/w)}})
  run.play('dance')
  const [old,next]=run.layers
  old.onplaying();old.ready()
  old.currentTime=PetMotion.lengths.dance/2
  run.play('ask')
  next.onplaying();next.ready()
  run.frame(500)
  assert.equal(tiles.at(0),32)
  assert(tiles.at(-1)<=34)
  for(let i=1;i<=30;i++)run.frame(500+i*PetTurns.turnStep)
  assert(tiles.includes(48))
  assert.equal(next.style.opacity,'1')
  run.stage.pause(run.canvas)
})

test('sleep and wake use the same whole drawings in reverse without blending two heads',async()=>{
  for(const id of Object.keys(PetMotion.models)){
    const {width,height}=await sharp(path.join(root,id+'-turns.webp')).metadata()
    assert.deepEqual([width,height],[8*size,10*size])
  }
  const run=desktop()
  const {canvas,stage,layers}=run,tiles=[]
  canvas.getContext=()=>({clearRect(){},drawImage(_image,x,y,w,h){tiles.push(8*y/h+x/w)}})
  run.play('idle')
  layers[0].onplaying();layers[0].ready()
  for(const [i,sleep] of [true,false].entries()){
    const start=i*650
    run.setClock(start)
    stage.play(canvas,'gpt',sleep?'sleep':'ask',false,0,sleep)
    const next=layers[1-i]
    next.onplaying();next.ready()
    for(let j=0;j<16;j++){
      run.frame(start+j*PetTurns.napStep)
      assert.equal(canvas.style.opacity,'1')
      assert(layers.every(v=>v.paused&&v.style.opacity==='0'))
    }
    run.frame(start+16*PetTurns.napStep)
    assert.equal(canvas.style.opacity,'0')
    assert(!next.paused)
    assert.equal(next.style.opacity,'1')
  }
  const down=Array.from({length:16},(_,i)=>64+i)
  assert.deepEqual(tiles,[...down,...down.reverse()])
  stage.pause(canvas)
})

test('the desktop decode budget stays independent from the 320px art exports',()=>{
  assert.equal(size,256)
  for(const id of Object.keys(PetMotion.models))for(const action of clipsFor(id))assert.equal(rate(action),['idle','sleep-loop'].includes(action)?24:30)
})
