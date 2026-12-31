'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sharp=require('sharp')
const {createCanvas}=require('@napi-rs/canvas')
const {character,motion}=require('../scripts/export.cjs')
const {animator,clipsFor,rate,seconds}=require('../scripts/clips.cjs')
const {make}=require('../plugins/codex-pet/public/rig/render.js')
const cels=require('../plugins/codex-pet/public/rig/cels.js')
const turns=require('../plugins/codex-pet/public/rig/turns.js')
const atlas=require('../plugins/codex-pet/public/rig/atlas.js')
const root='plugins/codex-pet/public/rig/'
const ids=Object.keys(atlas)

test('the packed drawings agree with every action, including the eight extra prop pairs',async()=>{
  for(const id of ids){
    const {count,...index}=cels.layout(id,atlas[id])
    const {digest,...actual}=JSON.parse(fs.readFileSync(root+id+'-film.json','utf8'))
    assert.deepEqual(actual,index,id+' needs a fresh atlas')
    const {width,height,hasAlpha}=await sharp(root+id+'-film.webp').metadata()
    assert.equal(width,index.columns*index.tile)
    assert.equal(height,Math.ceil(count/index.columns)*index.tile)
    assert(hasAlpha)
    assert.deepEqual(Object.keys(cels.stories[id]),motion.keysFor(id))
    assert.equal(index.tile,320)
    for(const prefix of ['f','z','q']){
      for(let i=1;i<=16;i++)assert(Number.isInteger(index.key[prefix+i]),id+'/'+prefix+i)
    }
    for(let i=1;i<=16;i++)assert(atlas[id]['receive'+i],id+'/receive'+i)
    assert(!Object.keys(atlas[id]).some(k=>/^(?:scout|take\d+_|kneel|brush\d+)/.test(k)))
    for(const [name,track] of Object.entries(cels.stories[id])){
      assert.deepEqual(track[0],[0,'idle'])
      assert.deepEqual(track.at(-1),[1,'idle'])
      for(let i=1;i<track.length;i++)assert(track[i][0]>track[i-1][0],name)
    }
  }
})

test('props appear in open hands without a turn, except for facing the easel',()=>{
  for(const id of ids){
    for(const name of [...Object.keys(cels.handoffs[id]),'paint']){
      const at=animator(id,name),n=Math.round(seconds(name,id)*rate(name,id)),label=id+'/'+name
      const seen=[],occupied=[],angles=[]
      for(let i=0;i<n;i++){
        const {pose,amount}=at(i/n)
        const view=turns.frame(id,name,pose,amount)
        if(name!=='paint')assert.equal(view,null,label)
        const frame=view||cels.sample(id,name,pose)
        const key=frame.k<.5?frame.a:frame.b
        if(key!==seen.at(-1))seen.push(key)
        if(cels.grip(key))occupied.push(i)
        if(view)angles.push(view.angle)
      }
      const boundary=k=>/^(?:receive|lift|carry|z|q)\d+$/.test(k)
      const expected=cels.stories[id][name].map(([,k])=>k).filter((k,i,a)=>k!==a[i-1]&&boundary(k))
      assert.deepEqual(seen.filter(boundary),expected,label)
      assert.equal(seen[0],'idle',label)
      assert.equal(seen.at(-1),'idle',label)
      const first=seen.findIndex(cels.grip),last=seen.findLastIndex(cels.grip)
      assert(seen.slice(first,last+1).every(cels.grip),label)
      if(name==='paint'){
        assert(angles.every(a=>a>=0&&a<=90),label)
        assert(angles.length>=60,label)
        assert.deepEqual(seen.filter(k=>/^z/.test(k)),Array.from({length:16},(_,i)=>'z'+Math.min(i+1,16-i)),label)
        assert.equal(seen[first-1],'z4')
        assert.equal(seen[last+1],'z4')
        continue
      }
      const hands=seen.slice(0,first).filter(k=>k.startsWith('receive'))
      assert(hands.length>=5,label)
      assert.equal(seen[first-1],hands.at(-1),label)
      assert.deepEqual(seen.slice(last+1).filter(k=>k.startsWith('receive')).reverse(),hands,label)
      const {appear,start,end,vanish}=cels.handoffs[id][name]
      assert(appear<start&&start<end&&end<vanish,label)
      assert(Math.abs(occupied[0]-appear*n)<=1,label)
      assert(Math.abs(occupied.at(-1)-vanish*n)<=1,label)
    }
  }
})

