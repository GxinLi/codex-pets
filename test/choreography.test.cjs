'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {ids,keysFor,catalog}=require('../plugins/codex-pet/public/room.js')
const {sample,arm}=require('../plugins/codex-pet/public/rig/motion.js')
const tools=require('../plugins/codex-pet/public/rig/props.js')
const puppet=require('../plugins/codex-pet/public/rig/puppet.js')
const atlas=require('../plugins/codex-pet/public/rig/atlas.js')
const {eyes}=require('../plugins/codex-pet/public/rig/skin.js')
const chin={gpt:[160,169],claude:[152,164],deepseek:[164,181]}
const height=p=>p.dy*.72+p.breath*.58+p.crouch-p.jump
const span=xs=>Math.max(...xs)-Math.min(...xs)
const solos=id=>keysFor(id).filter(k=>catalog[k].owner)
const at=(id,key,n)=>sample(id,key,n*catalog[key].seconds,5*n)

test('each solo has its own motion even with all props, costumes and facial expressions removed',()=>{
  const paths=new Map(),held=[]
  const support=['yaw','pitch','twist','crouch','jump','leftLeg','rightLeg']
  for(const id of ids){
    const keys=solos(id)
    assert.equal(keys.filter(k=>!catalog[k].tool).length,id==='deepseek'?34:37)
    for(const key of keys){
      const {art,paint,tool,beats}=catalog[key]
      assert(!art&&!paint,key)
      assert(beats>=6,key)
      if(tool)held.push(tool)
      const path=[],travel=[0,0],shift=[],pitch=[]
      let previous,body=0
      for(let j=0;j<=64;j++){
        const p=at(id,key,j/64)
        const hands=[arm(id,p,-1),arm(id,p,1)]
        const base=support.map(k=>p[k])
        shift.push(p.dx);pitch.push(p.pitch)
        assert(p.leftLift>=0&&p.rightLift>=0&&p.jump>=0,key)
        assert(Math.abs(p.lean)<.22&&Math.abs(p.tilt)<.31&&Math.abs(p.dx)<19,key)
        // Compare limbs relative to their own shoulder. Translation, props
        // and facial animation cannot make duplicate gestures pass this test.
        path.push(...hands.flatMap(g=>[g.ex-g.sx,g.ey-g.sy,g.gx-g.sx,g.gy-g.sy]))
        if(previous){
          body+=Math.hypot(...base.map((v,i)=>v-previous.base[i]))
          hands.forEach(({gx,gy},i)=>{
            travel[i]+=Math.hypot(gx-previous.hands[i].gx,gy-previous.hands[i].gy)
          })
        }
        previous={hands,base}
      }
      assert(body>1&&travel[0]+travel[1]>90,key+' static pose')
      assert(span(shift)<23&&span(pitch)>.08,key+' needs local action, not lateral drift')
      for(const [other,previous] of paths){
        let d=0
        for(let j=0;j<path.length;j++)d+=(path[j]-previous[j])**2
        assert(Math.sqrt(d/path.length)>2,key+' repeats the arm motion of '+other)
      }
      paths.set(key,path)
    }
  }
  assert.equal(paths.size,153)
  assert.deepEqual(held.sort(),[...tools.names].sort())
})

test('the eyes, head, shoulders and hands can change direction independently of the hips',()=>{
  const {shared}=require('../plugins/codex-pet/public/rig/movement.js')
  assert.equal(Object.keys(shared).length,19)
  for(const key of Object.keys(shared)){
    assert(!catalog[key].owner,key)
    for(const id of ids)assert.equal(at(id,key,.5).solo,1,id+'/'+key)
  }
  const start=at('deepseek','scan',.095)
  assert(start.gaze<-1&&start.yaw<start.twist&&start.twist<0)
  const left=at('deepseek','scan',.23),right=at('deepseek','scan',.71)
  assert(left.yaw<-.55&&left.twist<-.25&&left.leftY<-23&&left.rightY>40)
  assert(right.yaw>.55&&right.twist>.25&&right.rightY<-23&&right.leftY>40)
  for(const key of ['nod-along','slow-breath','hush','chess']){
    for(let j=0;j<=60;j++)assert.equal(at(catalog[key].owner,key,j/60).dx,0,key)
  }
  const wink=at('gpt','come-look',.48)
  assert(wink.winkL>.9&&!wink.winkR)
  assert(at('claude','arch-brow',.43).brow>.95)
})

