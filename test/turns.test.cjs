'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {ids,catalog}=require('../plugins/codex-pet/public/room.js')
const turns=require('../plugins/codex-pet/public/rig/turns.js')
const atlas=require('../plugins/codex-pet/public/rig/atlas.js')
const {animator,seconds,rate}=require('../scripts/clips.cjs')
const {character}=require('../scripts/export.cjs')

test('a desktop turn never skips an entire drawn angle in one frame',()=>{
  for(const id of ids)for(const action of [...Object.keys(turns.paths),'walk','walk-left']){
    const owner=catalog[action]?.owner
    if(owner&&owner!==id)continue
    const at=animator(id,action),count=seconds(action)*rate(action)
    let previous=0
    for(let i=0;i<=count;i++){
      const {name,pose,amount}=at(i/count)
      const seated=name==='paint'&&pose.phase>=turns.profile&&pose.phase<=1-turns.profile
      const angle=turns.frame(id,name,pose,amount)?.angle??(seated?90:0)
      const step=Math.abs((angle-previous+540)%360-180)
      assert(step<=turns.angleStep,id+'/'+action+' at '+i+' moved '+step+' degrees')
      previous=angle
    }
  }
})

test('turns pass through the painted profiles in order and use complete, handed strides',()=>{
  for(const id of ids){
    function exposures(key){
      const frame=animator(id,key),count=Math.round(seconds(key)*rate(key))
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
    const angles=['right90','right135','back','left135','left90']
    if(id==='claude')angles.reverse()
    assert.deepEqual(exposures('dance').filter(k=>angles.includes(k)),angles)
    for(const [walk,side] of [['walk','R'],['walk-left','L']]){
      const steps=exposures(walk).filter(k=>/^(pass|step)/.test(k))
      const cycle=[0,1,2,3].flatMap(n=>['step'+side+n,'pass'+side+n])
      assert.equal(new Set(steps).size,8)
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
    for(const [action,n,key] of [['peek',.27,'left90'],['peek',.73,'right90'],[solo,t,'back']]){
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
      expected.drawImage(image,...atlas[id][key].slice(0,4),-160,-305,320,320)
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
