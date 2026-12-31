'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const sharp=require('sharp')
const root=path.resolve(__dirname,'../plugins/codex-pet/public/rig')
const code=fs.readFileSync(path.join(root,'playback.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'stage.js'),'utf8')+'\nPetStage'
const PetMotion=require(path.join(root,'motion.js'))
const PetTurns=require(path.join(root,'turns.js'))
const PetCels=require(path.join(root,'cels.js'))
const {size,rate,seconds,clipsFor}=require('../scripts/clips.cjs')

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
  assert.equal(calls,Object.keys(PetMotion.models).reduce((n,id)=>n+PetMotion.keysFor(id).length,0))
})

function desktop(){
  const layers=[],handlers=new Map(),timers=new Set()
  let clock=0,frame
  const document={hidden:false,addEventListener:(k,h)=>handlers.set(k,h),
    removeEventListener:k=>handlers.delete(k),
    createElement(tag){
      if(tag==='canvas')return {getContext:()=>({drawImage(){},getImageData:()=>({data:[0,0,0,0]})})}
      const classes=new Set()
      return {classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),
        toggle:(k,on)=>on?classes.add(k):classes.delete(k)},style:{setProperty(k,v){this[k]=v}},setAttribute(){},hasAttribute(k){return !!this[k]},removeAttribute(k){delete this[k]},
        pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},load(){},remove(){this.gone=true},
        paused:true,currentTime:0,playbackRate:1}
    }}
  const context={window:{},PetRoom:require('../plugins/codex-pet/public/room.js'),PetMotion,PetTurns,PetCels,document,performance:{now:()=>clock},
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

test('DeepSeek keeps its coding grade through a switch to the original standing cels',()=>{
  const {stage,canvas,loaded}=desktop()
  canvas.style.setProperty=function(k,v){this[k]=v}
  stage.play(canvas,'deepseek','work')
  const film=loaded()[0]
  film.onloadeddata()
  stage.play(canvas,'deepseek','read')
  const next=loaded().find(v=>v!==film)
  assert.equal(film.style['--tone'],PetMotion.grades.deepseek)
  assert.equal(next.style['--tone'],film.style['--tone'])
  assert.equal(canvas.style['--tone'],film.style['--tone'])
  stage.pause(canvas)
})

test('the player, live cel clock and task rotation agree on the slower tempo',()=>{
  const {stage,canvas,layers}=desktop()
  for(const [id,key] of [['deepseek','work'],['gpt','wave'],['claude','pendulum']]){
    stage.play(canvas,id,key)
    const v=layers.find(layer=>layer.src)
    const duration=PetMotion.playSeconds(id,key)
    assert.equal(v.playbackRate,1)
    assert.equal(v.preload,'auto')
    assert.equal(seconds(key,id)/v.playbackRate,duration)
    const live=PetMotion.player(id,key,0,true)
    assert(Math.abs(live.frame(duration/2).pose.phase-.5)<1e-6)
    stage.pause(canvas)
  }
  assert(PetMotion.playSeconds('gpt','wave')>6.8)
  assert.equal(PetMotion.playSeconds('deepseek','wave'),241/24)
})


test('the dsh-pet swap waits for loadeddata, then parks the previous surface',()=>{
  const {stage,canvas,layers,play,timers}=desktop()
  play('idle')
  const [back,front]=layers
  front.onloadeddata()
  assert(front.classList.contains('is-front'))
  assert(!front.paused&&front.loop)
  play('camera')
  assert(!front.paused&&back.paused)
  const stale=back.onloadeddata
  play('wave')
  stale()
  assert(!front.paused&&back.paused)
  assert.equal(timers.size,1)
  back.onloadeddata()
  assert(front.paused&&!back.paused)
  assert(!front.classList.contains('is-front'))
  assert(back.classList.contains('is-front'))
  assert(!back.loop&&back.autoplay)
  assert.equal(front.clipKey,'idle')
  assert.equal(timers.size,0)
  back.onended()
  front.onloadeddata()
  assert(front.loop&&!front.paused)
  stage.pause(canvas)
  assert(layers.every(v=>v.gone&&!v.src))
})

test('same-status updates finish their current film before starting the room’s next selection',()=>{
  const {stage,canvas,layers}=desktop()
  const cue=(key,phase)=>stage.play(canvas,'deepseek',key,false,0,false,phase)
  cue('work','work')
  const [b,a]=layers
  a.onloadeddata()
  assert(a.classList.contains('wide'))
  assert.equal(a.style.transform??'','')
  cue('tap-code','work')
  assert(!b.src)
  a.onended()
  assert.equal(b.clipKey,'tap-code')
  b.onloadeddata()
  assert(!b.paused)
  cue('pace','ask')
  a.onloadeddata()
  assert.equal(a.clipKey,'pace')
  assert(b.paused)
  cue('scan','ask')
  assert.equal(b.clipKey,'tap-code')
  a.onended()
  assert.equal(b.clipKey,'scan')
  stage.pause(canvas)
})

test('a hidden page releases both videos and cannot revive an obsolete load',()=>{
  const {stage,canvas,layers,play,document,handlers,timers}=desktop()
  play('work')
  layers[1].onloadeddata()
  play('think')
  const stale=layers[0].onloadeddata
  document.hidden=true;handlers.get('visibilitychange')()
  stale()
  assert(layers.every(v=>v.paused&&!v.src))
  assert.equal(timers.size,0)
  document.hidden=false;handlers.get('visibilitychange')()
  const visible=layers.find(v=>v.src)
  assert.equal(visible.clipKey,'think')
  visible.onloadeddata()
  stage.pause(canvas)
  assert.equal(handlers.size,0)
})

test('sleep has entry, loop and wake takes; a new task can interrupt either transition',()=>{
  for(const id of ['gpt','claude','deepseek']){
    const {stage,canvas,layers}=desktop()
    const cue=(k,asleep,phase='')=>stage.play(canvas,id,k,false,0,asleep,phase)
    cue('sleep',true)
    const [b,a]=layers
    a.onloadeddata()
    assert.equal(a.clipKey,'sleep-start')
    a.onended()
    b.onloadeddata()
    assert.equal(b.clipKey,'sleep-loop')
    assert(b.loop&&!b.onended)
    stage.drag(canvas,true)
    assert(!b.paused)
    cue('wave',false,'talk')
    a.onloadeddata()
    assert.equal(a.clipKey,'sleep-end')
    cue('work',false,'work')
    b.onloadeddata()
    assert.equal(b.clipKey,'work')
    cue('sleep',true)
    a.onloadeddata()
    cue('ask',false,'ask')
    b.onloadeddata()
    assert.equal(b.clipKey,'ask')
    stage.pause(canvas)
  }
})

test('drag swaps on movement and resumes the newest cue on release',()=>{
  const {stage,canvas,layers,play}=desktop()
  play('dance')
  const [b,a]=layers
  a.onloadeddata()
  stage.drag(canvas,true)
  b.onloadeddata()
  assert(b.loop&&b.clipKey==='drag')
  play('think')
  assert(!b.paused)
  stage.drag(canvas,false)
  a.onloadeddata()
  assert.equal(a.clipKey,'think')
  assert(!a.paused&&b.paused)
  stage.pause(canvas)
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
  const elapsed=1.35*PetMotion.clockRate('gpt','work')
  assert.deepEqual(tick(1350),['work',elapsed/PetMotion.lengths.work])
  const exit=PetCels.release('gpt','work',elapsed)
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
  let lo=.16,hi=.445
  for(let i=0;i<40;i++){
    const mid=(lo+hi)/2
    if(PetTurns.heading('gpt','dance',mid)<180)lo=mid
    else hi=mid
  }
  clock=PetMotion.playSeconds('gpt','dance')*1000*(lo+hi)/2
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

test('the desktop retains the 320px drawing resolution and native clips retain their timing',()=>{
  assert.equal(size,320)
  for(const id of Object.keys(PetMotion.models))for(const action of clipsFor(id)){
    const longFilm=PetMotion.filmFor(id,action)
    if(longFilm)assert.equal(seconds(action,id),241/24)
    assert.equal(rate(action,id),24)
  }
})