test('the free foot moves only during a step and both heels rise at take-off',()=>{
  const {paths}=require('../plugins/codex-pet/public/rig/movement.js')
  assert.deepEqual(Object.keys(paths).sort(),ids.flatMap(solos).sort())
  for(const [key,points] of Object.entries(paths)){
    for(let i=1;i<points.length;i++)assert(points[i][0]>points[i-1][0],key)
    let previous
    for(let i=0;i<=200;i++){
      const p=at(catalog[key].owner,key,i/200)
      for(const side of ['left','right']){
        if(previous&&!previous[side+'Lift']&&!p[side+'Lift'])
          assert.equal(p[side+'Leg'],previous[side+'Leg'],key+' sliding shoe')
        if(p.jump>1)assert(p[side+'Lift']>0,key)
      }
      previous=p
    }
  }
  assert(at('gpt','high-five',.5).jump>23)
  assert(at('claude','curtsy',.6).crouch>=40)
  assert(at('deepseek','eureka',.56).jump>25)
  assert(at('deepseek','sleepy',.42).crouch>30)
})

test('the silhouette shows the full gesture even at 144px desktop size',async()=>{
  const {character}=require('../scripts/export.cjs')
  const {animator}=require('../scripts/clips.cjs')
  const size=144,c=createCanvas(size,size).getContext('2d')
  c.scale(size/320,size/320)
  for(const [id,key] of [['gpt','high-five'],['claude','curtsy'],['claude','mirror'],['deepseek','eureka']]){
    const draw=await character(id),frame=animator(id,key)
    const top=[],bottom=[],centres=[]
    for(let i=0;i<40;i++){
      const {pose,name,amount}=frame(i/40)
      c.clearRect(0,0,320,320)
      draw(c,pose,name,amount)
      const rgba=c.getImageData(0,0,size,size).data
      let first=size,last=0,sum=0,count=0
      for(let j=0;j<size*size;j++)if(rgba[j*4+3]>=128){
        const y=Math.floor(j/size)
        first=Math.min(first,y);last=y;sum+=j%size;count++
      }
      top.push(first);bottom.push(last);centres.push(sum/count)
    }
    const standing=bottom[0]-top[0]
    if(key==='mirror'){
      const p=at(id,key,.5),[xl,yl,xr,yr]=eyes.idle[1]
      const eye=puppet.landmark(id,p,(xl+xr)/2,(yl+yr)/2)
      assert((152-eye.x)*size/320>.08*standing,'turn the head to the mirror')
      assert(span(centres)<.055*standing,'keep the body centred')
    }
    else assert(span(top)>.12*standing,key+' head travel')
    if(key==='high-five'||key==='eureka')assert(span(bottom)>.07*standing,key+' take-off')
    else assert(span(bottom)<.025*standing,key+' planted feet')
  }
})

test('rendered tools meet the gripping fingers and rigid handles maintain their span',()=>{
  const c=createCanvas(320,320).getContext('2d')
  c.translate(160,160)
  c.lineJoin=c.lineCap='round'
  const fixed={camera:72,harp:66,block:46,mug:48,cards:72,scales:66,specs:84,refill:52,repo:72,stars:68,pad:70,hourglass:44}
  const right=new Set(['goldStar','comb','bell','glass','watch','coin','windmill'])
  const left=new Set(['mirror'])
  const released=new Set(['plane','blocks','envelope','chess','puzzle','files','abacus','ukulele','bug'])
  for(const id of ids)for(const key of solos(id)){
    const {tool}=catalog[key]
    if(!tool)continue
    for(let i=3;i<=17;i++){
      const n=i/20,p=at(id,key,n)
      const grips=[arm(id,p,-1),arm(id,p,1)]
      const [a,b]=grips
      if(fixed[tool])assert(Math.abs(Math.hypot(a.gx-b.gx,a.gy-b.gy)-fixed[tool])<.1,key)
      c.clearRect(-160,-160,320,320)
      tools.draw(c,tool,grips,p,id)
      const touched=grips.map(({gx,gy})=>{
        const rgba=c.getImageData(Math.round(gx)+154,Math.round(gy)+154,13,13).data
        return rgba.some((v,j)=>j%4===3&&v>128)
      })
      if(tool==='coin'&&n>.34&&n<.67)continue
      if(tool==='plane'&&n>=.8){
        assert(!touched[1]&&p.rightOpen>.5,'paper plane must leave the opening hand')
        continue
      }
      const grip=right.has(tool)?touched[1]:left.has(tool)?touched[0]:
        released.has(tool)?touched.some(Boolean):touched.every(Boolean)
      assert(grip,key+' missed grip at '+n)
    }
  }
})

