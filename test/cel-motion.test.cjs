'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {interpolate}=require('../scripts/cel-motion.cjs')
const {cadence}=require('../scripts/check-clips.cjs')

test('a moving detail follows the fractional pose without double edges or loss of alpha',()=>{
  const tween=interpolate()
  const draw=(c,i)=>{
    c.fillStyle='#5ce08f'
    c.beginPath()
    c.arc(150+i*9,142,35,0,Math.PI*2)
    c.fill()
  }
  for(const t of [.125,.25,.5,.75,.875]){
    const pixels=tween(draw,0,1,t).data()
    assert(pixels.equals(tween(draw,1,0,1-t).data()),'return path must be identical')
    let x=0,area=0,fringe=0
    for(let i=0;i<320*320;i++){
      const alpha=pixels[4*i+3]
      area+=alpha
      x+=alpha*(i%320+.5)
      if(alpha>20&&alpha<230)fringe++
    }
    assert(Math.abs(x/area-(150+9*t))<.25)
    assert(Math.abs(area/255-Math.PI*35**2)<50)
    assert(fringe<400,'the silhouette should travel instead of dissolving')
  }
})

test('a new prop is solid from the moment it reaches the palm',()=>{
  const tween=interpolate()
  function draw(c,id){
    if(id==='held')c.fillRect(128,202,64,40)
  }
  const alpha=t=>tween(draw,'empty','held',t,true).data()[(220*320+160)*4+3]
  assert.equal(alpha(.4),0)
  assert.equal(alpha(.6),255)
})

test('the frame audit distinguishes sustained motion from isolated changes and holds',()=>{
  assert.deepEqual(cadence([.1,.02,.01,.01,5,.3,.8,1,1.2,1.1]),{
    peaks:[5],longest:3,maximum:5,delta:5
  })
})
