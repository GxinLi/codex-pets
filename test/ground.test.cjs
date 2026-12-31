'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {pin,support}=require('../plugins/codex-pet/public/rig/ground.js')
const {sharpen}=require('../scripts/ink.cjs')

const size=320
function sprite(sole){
  const pixels=new Uint8ClampedArray(4*size*size)
  for(let y=sole-25;y<=sole;y++){
    pixels.fill(255,4*(y*size+136),4*(y*size+167))
  }
  return pixels
}

test('support follows the solid sole through sway and ignores stray particles',()=>{
  for(const y of [296,300,305,310]){
    const pixels=sprite(y)
    pixels[4*(312*size+163)+3]=255
    assert.equal(support(pixels,size),y)
    assert(pin(pixels,size,'idle',{jump:0}))
    assert.equal(support(pixels,size),303)
  }
})

test('the ground line retains take-off height and suspended poses',()=>{
  const airborne=sprite(279)
  pin(airborne,size,'done',{jump:24})
  assert.equal(support(airborne,size),281)
  for(const key of ['drag','swing','work','paint','garden']){
    const pixels=sprite(289)
    assert.equal(pin(pixels,size,key,{jump:0}),false)
    assert.equal(support(pixels,size),289)
  }
})

test('ink correction retains alpha and strengthens interior lines',()=>{
  const pixels=sprite(301)
  const line=4*(288*size+151)
  for(let j=0;j<3;j++)pixels[line+j]=140
  const edge=4*(288*size+136)
  pixels[edge+3]=170
  const before=pixels.slice()
  sharpen(size)(pixels)
  assert(pixels[line]<before[line])
  assert.equal(pixels[edge],before[edge])
  for(let i=3;i<pixels.length;i+=4)assert.equal(pixels[i],before[i])
})
