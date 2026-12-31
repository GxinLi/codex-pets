'use strict'
// The white dragon and orange-haired pet use the same cutouts when
// baking WebMs and rendering offline. Only the base atlas is needed.
const PetArticulated=(()=>{
  const atlas=typeof module==='undefined'?PetAtlas:require('./atlas.js')
  const puppet=typeof module==='undefined'?PetPuppet:require('./puppet.js')
  const skin=typeof module==='undefined'?PetSkin:require('./skin.js')
  const {bind,fixture,straw}=typeof module==='undefined'?PetContacts:require('./contacts.js')
  const {eyelids}=typeof module==='undefined'?PetPortrait:require('./portrait.js')
  const turns=typeof module==='undefined'?PetTurns:require('./turns.js')
  const {catalog,arm,bell,loop,sample,ease,mix:mixPose}=typeof module==='undefined'?PetMotion:require('./motion.js')
  const {decorate}=typeof module==='undefined'?PetRender:require('./render.js')
  const {min,max,sin,cos,PI,abs}=Math
  const canvas=(w=320,h=320)=>{
    if(typeof module!=='undefined')return require('@napi-rs/canvas').createCanvas(w,h)
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    return el
  }
  const scenes=new Set(['work','sleep','read','bake','kitten','tea','ramen','garden','special','puddle','balloon','swing','paint'])
  const expressive=new Set(['idle','ask','done','wave','think','butterfly','kite','lantern','paper-crane','camellia'])
  const launches={lantern:.46,'paper-crane':.43}

  function standing(id,p,name){
    const n=p.phase,t=2*PI*n
    // A head turn is either a separate bearing or a glance and a tilt.
    // Fold the knees by lowering the body a little over the stationary feet.
    const pose={...p,rigid:true,yaw:0,pitch:0,twist:0,skirt:0,
      crouch:5*Math.tanh(p.crouch/5),turn:.4*p.turn}
    if(expressive.has(name)){
      pose.tilt+=.12*p.yaw
      pose.nod+=4*p.pitch
    }
    if(name==='idle'){
      const offset=id==='gpt'?n:n-.063
      pose.lid=bell(offset,.16,.174,.18,.195)+bell(offset,.76,.775,.78,.797)
      pose.breath+=.5*sin(3*t)+.22*sin(5*t)
      pose.fin+=.15*sin(3*t-.42)*bell(n,0,.13,.87,1)
      const notice=bell(n,.24,.35,.42,.54),listen=bell(n,.55,.65,.73,.86)
      pose.tilt+=(id==='gpt'?1:-1)*(.078*notice-.061*listen)
      pose.gaze+=(id==='gpt'?1:-1)*(2.6*notice-2.3*listen)
      pose.nod-=3.1*notice
    }
    return pose
  }
  // The contact point goes through the very same rotations as the sleeve.
  function hand(id,p,side){
    const {gx,gy}=arm(id,p,side)
    const lift=p.dy*.72+p.breath*.58+p.crouch-p.jump
    const x=id==='gpt'?160:152,y=id==='gpt'?169:164
    return [160+.911*(x-160+p.dx+gx*cos(p.lean)-gy*sin(p.lean)),
      304+.911*(y-305+lift+gy*cos(p.lean)+gx*sin(p.lean))]
  }
  function supportedProp(id,p,name){
    const left=hand(id,p,-1)
    if(name==='paper-crane')return left
    const right=hand(id,p,1)
    return [(left[0]+right[0])*.5,(left[1]+right[1])*.5]
  }
  function blink(c,r,p,lids){
    if(r.closed||r.key==='paint'||p.lid<.001)return
    c.save()
    c.globalAlpha*=p.lid
    const angle=Math.atan2(r.yr-r.yl,r.xr-r.xl)
    for(const [i,stamp] of lids.entries()){
      c.save()
      c.translate(i?r.xr:r.xl,i?r.yr:r.yl)
      c.rotate(angle)
      c.drawImage(stamp,-22,-21)
      c.restore()
    }
    c.restore()
  }
  function details(c,r,p,loc){
    const n=p.phase
    c.save()
    if(r.key==='paint'){
      // The brush is occluded by the easel in the source drawing. Complete
      // its shaft in the hand's coordinates so it follows every stroke.
      const [x,y]=fixture.brush[r.role]
      const start=loc(x+4,y-1,'arm'),tip=loc(x+27,y-9,'arm')
      c.strokeStyle='#674334';c.lineWidth=3.1
      c.beginPath();c.moveTo(...start);c.lineTo(...tip);c.stroke()
      c.strokeStyle='#edb782';c.lineWidth=1.5;c.stroke()
    }else if(r.key==='tea'){
      const {tip,lid,width}=straw(r,loc,p)
      c.strokeStyle='#665455';c.lineCap='round';c.lineWidth=width*.88
      c.beginPath();c.moveTo(...tip);c.lineTo(...lid);c.stroke()
    }else if(r.key==='puddle'){
      const [x,y]=loc(...fixture.boots[r.role].slice(0,2),'boot')
      for(let i=0;i<6;i++){
        const v=loop(2*n-.32-i*.039)
        if(v>.33)continue
        const t=v/.33
        c.globalAlpha=.9*sin(t*PI);c.fillStyle='#b3ecff'
        c.beginPath()
        c.ellipse(x+(i%2?1:-1)*(12+(20+3*i)*t),y+19-(16+5*i)*4*t*(1-t),
          2.4,4,(i%2?1:-1)*.55,0,2*PI)
        c.fill()
      }
    }
    c.restore()
  }
  // Author the walk from one profile per side. Work in right-facing
  // coordinates, retaining the flower and other details of the left view.
  function stride(id,image,spec,sign){
    const dragon=id==='gpt',side=sign>0?'R':'L'
    function layer(fn){
      const cv=canvas()
      fn(cv.getContext('2d'))
      return cv
    }
    function tile(k){
      return layer(c=>{
        if(sign<0){c.translate(320,0);c.scale(-1,1)}
        c.drawImage(image,...spec[k].slice(0,4),0,0,320,320)
      })
    }
    const base=tile('step'+side+'1'),back=tile('step'+side+'0')
    const plant=layer(c=>c.drawImage(image,...spec.passR0.slice(0,4),0,0,320,320))
    function mask(c,pts){
      c.beginPath()
      for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
      c.closePath();c.clip()
    }
    const sleeve=dragon?[162,194,181,189,194,238,184,243,180,252,162,254,158,242,149,238]:
      [154,180,169,181,179,211,175,216,171,220,173,232,165,240,154,240,151,234,152,222,143,211]
    const arm=layer(c=>{mask(c,sleeve);c.drawImage(base,0,0)})
    const body=layer(c=>{
      // End at the underside of the lace. The original stride with the arm
      // swung back supplies the small area of fabric behind the sleeve.
      c.save()
      mask(c,dragon?[0,0,320,0,320,310,212,300,199,280,177,287,163,290,145,295,0,312]:
        [0,0,320,0,320,320,185,291,163,282,132,280,111,286,0,304])
      c.drawImage(base,0,0)
      c.restore()
      mask(c,sleeve);c.drawImage(back,dragon?-5:-11,4)
    })
    const boot=layer(c=>{
      mask(c,dragon?[177,264,199,264,201,280,219,292,217,306,172,306]:
        [160,269,184,269,186,285,203,295,200,309,159,308])
      c.drawImage(plant,0,0)
    })
    return function walk(c,p){
      const n=p.phase,t=n*2*PI
      const lean=.009*sin(t-.5)
      const hip=dragon?155:147,ankle=dragon?188:173
      c.save();c.translate(160,304);c.scale(sign*.911,.911);c.translate(-160,-305)
      for(const offset of [0,.5]){
        const u=(n+offset)%1,swing=u>.5,step=(u-.5)*2
        // 88 source pixels per cycle, matching walkSpeed in actions.js.
        const x=hip+(swing?44*ease(step)-22:22-88*u)
        const lift=swing?13*sin(PI*step)**2:0
        c.save();c.translate(x,305-lift)
        if(swing)c.rotate(.26*sin(step*2*PI))
        c.drawImage(boot,-ankle,-305)
        c.restore()
      }
      c.translate(160+1.8*sin(t),282-4.8*sin(t)**2)
      c.rotate(lean);c.translate(-160,-282)
      c.drawImage(body,0,0)
      const x=dragon?173:161,y=dragon?189:181
      c.translate(x,y);c.rotate(.53*cos(t-.15));c.drawImage(arm,-x,-y)
      c.restore()
    }
  }
  // Animate the far arm behind the profile. The old reach drawing has
  // the character in mid-stride, even for gestures with both feet planted.
  function reach(c,id,image,spec,key,k){
    const left=key==='left90',dragon=id==='gpt'
    const [x,y,outline]=dragon
      ?left?[140,192,[133,191,152,192,181,226,167,228,166,240,148,240,145,231,131,235]]:
        [181,184,[171,181,191,183,201,229,188,231,182,246,168,246,167,232,144,224]]
      :left?[139,188,[131,187,147,187,161,209,155,222,159,240,139,243,136,224,125,216]]:
        [184,185,[175,183,192,184,204,210,198,222,201,238,181,242,179,222,168,214]]
    const side=left?-1:1
    c.save()
    c.translate(x-160+side*5,y-305)
    c.rotate(-side*k*(dragon?1.53:1.32))
    c.translate(-x,-y)
    c.beginPath()
    for(let i=0;i<outline.length;i+=2)c.lineTo(outline[i],outline[i+1])
    c.closePath();c.clip()
    c.drawImage(image,...spec[key].slice(0,4),0,0,320,320)
    c.restore()
  }
  function make(id,image,tween){
    const spec=atlas[id],drawBody=puppet.create(id,image,spec,canvas)
    const lids=eyelids(id,image,spec,canvas).shut
    const rigs=new Map()
    const steps=new Map()
    const mix=canvas(),brush=mix.getContext('2d')
    const walker=canvas(),feet=walker.getContext('2d')
    const rest=standing(id,sample(id,'idle',0,0),'idle')
    const releases=Object.fromEntries(Object.entries(launches).filter(([key])=>catalog[key].owner===id)
      .map(([key,n])=>[key,supportedProp(id,standing(id,sample(id,key,n*catalog[key].seconds,5*n),key),key)]))
    const cel=(c,key,x,y)=>c.drawImage(image,...spec[key].slice(0,4),x,y,320,320)
    function turn(c,p,name,amount){
      const view=turns.frame(id,name,p,amount)
      const {x=0,y=-1-.57*p.breath,roll=0}=view||{}
      let {a='idle',b=a,k=0}=view||{}
      const yaw=view?.angle||0
      if(id==='gpt'&&yaw>73.125&&yaw<101.25&&
        ['dance','petals','cloud-spin','wing-check'].includes(name)){
        // The far wing folds away over this arc. The individual profile
        // studies show both open and folded silhouettes at the same bearing.
        a='lead3';b='pivot4';k=(yaw-73.125)/28.125
      }
      const walk=name==='walk',direction=Math.sign(p.stride)
      // Rehearse the opening and closing gesture while facing forward.
      // Bring the hands to rest before picking up the first turn drawing.
      const path=turns.paths[name]
      const lead=path?max(path[0][0]/100-p.phase,p.phase-path.at(-1)[0]/100):0
      const front=ease(lead/.025)
      const gesture=front?mixPose(rest,p,ease((lead-.014)/.06)):null
      if(gesture)gesture.phase=p.phase
      if(front===1)return drawBody(c,gesture,catalog[name],null,name)
      if(walk&&!steps.has(direction)&&direction)steps.set(direction,stride(id,image,spec,direction))
      const stepping=walk?ease((abs(p.stride)-.78)/.22):0
      if(stepping===1)return steps.get(direction)(c,p)
      const reaching=b.startsWith('reach')
      const weight=walk?1:ease(abs(view?.angle||0)/19)
      const restY=-1-.57*p.breath
      brush.clearRect(0,0,320,320)
      brush.save()
      brush.globalCompositeOperation='lighter'
      brush.save()
      brush.translate(160+x*weight,304+restY+(y-restY)*weight)
      brush.rotate(roll*weight);brush.scale(.911,.911)
      const opacity=1-stepping-front
      if(reaching){
        brush.globalAlpha=opacity
        brush.globalCompositeOperation='source-over'
        reach(brush,id,image,spec,a,k)
        cel(brush,a,-160,-305)
      }else if(tween&&a!==b&&k>.001&&k<.999){
        brush.globalAlpha=opacity
        brush.drawImage(tween(cel,a,b,k,false,true),-160,-305)
      }else{
        for(const [key,mix] of [[a,1-k],[b,k]]){
          if(!mix)continue
          brush.globalAlpha=opacity*mix
          cel(brush,key,-160,-305)
        }
      }
      brush.restore()
      if(stepping||front){
        feet.clearRect(0,0,320,320)
        if(front)drawBody(feet,gesture,catalog[name],null,name)
        else steps.get(direction)(feet,p)
        brush.globalAlpha=stepping+front
        brush.drawImage(walker,0,0)
      }
      brush.restore()
      c.drawImage(mix,0,0)
    }
    function scene(name){
      if(!rigs.has(name)){
        const brush=canvas().getContext('2d')
        brush.drawImage(image,...spec[name].slice(0,4),0,0,320,320)
        const pixels=brush.getImageData(0,0,320,320).data
        const rig=bind(skin.rig(id,name,spec[name],pixels))
        skin.prepare(rig,canvas)
        rigs.set(name,rig)
      }
      return rigs.get(name)
    }
    function draw(c,source,name,amount=1,clip=name){
      // Enter and leave sleep at exactly the first frame of the breathing
      // cycle. A different pillow position here reads as a sudden jolt.
      if(clip==='sleep-start'||clip==='sleep-end'){
        const n=1-source.phase/.3
        const t=5+n*(clip==='sleep-start'?-1.4:1.2)
        source=sample(id,'sleep',t,t)
        amount=ease((1-n)/.45)
      }
      const p=standing(id,source,name)
      const frame={}
      let loc=(x,y)=>[160+.911*(x-160+p.dx),304+.911*(y-305+p.breath-p.jump)]
      let figure
      if(scenes.has(name)){
        const rig=scene(name),f=skin.frame(rig,p,name)
        loc=f.loc
        figure=()=>{
          skin.draw(c,rig,f,ctx=>blink(ctx,rig,p,lids))
          details(c,rig,p,loc)
        }
      }else if(turns.paths[name]||name==='walk'){
        figure=()=>turn(c,p,name,amount)
      }else{
        if(name==='kite'||name==='pendulum')frame.hand=hand(id,p,1)
        if(name==='camellia')frame.hand=hand(id,p,-1)
        if(releases[name]){
          frame.hand=supportedProp(id,p,name)
          frame.release=releases[name]
        }
        figure=()=>drawBody(c,p,catalog[name],null,name)
      }
      decorate(c,id,p,name,amount,frame,loc,figure)
    }
    draw.bearing=(c,angle)=>{
      const {key}=turns.exposure('',0,angle,id)
      c.save();c.translate(160,304);c.scale(.911,.911)
      c.drawImage(image,...spec[key].slice(0,4),-160,-305,320,320)
      c.restore()
    }
    return draw
  }
  return {make,standing,scenes,hand,stride}
})()
if(typeof module!=='undefined')module.exports=PetArticulated