test('writing runs from the reader’s left to right and from the clip towards the chest',()=>{
  const c=createCanvas(320,320).getContext('2d')
  const pen=n=>{
    const p=at('claude','letter',n)
    const a=arm('claude',p,-1),b=arm('claude',p,1)
    return [b.gx-a.gx-10,b.gy-a.gy+11]
  }
  const [start,first]=pen(.22),[end,last]=pen(.72)
  assert(start>end+35&&first>last+11)
  const p=at('gpt','checklist',.74)
  const grips=[arm('gpt',p,-1),arm('gpt',p,1)]
  c.translate(160-grips[0].gx-31,160-grips[0].gy)
  const order=[]
  tools.draw(c,'checklist',grips,p,'gpt',(i,kind)=>order.push([i,kind]))
  assert.deepEqual(order,[[1,'palm'],[1,'pinch'],[0,'edge']])
  // Check marks belong on the writer's left, including the first row.
  const marks=x=>{
    const rgba=c.getImageData(x,151,13,20).data
    let count=0
    for(let i=0;i<rgba.length;i+=4)if(rgba[i+1]-rgba[i]>40)count++
    return count
  }
  assert(marks(173)>20)
  assert.equal(marks(135),0)
})

test('sorting lifts and releases three sheets while sealing a letter needs a single insert',()=>{
  const c=createCanvas(320,320).getContext('2d')
  for(const [key,count] of [['sort-files',3],['envelope',1]]){
    let holding=false,lifted=false,releases=0
    for(let j=15;j<=85;j++){
      const p=at('claude',key,j/100),a=arm('claude',p,-1),b=arm('claude',p,1)
      let grip=false
      tools.draw(c,catalog[key].tool,[a,b],p,'claude',(i,kind)=>{if(i&&kind==='edge')grip=true})
      if(grip&&b.gy<a.gy-25)lifted=true
      if(holding&&!grip){
        assert(lifted&&Math.abs(b.gx-a.gx-55)<1&&b.gy>a.gy-13,key+' release at folder lip')
        releases++
        lifted=false
      }
      holding=grip
    }
    assert.equal(releases,count,key)
  }
})

test('the chess hand sets the rook down, opens and lifts before reaching across the king',()=>{
  const c=createCanvas(320,320).getContext('2d')
  c.translate(160,160)
  for(const n of [.23,.36,.47,.57,.63,.67,.73]){
    const p=at('claude','chess',n)
    const a=arm('claude',p,-1),b=arm('claude',p,1)
    const operations=[]
    tools.draw(c,'chess',[a,b],p,'claude',(i,kind)=>{if(i)operations.push(kind)})
    const held=n>=.31&&n<=.58
    assert.deepEqual(operations,held?['palm','pinch']:['palm'])
    if(held)assert(Math.abs(b.gx-a.gx-23)<.1)
    if(n===.57)assert(Math.abs(b.gy-a.gy-3)<.1)
    if(n>.58&&b.gx-a.gx>26)assert(b.gy-a.gy<-15)
  }
})

test('hands stay outside the solid centres of upright props and pocket fronts',async()=>{
  const canvas=(w=320,h=320)=>createCanvas(w,h)
  const full=canvas().getContext('2d'),isolated=canvas().getContext('2d')
  const widths={camera:72,cards:72,repo:72,branch:62,bug:62,block:46,pad:70,files:62,envelope:62}
  for(const id of ids){
    const image=await loadImage(require.resolve('../plugins/codex-pet/public/rig/'+id+'.webp'))
    const draw=puppet.create(id,image,atlas[id],canvas)
    const art=tools.illustrations(id,image,atlas[id])
    const [x,y]=chin[id]
    for(const key of solos(id)){
      const {tool}=catalog[key],w=widths[tool]
      if(!w)continue
      for(const n of [.2,.36,.51,.66,.82]){
        const p=at(id,key,n),a=arm(id,p,-1),b=arm(id,p,1)
        full.clearRect(0,0,320,320)
        draw(full,p,catalog[key],null,key)
        isolated.clearRect(0,0,320,320)
        isolated.save()
        isolated.lineCap=isolated.lineJoin='round'
        isolated.translate(160,304);isolated.scale(.911,.911);isolated.translate(-160,-305)
        isolated.translate(x+p.dx,y+height(p));isolated.rotate(p.lean)
        tools.draw(isolated,tool,[a,b],p,id,undefined,art)
        if(['camera','cards','repo','block','pad'].includes(tool)){
          isolated.translate(a.gx,a.gy)
          isolated.rotate(Math.atan2(b.gy-a.gy,b.gx-a.gx))
          isolated.translate(-a.gx,-a.gy)
        }
        const {a:s,b:t,c:u,d:v,e:ox,f:oy}=isolated.getTransform()
        isolated.restore()
        const actual=full.getImageData(0,0,320,320).data
        const expected=isolated.getImageData(0,0,320,320).data
        let checked=0
        for(let i=8;i<w-8;i++)for(let j=-5;j<=10;j++){
          const px=Math.floor(ox+s*(a.gx+i)+u*(a.gy+j))
          const py=Math.floor(oy+t*(a.gx+i)+v*(a.gy+j))
          const off=4*(320*py+px)
          if(expected[off+3]!==255)continue
          for(let k=0;k<3;k++)assert(Math.abs(expected[off+k]-actual[off+k])<=2,key+' at '+n)
          checked++
        }
        assert(checked>300,key+' missing opaque surface')
      }
    }
  }
})

