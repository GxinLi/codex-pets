'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {track,launch,step}=require('../plugins/codex-pet/public/physics.js')

test('slow placement, taps and holding before release never launch a pet',()=>{
  const drag={}
  track(drag,0,0,10)
  assert.equal(launch(drag,0,0,11),undefined)
  track(drag,24,0,160)
  assert.equal(launch(drag,24,0,161),undefined)
  track(drag,150,0,200)
  track(drag,150,0,285)
  assert.equal(launch(drag,150,0,286),undefined)
})
test('throws are speed limited, bounce within the work area and settle',()=>{
  const drag={},bounds={left:-300,right:120,top:0,bottom:260}
  track(drag,-200,245,0)
  track(drag,105,30,10)
  const f=launch(drag,105,30,11)
  assert(Math.hypot(f.vx,f.vy)<=1850.001)
  assert(step(f,.04,bounds).impact)
  assert(f.vx<0&&f.vy>0)
  let done=false
  for(let i=0;i<210&&!done;i++){
    done=step(f,1/60,bounds).done
    assert(f.x>=bounds.left&&f.x<=bounds.right&&f.y>=bounds.top&&f.y<=bounds.bottom)
  }
  assert(done)
  assert.equal(f.y,bounds.bottom)
})
test('a fast throw cannot skip a nearby pet during a long tick',()=>{
  const f={x:0,y:0,vx:1800,vy:0,age:0}
  assert(step(f,.08,{left:-200,right:500,top:-100,bottom:300},[{x:90,y:0,radius:55}]).impact)
  assert(f.x<35&&f.vx<0)
})
