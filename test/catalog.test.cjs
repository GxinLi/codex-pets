'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {character}=require('../scripts/export.cjs')
const {ids,actions,catalog,idleMs}=require('../plugins/codex-pet/public/room.js')
const {animator,seconds,rate,actions:clips}=require('../scripts/clips.cjs')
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
    for(const key of clips){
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
