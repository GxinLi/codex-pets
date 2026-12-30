'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {character}=require('../scripts/export.cjs')
const {Room,ids,actions,catalog,idleMs,keysFor,groupsFor}=require('../plugins/codex-pet/public/room.js')
const {animator,seconds,rate,clipsFor}=require('../scripts/clips.cjs')
const {checkClips}=require('../scripts/release.cjs')

test('the picker, schedule, two walk directions and packaged files agree',()=>{
  assert.deepEqual(Object.keys(actions),Object.keys(catalog))
  for(const [key,a] of Object.entries(catalog)){
    if(a.group!=='manual')assert.equal(idleMs[key],seconds(key)*1000)
    else assert(!Object.hasOwn(idleMs,key))
    assert.equal(actions[key],a.label)
  }
  assert.equal(seconds('walk-left'),seconds('walk'))
  assert.equal(seconds('sleep-loop'),seconds('sleep'))
  checkClips('plugins/codex-pet')
})

test('all release gestures meet at the same painted rest frame without a pop',async()=>{
  const canvas=createCanvas(320,320),c=canvas.getContext('2d')
  for(const id of ids){
    const draw=await character(id)
    const pixels=({pose,name,amount})=>{
      c.clearRect(0,0,320,320)
      draw(c,pose,name,amount)
      return Buffer.from(c.getImageData(0,0,320,320).data.buffer)
    }
    const rest=pixels(animator(id,'idle')(0))
    for(const key of clipsFor(id)){
      const at=animator(id,key)
      const start=pixels(at(0))
      if(key!=='sleep-loop')assert(start.equals(rest),id+' '+key+' entry')
      assert(pixels(at(1)).equals(start),id+' '+key+' exit')
      // Sample the first/last actual display step too. Guard against a
      // discontinuity hidden by the encoder omitting the duplicate endpoint.
      if(key==='sleep-loop'||key==='idle')continue
      const dn=1/(rate(key)*seconds(key))
      for(const n of [dn,1-dn]){
        const frame=pixels(at(n))
        let diff=0
        for(let i=3;i<rest.length;i+=4)diff+=Math.abs(rest[i]-frame[i])
        assert(diff/255<800,id+' '+key+' edge delta '+Math.round(diff/255))
      }
    }
  }
})

test('each pet has 34 shared and 46 exclusive gestures in its own menus',()=>{
  const shared=keysFor('all')
  const names=new Set()
  assert.equal(shared.length,34)
  for(const id of ids){
    const room=new Room(),keys=keysFor(id)
    assert.equal(keys.length,80)
    assert.equal(clipsFor(id).length,82)
    assert.deepEqual(keys.filter(k=>!catalog[k].owner),shared)
    const groups=groupsFor(id)
    for(const key of keys){
      const gesture=catalog[key]
      assert(groups[gesture.group])
      assert(room.command({type:'play',id,value:key}))
      assert.equal(room.snapshot().pets[id].action,key)
      if(!gesture.owner)continue
      assert.equal(gesture.owner,id)
      assert(!names.has(gesture.label))
      names.add(gesture.label)
      for(const who of ['all',...ids.filter(other=>other!==id)]){
        const before=room.snapshot()
        assert.equal(room.command({type:'play',id:who,value:key}),false)
        assert.deepEqual(room.snapshot(),before)
      }
    }
  }
  assert.equal(names.size,138)
  const room=new Room()
  assert(room.command({type:'solo',id:'all'}))
  const snapshot=room.snapshot()
  for(const id of ids)assert.equal(catalog[snapshot.pets[id].action].owner,id)
})

test('large changes of view spread the silhouette change across several frames',async()=>{
  const c=createCanvas(256,256).getContext('2d')
  c.scale(.8,.8)
  for(const id of ids){
    const draw=await character(id)
    for(const key of ['paint','read','sleep','walk','walk-left','dance']){
      const at=animator(id,key)
      const frames=Math.round(seconds(key)*rate(key))
      let prior
      const end=key==='paint'||key==='sleep'?22:frames
      for(let i=0;i<=end;i++){
        const {pose,name,amount}=at(i/frames)
        c.clearRect(0,0,320,320)
        draw(c,pose,name,amount)
        const pixels=c.getImageData(0,0,256,256).data
        if(prior){
          let diff=0
          for(let k=3;k<pixels.length;k+=4)diff+=Math.abs(pixels[k]-prior[k])
          assert(diff/255<3200,id+' '+key+' step '+i+' silhouette jump '+Math.round(diff/255))
        }
        prior=pixels
      }
    }
  }
})
