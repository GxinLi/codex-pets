'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {ids,catalog}=require('../plugins/codex-pet/public/room.js')
const turns=require('../plugins/codex-pet/public/rig/turns.js')
const atlas=require('../plugins/codex-pet/public/rig/atlas.js')
const {make}=require('../plugins/codex-pet/public/rig/render.js')
const {animator,seconds,rate}=require('../scripts/clips.cjs')
const {character}=require('../scripts/export.cjs')
const {matchBlue}=require('../plugins/codex-pet/public/rig/palette.js')

test('desktop turns respect the native 24 fps cadence without abrupt angle cuts',()=>{
  for(const id of ids)for(const action of [...Object.keys(turns.paths),'walk','walk-left']){
    const owner=catalog[action]?.owner
    if(owner&&owner!==id)continue
    const at=animator(id,action),count=Math.round(seconds(action,id)*rate(action,id))
    let previous=0
    for(let i=0;i<=count;i++){
      const {name,pose,amount}=at(i/count)
      const seated=name==='paint'&&pose.phase>=turns.profile&&pose.phase<=1-turns.profile
      const angle=turns.frame(id,name,pose,amount)?.angle??(seated?90:0)
      const step=Math.abs((angle-previous+540)%360-180)
      assert(step<20,id+'/'+action+' at '+i+' moved '+step+' degrees')
      previous=angle
    }
  }
})

test('front-facing gestures keep their balance when a turn starts or ends',()=>{
  const ctx=createCanvas(1,1).getContext('2d')
  let head
  ctx.drawImage=()=>{
    const m=ctx.getTransform()
    head??=[m.e-200*m.c,m.f-200*m.d]
  }
  for(const id of ids){
    const draw=make(id,{}, {})
    for(const key of Object.keys(turns.paths)){
      if(key==='paint'||catalog[key].owner&&catalog[key].owner!==id)continue
      const at=animator(id,key),count=Math.round(seconds(key,id)*rate(key,id))
      function position({name,pose,amount}){
        head=null
        draw(ctx,pose,name,amount)
        return head
      }
      let prior=at(0),turned=false
      for(let i=1;i<=count;i++){
        const frame=at(i/count)
        const angled=!!turns.frame(id,key,frame.pose,frame.amount)
        if(angled!==turned){
          const [x,y]=position(prior),[u,v]=position(frame)
          assert(Math.hypot(x-u,y-v)<1,id+'/'+key+' shifted on frame '+i)
        }
        prior=frame;turned=angled
      }
    }
  }
})

test('a whale turning away never flashes the near eye again before returning',()=>{
  const arc=Array.from({length:91},(_,i)=>90+i/4)
  const sequence=angles=>[...new Set(angles.map(a=>turns.exposure('hid-smile',0,a,'deepseek').key))]
  const forward=['right90','lead4','pivot4','right112']
  assert.deepEqual(sequence(arc),forward)
  assert.deepEqual(sequence(arc.reverse()),forward.reverse())
  assert.equal(turns.exposure('dance',0,19*turns.angleStep,'claude').key,'follow4')
})

