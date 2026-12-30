'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {ids,actions,keysFor,walkSpeed}=require('../plugins/codex-pet/public/room.js')
const atlas=require('../plugins/codex-pet/public/rig/atlas.js')
const {sample,models,player,lengths}=require('../plugins/codex-pet/public/rig/motion.js')
const pub=path.resolve(__dirname,'../plugins/codex-pet/public')
const keys=Object.keys(actions)

test('lossless RGBA atlases cover the whole costume and both eyes of every articulated pose',()=>{
  const {eyes}=require('../plugins/codex-pet/public/rig/skin.js')
  const {poses}=require('../plugins/codex-pet/public/rig/render.js')
  assert.deepEqual(Object.keys(models),ids)
  assert.deepEqual(Object.keys(atlas),ids)
  for(const id of ids){
    const data=fs.readFileSync(path.join(pub,'rig',id+'.webp'))
    assert.equal(data.toString('ascii',8,16),'WEBPVP8L')
    const flags=data.readUInt32LE(21)
    const w=1+(flags&16383), h=1+((flags>>>14)&16383)
    assert(flags&(1<<28))
    for(const name of ['idle','shut','work','tea','ramen','read','kitten','paint','bake',...Object.values(poses)]){
      const part=atlas[id][name]
      assert(part,name)
      const [,,width,height,x,y,sw,sh]=part
      assert.deepEqual([width,height],[320,320])
      assert(sw>=160&&sh>210&&x>=0&&x+sw<=320&&y>=0&&y+sh<=320,name)
      const [xl,yl,xr,yr]=eyes[name][ids.indexOf(id)]
      for(const [u,v] of [[xl,yl],[xr,yr]])assert(u>x&&u<x+sw&&v>y&&v<y+sh,name)
    }
    for(const part of Object.values(atlas[id])){
      const [x,y,width,height]=part
      assert(part.every(Number.isFinite))
      assert(x>=0&&y>=0&&width>0&&height>0&&x+width<=w&&y+height<=h)
    }
  }
})

test('all actions move continuously at 60 Hz and each exported cycle closes',()=>{
  assert(keys.length>=25)
  assert.deepEqual(Object.keys(lengths),keys)
  for(const id of ids)for(const action of keysFor(id)){
    const duration=lengths[action],count=duration*60
    let prev
    const start=sample(id,action,0,0)
    for(let i=0;i<=count;i++){
      const pose=sample(id,action,i/60,5*i/count)
      assert(Object.values(pose).every(Number.isFinite))
      assert(pose.lid>=0&&pose.lid<=1)
      const joints=['leftX','leftY','rightX','rightY','lean','tilt','dx','dy','nod','breath','tail','fin',
        'yaw','pitch','twist','leftElbow','rightElbow','winkL','winkR','squint','brow','pout','flush',
        'crouch','jump','leftLift','rightLift','leftLeg','rightLeg','leftToe','rightToe']
      if(prev){
        const delta=Math.max(...joints.map(k=>Math.abs(pose[k]-prev[k])))
        assert(delta>0&&delta<10,id+'/'+action+' discontinuity at '+i+' ('+delta+')')
      }
      if(i===count)for(const k of Object.keys(start)){
        assert(Math.abs(start[k]-pose[k])<1e-8,id+'/'+action+' seam at '+k)
      }
      prev=pose
    }
  }
})

test('a repeated event preserves time and new events can interrupt a moving pose',()=>{
  for(const id of ids){
    const active=player(id,'work',0)
    active.set('work',.72)
    assert.deepEqual(active.frame(1).pose,sample(id,'work',1))
    let time=1
    for(const action of keysFor(id)){
      const before=active.frame(time)
      active.set(action,time)
      assert.deepEqual(active.frame(time),before)
      time+=.095
      assert.notDeepEqual(active.frame(time).pose,before.pose)
    }
    const last=active.frame(time+1)
    assert.equal(last.name,keysFor(id).at(-1))
    assert.equal(last.amount,1)
  }
})

test('feet alternate and remain stationary relative to the moving floor during stance',()=>{
  for(const id of ids){
    for(let i=0;i<60;i++){
      const t=i/60*lengths.walk
      const p=sample(id,'walk',t)
      const foot=i<30?'left':'right'
      assert.equal(p[foot+'Lift'],0)
      const stance=t-(i<30?0:lengths.walk/2)
      assert(Math.abs(p[foot+'Leg']+walkSpeed/.91*stance-22)<1e-8)
    }
  }
})

test('live panel, offline HTML and transparent windows all load the same renderer',()=>{
  const offline=require('../scripts/preview.cjs').assemble()
  for(const name of ['sequence','dragon','orange','whale','actions','atlas','gestures','movement','motion','turns','cels','render','stage']){
    const script='rig/'+name+'.js'
    for(const page of ['index.html','pet.html']){
      assert(fs.readFileSync(path.join(pub,page),'utf8').includes('src="'+script+'"'))
    }
    assert(offline.includes(fs.readFileSync(path.join(pub,script),'utf8')))
  }
  for(const name of ['skin','portrait','puppet','costume','props','traces']){
    for(const page of ['index.html','pet.html']){
      assert(!fs.readFileSync(path.join(pub,page),'utf8').includes('src="rig/'+name+'.js"'))
    }
  }
  for(const id of ids)for(const suffix of ['','-film'])
    assert(offline.includes(fs.readFileSync(path.join(pub,'rig',id+suffix+'.webp')).toString('base64')))
})