test('interruptions during pickup lower from the same grip and never rewind a release',()=>{
  for(const [id,name] of [['gpt','camera'],['claude','mirror'],['deepseek','rice'],['gpt','read'],['claude','work'],['deepseek','paint']]){
    const story=cels.stories[id][name]
    const [phase,pose]=story.find(([,key])=>cels.grip(key))
    const t=phase*motion.sourceSeconds(name)
    const {from,to,duration}=cels.release(id,name,t)
    assert(from>t&&from<to&&duration<=(name==='paint'?2.5:1.8))
    assert((to-from)/duration<=1.20001,name+' must not rush the release')
    const down=cels.sample(id,name,{phase:from/motion.sourceSeconds(name)})
    assert.equal(down.k<.5?down.a:down.b,pose)
    assert.equal(cels.release(id,name,from).from,from)
    assert.equal(cels.release(id,name,to),null)
  }
})

test('an interrupted reach retracts through the same drawing without summoning a prop',()=>{
  for(const id of ids)for(const name of [...Object.keys(cels.handoffs[id]),'paint']){
    const length=motion.sourceSeconds(name)
    for(const [phase,key] of cels.stories[id][name]){
      if(!/^(receive|z|right90)/.test(key))continue
      const t=phase*length,exit=cels.release(id,name,t)
      const label=id+'/'+name+' '+key
      assert(exit&&exit.from>=t&&exit.to<=length,label)
      const {a,b,k}=cels.sample(id,name,{phase:exit.from/length})
      assert.equal(k<.5?a:b,key,label)
      assert.equal(cels.release(id,name,exit.from).from,exit.from,label)
    }
  }
})

test('hands move through intermediate drawings without interpolating a prop into existence',()=>{
  for(const id of ids){
    const {links}=cels.layout(id,atlas[id])
    assert.equal(Object.keys(cels.handoffs[id]).length,32)
    for(const name of Object.keys(cels.handoffs[id])){
      const story=cels.stories[id][name].map(([,k])=>k)
      const hands=story.filter(cels.grip)
      assert(hands.length>=4,id+'/'+name)
      assert.equal(hands[0],hands.at(-1),id+'/'+name)
    }
    for(const [name,[,count]] of Object.entries(links)){
      const [a,b]=name.split('~')
      if(cels.grip(a)!==cels.grip(b))assert.equal(count,0,id+'/'+name)
      else if(cels.grip(a)||a.startsWith('receive'))assert(count>0,id+'/'+name)
    }
  }
})

