'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {motion,character}=require('../scripts/export.cjs')
const {ids}=require('../plugins/codex-pet/public/room.js')
const atlas=require('../plugins/codex-pet/public/rig/atlas.js')
const skin=require('../plugins/codex-pet/public/rig/skin.js')
const {poses,bind,fixture}=require('../plugins/codex-pet/public/rig/render.js')

function pose(id,name,n){
  return motion.sample(id,name,n*motion.lengths[name],5*n)
}
function model(id,key){
  return bind(skin.rig(id,key,atlas[id][key]))
}
test('painted layers maintain their proportions and handedness during every desktop frame',()=>{
  const {animator,seconds,rate,clipsFor}=require('../scripts/clips.cjs')
  for(const id of ids)for(const name of clipsFor(id)){
    const sample=animator(id,name),count=Math.round(rate(name,id)*seconds(name,id))
    const actionName=sample(.5).name
    if(motion.catalog[actionName].owner)continue
    const r=model(id,poses[actionName]||'idle')
    for(let i=0;i<=count;i++){
      const {name:action,pose:p}=sample(i/count)
      const {transforms,loc,horizontal}=skin.frame(r,p,action)
      assert.equal(Math.abs(horizontal),.911)
      assert.equal(Object.keys(transforms).length,r.parts.length+1)
      for(const [label,T] of Object.entries(transforms)){
        const tag=id+'/'+name+' '+label+' at '+i
        const areaScale=T.a*T.a+T.b*T.b
        if(label==='heart')assert(areaScale>=.67**2-1e-12&&areaScale<=1+1e-12,tag+' inflation')
        else assert(Math.abs(areaScale-1)<1e-12,tag+' scale')
        const [x,y]=loc(120,140,label),[a,b]=loc(180,140,label),[u,v]=loc(120,200,label)
        const area=(a-x)*(v-y)-(b-y)*(u-x)
        assert(Math.abs(area-3600*.911*horizontal*areaScale)<1e-8,tag+' shear')
        assert(Math.abs((a-x)*(u-x)+(b-y)*(v-y))<1e-8,tag+' angle')
      }
    }
  }
})

test('the easel stays still as the brush moves, the fingers tap above the laptop base',async()=>{
  const c=createCanvas(320,320).getContext('2d')
  for(const [i,id] of ids.entries()){
    const draw=await character(id)
    for(const name of ['paint','work']){
      const painting=name==='paint'
      const [x,y,,,hx,hy]=painting?fixture.brush[i]:fixture.work[i]
      const fixed=painting?[243,129,12,72]:[x+21,y+9,27,22]
      const moving=painting?[x-9,y-9,19,19]:[hx-6,hy-8,16,14]
      // The crop is in source coordinates, before the desktop's foot alignment.
      function pixels([u,v,w,h]){
        const xx=Math.round(160+(u-160)*.911),yy=Math.round(304+(v-305)*.911)
        return c.getImageData(id==='deepseek'?320-xx-w:xx,yy,w,h).data
      }
      function difference(a,b){
        let sum=0
        for(let k=0;k<a.length;k++)sum+=Math.abs(a[k]-b[k])
        return sum/a.length
      }
      let base,palm,gripChange=0,propChange=0
      for(let j=0;j<18;j++){
        c.clearRect(0,0,320,320)
        // The closed computer is carried in and opened before typing.
        draw(c,pose(id,name,painting?.12+.031*j:.325+.020*j),name)
        const body=pixels(fixed),grip=pixels(moving)
        if(!j){
          base=body;palm=grip
          assert(base.filter((v,k)=>k%4===3&&v>190).length>base.length*.16,id+' empty prop crop')
        }
        gripChange=Math.max(gripChange,difference(grip,palm))
        propChange=Math.max(propChange,difference(body,base))
      }
      assert(propChange<.25,id+'/'+name+' prop drift '+propChange)
      assert(gripChange>5,id+'/'+name+' stalled grip '+gripChange)
    }
  }
})
// Check the actual attachment geometry at every display time, including
// times when the torso is furthest from the grip or the head is tilted.
test('the drinking straw meets the moving lips and stays in the lid throughout the sip',()=>{
  const {straw}=require('../plugins/codex-pet/public/rig/render.js')
  for(const [i,id] of ids.entries()){
    const [x,y,u,v]=fixture.tea[i],r=model(id,'tea')
    let drinking=0
    for(let j=0;j<264;j++){
      const p=pose(id,'tea',j/264)
      const {loc}=skin.frame(r,p,'tea')
      const {tip,lid}=straw(r,loc,p)
      assert.deepEqual(lid,loc(u,v,'cup'))
      if(p.straw<.72)continue
      const lips=loc(x,y)
      assert(Math.hypot(tip[0]-lips[0],tip[1]-lips[1])<.01,id+' detached straw at '+j)
      drinking++
    }
    assert(drinking>=108,id+' shortened sip')
  }
})

test('both book covers, spine, violin and baton retain their painted lengths during motion',()=>{
  const rigid=(id,key,label,lines)=>{
    const r=model(id,key)
    const count=Math.round(60*motion.lengths[key])
    for(let j=0;j<count;j++){
      const {loc,transforms}=skin.frame(r,pose(id,key,j/count),key)
      assert(Object.hasOwn(transforms,label))
      for(const [x,y,u,v] of lines){
        const a=loc(x,y,label),b=loc(u,v,label)
        const error=Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-.911*Math.hypot(x-u,y-v))
        assert(error<1e-10,id+'/'+key+' length drift '+error+' at '+j)
      }
    }
  }
  for(const [i,id] of ids.entries()){
    const [x,y,,top,w,bottom]=fixture.book[i]
    rigid(id,'read','book',[[x,y,x,bottom],[x-w,top,x+w,top],[x-w,top,x,bottom],
      [x+w,top,x,bottom],[x-w,y+19,x+w,y+19]])
    const [,,u,v,,,grip]=fixture.tea[i]
    rigid(id,'tea','cup',[[u-16,v,u+16,v],[u-14,v,u+12,grip+19]])
  }
  rigid('gpt','special','body',[[171,184,276,189],[187,166,248,190],[190,170,196,197]])
  rigid('claude','special','baton',[[54,107,83,156]])
})