test('turning around blends the gait and the gaze without a jump',()=>{
  for(const id of ids){
    const active=player(id,'walk')
    assert.equal(active.frame(0).pose.stride,0)
    assert.equal(active.frame(.48).pose.stride,.5)
    const start=active.frame(1)
    active.face(-1,1)
    assert.deepEqual(active.frame(1),start)
    assert(Math.abs(active.frame(1.48).pose.turn)<1e-8)
    assert.equal(active.frame(2).pose.stride,-1)
    assert(active.frame(2).pose.gaze<0)
  }
})
test('both links have fixed spatial lengths and the cuff stays on the forearm',()=>{
  const {arm}=require('../plugins/codex-pet/public/rig/motion.js')
  for(const id of ids)for(const key of keysFor(id))for(const side of [-1,1]){
    const [upper,lower]=id==='deepseek'?[27,34]:[26,32]
    let prev
    for(let i=0;i<=Math.round(60*lengths[key]);i++){
      const a=arm(id,sample(id,key,i/60),side)
      const {sx,sy,ex,ey,ez,gx,gy,gz,wx,wy}=a
      assert(Math.abs(Math.hypot(ex-sx,ey-sy,ez)-upper)<1e-6)
      assert(Math.abs(Math.hypot(gx-ex,gy-ey,gz-ez)-lower)<1e-6)
      assert(Math.abs((gx-wx)*lower-(gx-ex)*7)<1e-6)
      assert(Math.abs((gy-wy)*lower-(gy-ey)*7)<1e-6)
      if(prev){
        assert(Math.hypot(ex-prev.ex,ey-prev.ey)<5,id+' '+key+' elbow jump')
        assert(Math.hypot(gx-prev.gx,gy-prev.gy)<8,id+' '+key+' grip jump')
      }
      prev=a
    }
  }
})
test('the raised palms face upwards and transitioning out of a wave never jumps',()=>{
  const {arm}=require('../plugins/codex-pet/public/rig/motion.js')
  for(const id of ids){
    for(const [key,t] of [['done',.6],['stretch',1.7],['wave',1.3]]){
      const p=sample(id,key,t)
      for(const s of [-1,1]){
        const side=s<0?'left':'right'
        if(p[side+'Open']<.9)continue
        const a=arm(id,p,s)
        assert(a.gy<a.wy)
        assert(s*p[side+'Hand']<0)
      }
    }
    const actor=player(id,'wave'),t=1.18
    const pose=actor.frame(t).pose
    actor.set('tea',t)
    assert.deepEqual(actor.frame(t).pose,pose)
    for(const side of [-1,1]){
      let a=arm(id,pose,side)
      for(let i=1;i<=24;i++){
        const b=arm(id,actor.frame(t+i/60).pose,side)
        assert(Math.hypot(a.ex-b.ex,a.ey-b.ey)<6)
        a=b
      }
    }
  }
})
test('task gestures settle once and repeated snapshots keep the bubble without replaying',async()=>{
  const vm=require('node:vm')
  const clock={now:0}
  const context={document:{hidden:false},performance:{now:()=>clock.now},
    Image:class {async decode(){}},window:{},
    requestAnimationFrame:fn=>{context.frame=fn;return 1},
    cancelAnimationFrame:()=>{},
    PetMotion:require('../plugins/codex-pet/public/rig/motion.js'),
    PetTurns:require('../plugins/codex-pet/public/rig/turns.js'),
    PetCels:require('../plugins/codex-pet/public/rig/cels.js'),
    PetRender:{make:()=>((ctx,pose,key)=>{context.key=key})}}
  const stage=vm.runInNewContext(fs.readFileSync(path.join(pub,'rig/stage.js'),'utf8')+'\nPetStage',context)
  const canvas={getContext:()=>({scale(){},clearRect(){}}),isConnected:true,dataset:{}}
  for(const name of ['ask','done']){
    stage.play(canvas,'gpt',name)
    await new Promise(resolve=>setImmediate(resolve))
    clock.now+=600;context.frame(clock.now)
    assert.equal(context.key,name)
    clock.now+=lengths[name]*1000;context.frame(clock.now)
    assert.equal(context.key,'idle')
    stage.play(canvas,'gpt',name)
    clock.now+=600;context.frame(clock.now)
    assert.equal(context.key,'idle')
  }
  // A green bubble can outlast its gesture by more than one sleep cycle.
  stage.play(canvas,'gpt','sleep',false,0,true,'done')
  clock.now+=6100;context.frame(clock.now)
  assert.equal(context.key,'sleep')
  stage.play(canvas,'gpt','sleep',false,0,true,'')
  clock.now+=12000;context.frame(clock.now)
  assert.equal(context.key,'sleep')
})

test('one-way paths stay at their destination when a tick arrives late',()=>{
  const actor=player('gpt','fold-plane')
  const end=lengths['fold-plane']+.12
  const before=actor.frame(end)
  assert(before.pose.phase>.99)
  actor.set('idle',end)
  assert.deepEqual(actor.frame(end),before)
  assert.equal(actor.frame(end+1).name,'idle')
})