test('each frame draws one complete pet, with a single optional foreground screen or easel',t=>{
  // Record only image transfers. Stars, bubbles and other paths use the
  // vector API and can be ignored when counting character exposures.
  const base={},film={},ignore=()=>{}
  let calls=[]
  const gradient=()=>({addColorStop:ignore})
  const c=new Proxy({drawImage(...args){calls.push(args)},createRadialGradient:gradient,createLinearGradient:gradient},
    {get:(obj,k)=>obj[k]??ignore})
  for(const id of ids){
    const draw=make(id,base,film)
    const {count,tile,columns,key}=cels.layout(id,atlas[id])
    const drawnSlots=new Set(Object.values(key))
    let interpolated=0,displayed=0
    const ring=new Set()
    let originals=0
    for(let j=0;j<64;j++){
      calls=[]
      draw.bearing(c,j*360/64)
      assert.equal(calls.length,1)
      if(calls[0][0]===base)originals++
      ring.add([calls[0][0]===base,...calls[0].slice(1,5)].join('/'))
    }
    // The whale omits follow4 to keep the near eye hidden as it turns.
    assert.equal(ring.size,id==='deepseek'?63:64)
    assert.equal(originals,64)
    for(const action of clipsFor(id)){
      const at=animator(id,action),frames=Math.round(seconds(action,id)*rate(action,id))
      for(let i=0;i<frames;i++){
        const {pose,name,amount}=at(i/frames)
        calls=[]
        draw(c,pose,name,amount)
        const fixed=amount>0&&(name==='work'||name==='paint')
        assert.equal(calls.length,fixed?2:1,id+'/'+action+' at '+i)
        const [image,x,y,w,h,u,v,dw,dh]=calls[0]
        displayed++
        assert(image===base||image===film)
        assert(w===h&&w===(image===film?tile:320))
        assert(u===-160&&v===-305&&dw===320&&dh===320)
        if(image===film){
          const col=x/tile,row=y/tile
          assert(Number.isInteger(col)&&Number.isInteger(row)&&col>=0&&col<columns&&row>=0&&row*columns+col<count)
          if(!drawnSlots.has(row*columns+col))interpolated++
        }
        if(fixed)assert.deepEqual(calls[1].slice(1,5),atlas[id][name].slice(0,4))
      }
    }
    // The duration of each beat affects this ratio. Check the actual keys
    // below instead of requiring a majority of held drawings.
    t.diagnostic(id+' interpolated frames '+interpolated+'/'+displayed)
    assert(interpolated>displayed/3,id+' should ease between adjacent poses')
    const keyed=make(id,base,film,()=>assert.fail('interpolated an exact key pose'))
    for(const [name,track] of Object.entries(cels.stories[id])){
      if(name==='walk'||turns.paths[name])continue
      for(const [phase,pose] of track){
        calls=[]
        const time=phase*motion.lengths[name]
        keyed(c,{...motion.sample(id,name,time,5*phase),phase},name)
        const painted=atlas[id][pose],slot=key[pose]
        const src=painted?painted.slice(0,4):[slot%columns*tile,Math.floor(slot/columns)*tile,tile,tile]
        assert.equal(calls[0][0],painted?base:film,id+'/'+name+' '+pose)
        assert.deepEqual(calls[0].slice(1,5),src,id+'/'+name+' '+pose)
      }
    }
  }
})

test('a continuous opaque path joins the face to the torso through frontal gestures and turns',async()=>{
  // Limit the flood to the middle of the silhouette. Hair or a tail at
  // either edge must not be able to bridge an empty gap below the chin.
  const w=144,c=createCanvas(w,w).getContext('2d'),q=new Int32Array(w*w)
  c.scale(w/320,w/320)
  const check=(tag)=>{
    const alpha=c.getImageData(0,0,w,w).data
    let tail=0
    function add(p){
      const x=p%w
      if(x<52||x>92||alpha[4*p+3]<160)return
      alpha[4*p+3]=0
      q[tail++]=p
    }
    for(let x=60;x<=84;x++)add(54*w+x)
    for(let j=0;j<tail;j++){
      const p=q[j]
      if(p>=102*w)return
      add(p+1);add(p-1);add(p+w)
      if(p>=55*w)add(p-w)
    }
    assert.fail(tag+' has a gap between face and torso')
  }
  for(const [index,id] of ids.entries()){
    const draw=await character(id)
    for(const key of ['bow','wave','think','stretch','dance','peek',['horn-touch','curtsy','pat-cheeks'][index]]){
      const at=animator(id,key),frames=Math.round(seconds(key,id)*rate(key,id))
      for(let j=0;j<frames;j++){
        const {pose,name,amount}=at(j/frames)
        c.clearRect(0,0,320,320)
        draw(c,pose,name,amount)
        check(id+'/'+key+' at '+j)
      }
    }
  }
})