test('turns pass through the painted profiles in order and use complete, handed strides',()=>{
  for(const id of ids){
    function exposures(key){
      const frame=animator(id,key),count=Math.round(seconds(key,id)*rate(key,id))
      const keys=[]
      for(let i=0;i<count;i++){
        const {name,pose,amount}=frame(i/count)
        const view=turns.frame(id,name,pose,amount)
        if(!view?.key)continue
        assert(atlas[id][view.key],id+' '+view.key)
        if(view.rim)assert(atlas[id][view.rim],id+' '+view.rim)
        if(view.key!==keys.at(-1))keys.push(view.key)
      }
      return keys
    }
    for(const key of Object.keys(turns.paths)){
      if(catalog[key].owner&&catalog[key].owner!==id)continue
      assert(exposures(key).some(k=>k!=='idle'),id+' '+key)
    }
    const clockwise=id==='claude'?-1:1
    assert.equal(turns.heading(id,'dance',1),720*clockwise)
    const bearings=exposures('dance').map(k=>turns.painted.indexOf(k)).map(i=>(i*clockwise+64)%64)
    let swept=0
    for(let i=1;i<bearings.length;i++){
      const travel=(bearings[i]-bearings[i-1]+64)%64
      assert(travel<=4,id+' jumped across the turn ring')
      swept+=travel
    }
    assert(swept>=126,id+' missed part of a rotation')
    for(const [walk,side] of [['walk','R'],['walk-left','L']]){
      const steps=exposures(walk).filter(k=>/^(pass|step)/.test(k))
      const cycle=[0,1,2,3].flatMap(n=>['step'+side+n,'pass'+side+n])
      assert.equal(new Set(steps).size,8)
      for(let j=1;j<steps.length;j++){
        assert.equal(steps[j],cycle[(cycle.indexOf(steps[j-1])+1)%8],
          id+' '+walk+' skipped a step during the turn')
      }
      const first=steps.indexOf(cycle[0])
      assert.deepEqual(steps.slice(first,first+8),cycle)
    }
  }
})

test('held profiles and rear views preserve one whole drawing from crown to shoes',async()=>{
  const actual=createCanvas(320,320).getContext('2d')
  const expected=createCanvas(320,320).getContext('2d')
  const pixels=c=>Buffer.from(c.getImageData(0,0,320,320).data.buffer)
  for(const [id,solo,t] of [['gpt','wing-check',.5],['claude','braid',.73],['deepseek','scan',.47]]){
    const image=await loadImage('plugins/codex-pet/public/rig/'+id+'.webp')
    const draw=await character(id)
    const cases=id==='deepseek'
      ?[['fin-check',.48,'left90'],['tail-hide',.31,'back']]
      :[['peek',.27,'left90'],['peek',.73,'right90'],[solo,t,'back']]
    for(const [action,n,key] of cases){
      const {pose,name,amount}=animator(id,action)(n)
      const view=turns.frame(id,name,pose,amount)
      assert.equal(view.key,key)
      actual.clearRect(0,0,320,320)
      expected.clearRect(0,0,320,320)
      draw(actual,pose,name,amount)
      expected.save()
      expected.translate(160+view.x,304+view.y)
      expected.rotate(view.roll)
      expected.scale(.911,.911)
      if(id==='deepseek'){
        const tile=createCanvas(320,320),c=tile.getContext('2d')
        const mirrored=key==='left90'?'right90':key
        c.drawImage(image,...atlas[id][mirrored].slice(0,4),0,0,320,320)
        const pixels=c.getImageData(0,0,320,320)
        matchBlue(pixels.data)
        c.putImageData(pixels,0,0)
        expected.scale(-1,1)
        expected.drawImage(tile,-160,-305,320,320)
      }else expected.drawImage(image,...atlas[id][key].slice(0,4),-160,-305,320,320)
      expected.restore()
      assert(pixels(actual).equals(pixels(expected)),id+' '+key)
    }
  }
})

test('the whale fluke stays attached to the body at the furthest leans',async()=>{
  const draw=await character('deepseek'),c=createCanvas(320,320).getContext('2d')
  for(const [key,n] of [['stretch',.472],['balance',.794],['think',.708],['peek',.594],['detective',.614],['eureka',.569]]){
    const {name,pose,amount}=animator('deepseek',key)(n)
    c.clearRect(0,0,320,320)
    draw(c,pose,name,amount)
    // Flood from the torso. Ignore free-floating thought bubbles above it.
    const a=c.getImageData(0,0,320,320).data
    const queue=[160*320+160]
    for(let j=0;j<queue.length;j++){
      for(const offset of [-321,-320,-319,-1,1,319,320,321]){
        const pixel=queue[j]+offset
        if(a[4*pixel+3]>=95){
          a[4*pixel+3]=0
          queue.push(pixel)
        }
      }
    }
    let loose=0
    for(let i=210*320;i<320*320;i++)if(a[4*i+3]>=95)loose++
    assert(loose<20,key+' has '+loose+' disconnected pixels')
  }
})
