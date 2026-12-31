'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {matchBlue}=require('../plugins/codex-pet/public/rig/palette.js')

test('the whale’s blue midtones match across differently lit drawings without changing alpha',()=>{
  // The three source ramps represent a dark rest pose, a paler close-up
  // and a turned pose. Use actual colors from the uncorrected atlas.
  for(const ramp of [
    [[74,77,101],[93,99,130],[108,117,146]],
    [[92,92,115],[109,111,140],[122,124,151]],
    [[84,87,114],[98,101,130],[109,115,145]]
  ]){
    const pixels=new Uint8ClampedArray([...ramp.flatMap(p=>[...p,255]),222,203,197,255,0,0,0,0,65,83,116,99])
    matchBlue(pixels)
    assert.deepEqual([...pixels.slice(0,12)],[52,62,107,255,74,92,151,255,91,109,171,255])
    assert(pixels[12]<240&&pixels[13]<218&&pixels[14]<210)
    assert.deepEqual([...pixels.filter((_,k)=>k%4===3)],[255,255,255,255,0,99])
    assert.deepEqual([...pixels.slice(16,20)],[0,0,0,0])
  }
})