test('transition eye anchors match the actual face transform while looking around, listening and nodding',async()=>{
  const canvas=()=>createCanvas(320,320),c=canvas().getContext('2d')
  for(const [i,key] of ['wing-check','listen','tail-tap'].entries()){
    const id=ids[i],image=await loadImage(require.resolve('../plugins/codex-pet/public/rig/'+id+'.webp'))
    const draw=puppet.create(id,image,atlas[id],canvas)
    const [xl,yl,xr,yr]=eyes.idle[i]
    let count=0
    for(const n of [.04,.28,.5,.96]){
      const p=at(id,key,n)
      // Paint fiducials into the unturned portrait, then find their actual
      // projected pixels. A rigid canvas transform misses the far-eye shift.
      c.clearRect(0,0,320,320)
      draw(c,p,catalog[key],ctx=>{
        ctx.fillStyle='#00ff00'
        for(const [x,y] of [[xl,yl],[xr,yr]])ctx.fillRect(x-3,y-3,6,6)
      },key)
      const data=c.getImageData(0,0,320,320).data
      for(const [x,y] of [[xl,yl],[xr,yr]]){
        const target=puppet.landmark(id,p,x,y)
        let sumX=0,sumY=0,size=0
        for(let i=0;i<data.length;i+=4){
          if(data[i+1]<228||data[i]>32||data[i+2]>32)continue
          const u=(i/4)%320+.5,v=Math.floor(i/1280)+.5
          if(Math.abs(u-target.x)>10)continue
          sumX+=u;sumY+=v;size++
        }
        assert(size>5&&Math.hypot(sumX/size-target.x,sumY/size-target.y)<1.6,key+' eye at '+n)
        count++
      }
    }
    assert.equal(count,8)
  }
})

test('the jaw meets the collar and sleeves cover both bends through solo poses',async()=>{
  const canvas=()=>createCanvas(320,320),c=canvas().getContext('2d')
  for(const id of ids){
    const image=await loadImage(require.resolve('../plugins/codex-pet/public/rig/'+id+'.webp'))
    const draw=puppet.create(id,image,atlas[id],canvas)
    const [x,y]=chin[id]
    for(const key of solos(id))for(const n of [.22,.48,.73]){
      const p=at(id,key,n)
      c.clearRect(0,0,320,320)
      draw(c,p,catalog[key],null,key)
      const pixels=c.getImageData(0,0,320,320).data
      const cx=160+.911*(x-160+p.dx),cy=304+.911*(y-305+height(p))
      const head=puppet.landmark(id,p,x,y)
      assert(Math.hypot(head.x-cx,head.y-cy)<3,key+' collar drift')
      const covered=(u,v)=>{
        const px=Math.round(cx+.911*(Math.cos(p.lean)*u-Math.sin(p.lean)*v))
        const py=Math.round(cy+.911*(Math.sin(p.lean)*u+Math.cos(p.lean)*v))
        assert(pixels[4*(320*py+px)+3]>220,key+' gap at '+[px,py]+' phase '+n)
      }
      for(let j=-4;j<13;j++)covered(0,j)
      for(const side of [-1,1]){
        const {sx,sy,ex,ey,gx,gy}=arm(id,p,side)
        for(let j=0;j<=10;j++){
          const k=j/10
          covered(sx+(ex-sx)*k,sy+(ey-sy)*k)
          covered(ex+(gx-ex)*k,ey+(gy-ey)*k)
        }
      }
    }
  }
})
