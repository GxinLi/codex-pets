'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {articulated}=require('../scripts/articulated.cjs')
const {standing}=require('../plugins/codex-pet/public/rig/articulated.js')
const {animator,clipsFor,rate,seconds}=require('../scripts/clips.cjs')
const {fixture}=require('../plugins/codex-pet/public/rig/contacts.js')
const pets=['gpt','claude']

test('the desktop pose never bends the face, shears the dress or scales the hem',()=>{
  for(const id of pets)for(const clip of clipsFor(id)){
    const sample=animator(id,clip),count=Math.round(rate(clip,id)*seconds(clip,id))
    for(let i=0;i<count;i++){
      const {pose,name}=sample(i/count)
      const p=standing(id,pose,name)
      assert(p.rigid&&p.pitch===0&&p.yaw===0&&p.twist===0&&p.skirt===0)
      assert(Math.abs(p.crouch)<=5)
    }
  }
})
for(const [index,id] of pets.entries())test(id+' keeps the screen fixed, both shoes visible and the sleep cut continuous',async()=>{
  const draw=await articulated(id)
  const c=createCanvas(320,320).getContext('2d')
  function frame(key,t){
    c.clearRect(0,0,320,320)
    const {pose,name,amount}=animator(id,key)(t)
    draw(c,pose,name,amount,key)
  }
  function crop(x=0,y=0,w=320,h=320){
    return Buffer.from(c.getImageData(x,y,w,h).data.buffer)
  }
  frame('sleep-loop',0)
  const asleep=crop()
  for(const [key,t] of [['sleep-start',1],['sleep-end',0]]){
    frame(key,t)
    assert(crop().equals(asleep),key)
  }
  const [x,y,,,hx,hy]=fixture.work[index]
  function region(x,y){
    return crop(Math.round(160+.911*(x-160)),Math.round(304+.911*(y-305)),13,10)
  }
  frame('work',.22)
  const screen=region(x+21,y+9),fingers=region(hx-7,hy-9)
  let moved=false
  for(let i=0;i<24;i++){
    frame('work',.23+i*.018)
    assert(region(x+21,y+9).equals(screen),'stationary laptop')
    moved||=!region(hx-7,hy-9).equals(fingers)
  }
  assert(moved)
  for(const key of ['walk','walk-left']){
    for(const t of [.25,.375,.5,.625,.75]){
      frame(key,t)
      const sole=crop(55,299,210,6)
      const xs=[]
      for(let i=3;i<sole.length;i+=4)if(sole[i]>150)xs.push((i>>2)%210)
      assert(xs.length>0&&Math.max(...xs)-Math.min(...xs)>40,key+' foot contact '+t)
    }
  }
})
