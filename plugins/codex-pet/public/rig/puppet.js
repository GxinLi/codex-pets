'use strict'
// The resting portrait supplies the face, hair, full dress and feet.
// Each cut follows a seam in the 320px atlas. All pivots are in atlas pixels.
const PetPuppet=(()=>{
  const {arm,ease}=typeof module==='undefined'?PetMotion:require('./motion.js')
  const portrait=typeof module==='undefined'?PetPortrait:require('./portrait.js')
  const traces=typeof module==='undefined'?PetTraces:require('./traces.js')
  const costume=typeof module==='undefined'?PetCostume:require('./costume.js')
  const tools=typeof module==='undefined'?PetProps:require('./props.js')
  const {sin,cos,atan2,min,PI}=Math
  const specs={
    gpt:{
      chin:[160,169],mouth:[160,157],eyes:[135,184,140],
      seams:[[150,173,141,173,135,177,126,193,126,198,132,197,137,199,144,196,151,190],
        [170,173,179,173,185,177,194,191,195,197,188,196,183,199,176,196,169,190]],
      patches:[[89,236,127,198,145,196,136,241,121,258,99,258,88,250],[176,197,194,191,231,232,231,249,223,257,202,256,185,244]],
      hair:'#b7aec7',shade:'#9386a7',
      dress:[159,169,1,1.10],hem:[143,286,176],
      skirt:[130,264,141,275,155,281,166,286,178,286,192,280],
      shoes:[[132,262,158,263,158,276,159,296,154,305,139,305,132,296,131,281],
        [163,264,184,261,186,278,186,295,181,305,165,305,161,298]],
      wing:[27,233,34,201,55,184,90,175,110,192,106,220,92,227,75,224,61,210,50,214,43,222]
    },
    claude:{
      chin:[152,164],mouth:[152,152],eyes:[126,178,132],
      seams:[[146,169,134,169,128,172,120,185,120,190,125,189,130,192,135,191,140,186,143,177],
        [158,169,171,169,177,172,187,185,187,190,179,189,175,192,170,191,165,186,162,177]],
      patches:[[126,184,137,187,130,227,108,244,88,244,90,232,102,223,101,208],[169,183,181,182,207,210,207,222,220,235,216,244,193,244,176,227]],
      hair:'#bd713e',shade:'#914323',
      dress:[151,158,1,1.10],hem:[138,293,170],
      skirt:[122,293,145,294,162,295,185,292],
      shoes:[[120,270,147,273,147,291,148,301,142,305,123,305,119,300],
        [154,274,180,273,178,290,174,304,154,305,153,298]],
    },
    deepseek:{
      chin:[164,181],mouth:[164,170],eyes:[137,190,152],
      seams:[[150,185,140,182,133,184,127,196,125,201,135,204,143,210,150,205],
        [178,185,188,181,196,183,202,192,203,201,192,204,187,209,178,205]],
      patches:[[101,225,132,191,145,199,134,230,109,253,97,244],[186,202,194,193,233,224,232,245,218,254]],
      hair:'#505d7e',shade:'#2e344f',
      dress:[166,170,1,1.09],hem:[148,286,181],
      skirt:[133,283,147,286,164,287,179,286,196,283],
      shoes:[[136,265,163,268,163,298,158,305,142,305,136,298],
        [167,268,195,265,193,294,188,305,169,305,166,299]],
      tail:[22,274,61,274,61,264,59,249,77,251,88,258,96,278,109,279,129,285,135,286,134,298,112,304,27,306]
    }
  }
  function path(c,points){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath()
  }
  function oval(c,x,y,w,h,color){
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=color;c.fill()
  }
  function pivot(c,x,y,a,draw){
    c.save();c.translate(x,y);c.rotate(a);c.translate(-x,-y);draw();c.restore()
  }
  const liftOf=p=>p.dy*.72+p.breath*.58+p.crouch-p.jump
  function placement(id,p){
    const [x,y]=specs[id].chin
    const angle=p.lean+.78*p.tilt
    // Deep bows travel through the knees. Keep the chin seated in the collar.
    const dx=p.dx+p.turn*5,dy=liftOf(p)+2.65*Math.tanh(p.nod*.14)
    return {x,y,dx,dy,angle}
  }
  function landmark(id,p,x,y){
    const {x:u,y:v,dx,dy,angle}=placement(id,p)
    if(y!==v)[x,y]=portrait.feature(id,specs[id],p,x,y)
    return {x:160+.911*(u-160+dx+(x-u)*cos(angle)-(y-v)*sin(angle)),
      y:304+.911*(v-305+dy+(x-u)*sin(angle)+(y-v)*cos(angle)),angle,scale:.911}
  }
  function create(id,image,atlas,canvas){
    const spec=specs[id],{chin:[x,y],hair,shade}=spec
    function layer(fn){
      const surface=canvas()
      fn(surface.getContext('2d'))
      return surface
    }
    const paint=(c,key='idle')=>c.drawImage(image,...atlas[key].slice(0,4),0,0,320,320)
    const cut=(points,key)=>layer(c=>{path(c,points);c.clip();paint(c,key)})
    // Keep the painted jaw, neck and collar together. Feather through
    // the overlapping locks of hair, well below the edge of the face.
    const head=layer(c=>{
      paint(c)
      const mask=c.createLinearGradient(0,y+3,0,y+18)
      mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000')
      c.globalCompositeOperation='destination-in'
      c.fillStyle=mask;c.fillRect(0,0,320,320)
    })
    const [lx,hem,rx]=spec.hem
    const feet=spec.shoes.map(poly=>cut(poly,'dance'))
    const tail=spec.tail&&cut(spec.tail),wings=spec.wing&&[cut(spec.wing),cut(spec.wing.map((v,i)=>i%2?v:320-v))]
    const body=layer(c=>{
      paint(c)
      c.globalCompositeOperation='destination-out'
      if(spec.tail){path(c,spec.tail);c.fill();c.lineWidth=2;c.stroke()}
      // Overlap the wing root with the hair even when the tip rises.
      if(wings)for(const side of [-1,1]){
        c.save();c.translate(160,0);c.scale(side,1);c.translate(-160,0)
        c.beginPath();c.rect(0,0,86,320);c.clip()
        path(c,spec.wing);c.fill();c.restore()
      }
      path(c,[...spec.skirt,spec.skirt.at(-2),320,spec.skirt[0],320]);c.fill()
      c.fillRect(0,0,320,y-14)
      if(id==='claude'){
        // The loose curl behind the left cheek joins the lower locks
        // diagonally. Keep its cut under the cheek even at full yaw.
        c.beginPath();c.moveTo(0,149);c.lineTo(95,149)
        c.bezierCurveTo(83,153,67,165,53,175)
        c.lineTo(0,175);c.closePath();c.fill()
      }
      // Hide the ear fins on the underlayer, including at maximum tilt.
      if(tail){
        c.fillRect(0,115,66,56);c.fillRect(259,115,61,56)
      }
      c.globalCompositeOperation='source-over'
      // Complete hair and cloth that were hidden by the lowered arms.
      for(const poly of spec.patches){
        c.save();path(c,poly);c.clip()
        c.fillStyle=hair;c.fillRect(0,0,320,320)
        const [u,v,s,t]=spec.dress
        c.translate(x,y);c.scale(s,t);c.translate(-u,-v);paint(c,'dance')
        c.restore()
      }
    })
    // Behind the dragon's shoes the original painting has a train of
    // cloth. Complete it under both legs, leaving the curved hem in front.
    const train=id==='gpt'&&layer(c=>{
      c.save();c.beginPath()
      c.moveTo(78,273);c.bezierCurveTo(97,305,212,307,235,277)
      c.lineTo(212,250);c.lineTo(115,252);c.closePath()
      c.fillStyle=shade;c.fill()
      c.restore()
    })
    // Use the shoulder, lace and folds from the dress itself. The short
    // shoulder panel follows the collarbone, never the forearm's rotation.
    const dragon=id==='gpt',fish=id==='deepseek'
    const face=portrait.create(id,spec,head,body,image,atlas,canvas)
    const clothing=costume.create(id,image,atlas,canvas)
    const art=tools.illustrations(id,image,atlas)
    const trace=traces.create(id)
    const [light,base,dark,line]=clothing.tone
    const shoulders=spec.seams.map(poly=>layer(c=>{
      c.save();path(c,poly);c.clip();paint(c);c.restore()
      c.globalCompositeOperation='destination-out'
      path(c,poly);c.lineWidth=3.8;c.strokeStyle='#0006';c.stroke()
      c.lineWidth=1.8;c.strokeStyle='#0009';c.stroke()
      const h=fish?24:dragon?29:27
      const mask=c.createLinearGradient(0,y+h-5,0,y+h+2)
      mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000')
      c.globalCompositeOperation='destination-in'
      c.fillStyle=mask;c.fillRect(0,0,320,320)
    }))
    function curve(c,x,y,cx,cy,u,v,tint,width=1){
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,u,v)
      c.strokeStyle=tint;c.lineWidth=width;c.stroke()
    }
    function fabric(c,outline,u,v){
      if(outline){
        c.strokeStyle=line;c.lineWidth=1.85;c.stroke()
        return
      }
      const wash=c.createRadialGradient(u,v,0,u,v,34)
      wash.addColorStop(0,light);wash.addColorStop(.45,base);wash.addColorStop(.8,dark)
      wash.addColorStop(1,base)
      c.fillStyle=wash;c.fill()
    }
    // The armhole has a fixed inner seam at the bodice. The outside
    // continues out of it on a tangent to the moving elbow.
    function shoulder(c,g,side,outline){
      const {sx,sy,ex,ey}=g
      const lift=(fish?17:21)-sy
      const swivel=sx*side-23
      const outer=(dragon?33:fish?34:31)+swivel,inner=(dragon?19:fish?20:18)+swivel
      const top=(dragon?21:fish?11:19)-lift*.45
      const end=ex*side,dx=(end-side*sx),dy=ey-sy
      const swing=atan2(dx,Math.max(4,dy))
      const normal=10.7*cos(swing),up=10.7*sin(swing)
      const splay=ease((dx-7)/17)
      c.save();c.scale(side,1)
      c.beginPath()
      c.moveTo(outer-5,top-4)
      c.bezierCurveTo(outer+2,top-2-4*splay,end+normal-dx*.34,ey-up-dy*.34,end+normal,ey-up)
      c.bezierCurveTo(end+normal+1.3*up,ey-up+1.3*normal,end-normal+1.3*up,ey+up+1.3*normal,end-normal,ey+up)
      c.quadraticCurveTo(inner+.13*dx,top+11,inner,top+1)
      fabric(c,outline,end-5*side,ey-8)
      if(!outline){
        curve(c,outer-5,top+2,outer-3,top+7,end+normal*.64,ey-up*.6,light+'8a',1.6)
        curve(c,inner,top+2,inner+5,top+5,outer,top+2,dark+'60',2.1)
        curve(c,inner+3,top+2,inner+2,top+7,end-normal*.76,ey+up*.6,line+'40',1.15)
        // The painted seam overlaps both the bodice and the top of the
        // sleeve. Let its outer edge ride slightly higher on a long reach.
        c.save()
        c.translate(11+swivel*.89,8)
        c.rotate(-.06*splay-.013*lift)
        c.translate(-11,-8)
        c.scale(side,1)
        c.drawImage(shoulders[side<0?0:1],-x,-y)
        c.restore()
      }
      c.restore()
    }
    function sleeve(c,g,side){
      const {ex,ey,wx,wy,gx,gy}=g
      const b=atan2(gy-ey,gx-ex),d=Math.hypot(wx-ex,wy-ey)
      const stretch=ease(d/18),edge=clothing.radius
      const drop=dragon?cos(b)*3*stretch:0
      // The two contours share their outline at the elbow. The darker
      // inner fold disappears gradually as the arm straightens.
      for(const outline of [true,false]){
        shoulder(c,g,side,outline)
        c.save();c.translate(ex,ey);c.rotate(b)
        const w=10.6+(edge-11.8)*stretch
        const bulge=(dragon?0:fish?1.2:4.5)*stretch
        c.beginPath();c.moveTo(0,-10.8)
        c.bezierCurveTo(d*.4,-11-bulge,d*.8,drop-w-bulge,d-2,drop-w)
        c.quadraticCurveTo(d+4,drop,d-2,drop+w)
        c.bezierCurveTo(.8*d,drop+w+bulge,.4*d,11+bulge,0,10.8)
        c.bezierCurveTo(-14.5,10.8,-14.5,-10.8,0,-10.8)
        fabric(c,outline,-5*cos(b)-8*sin(b),5*sin(b)-8*cos(b))
        if(!outline){
          c.globalAlpha*=ease(d/12)
          clothing.forearm(c,d,side,drop,edge*(.73+.27*stretch))
        }
        c.restore()
      }
    }
    function fingers(c,g,side,kind,angle){
      if(kind==='palm'){
        sleeve(c,g,side)
        clothing.hand(c,g,side,true)
      }else clothing.fingers(c,g,side,kind,angle)
    }
    // Compose the object only once when it enters or leaves. Otherwise
    // the internal strokes would show through the fingers during a fade.
    let pickup
    function prop(c,name,cuffs,p){
      const opacity=ease((p.phase-.055)/.12)*ease((.945-p.phase)/.12)
      if(!opacity)return
      let ctx=c
      if(opacity<1){
        pickup??=canvas().getContext('2d')
        ctx=pickup;ctx.save();ctx.clearRect(0,0,320,320)
        ctx.translate(160,160);ctx.lineCap=ctx.lineJoin='round'
      }
      tools.draw(ctx,name,cuffs,p,id,(i,kind,angle)=>fingers(ctx,cuffs[i],i?1:-1,kind,angle),art)
      if(ctx!==c){
        ctx.restore()
        c.save();c.globalAlpha*=opacity;c.drawImage(ctx.canvas,-160,-160);c.restore()
      }
    }
    return function draw(c,p,action,paintFace,name){
      const {dx,dy,angle}=placement(id,p)
      const cuffs=[arm(id,p,-1),arm(id,p,1)]
      c.save();c.lineCap=c.lineJoin='round'
      c.translate(160,304);c.scale(.911,.911);c.translate(-160,-305)
      const turned=face.turn(p)
      const lift=liftOf(p)
      const hip=p.dx-(hem-y)*sin(p.lean)
      const raised=Math.max(p.leftLift,p.rightLift)
      const waist=y+33,height=320-waist
      const gather=Math.max(0,p.crouch-3)+min(16,.63*raised+min(4,p.jump*.25))
      const sweep=p.rigid?1:1-gather/(hem-waist)
      if(train){
        c.save();c.translate(p.dx,lift)
        c.translate(x,y);c.rotate(p.lean);c.translate(-x,-y)
        c.translate(0,waist);c.transform(1,0,-p.skirt,sweep,0,0)
        c.drawImage(train,0,-waist);c.restore()
      }
      function fluke(front){
        c.save();c.translate(hip,-p.jump)
        const swing=Math.max(-.09,p.tail*.58)
        if(!front){
          // The fluke ends under the left shoe in the resting drawing.
          // When that shoe lifts, continue the peduncle behind BOTH legs
          // into the moving skirt. The two ends share the actual pivots.
          const rootY=waist+56*sweep,rootX=x-56*p.skirt
          const u=p.dx-hip+x+(rootX-x)*cos(p.lean)-(rootY-y)*sin(p.lean)
          const v=lift+p.jump+y+(rootY-y)*cos(p.lean)+(rootX-x)*sin(p.lean)
          const a=120-15*cos(swing)-6*sin(swing),b=286-15*sin(swing)+6*cos(swing)
          const tint=c.createLinearGradient(a,b-12,a+9,b+6)
          tint.addColorStop(0,'#393f5b');tint.addColorStop(.68,'#454d69');tint.addColorStop(1,'#838096')
          for(const [w,color] of [[17,shade],[14,tint]]){
            c.beginPath();c.moveTo(a,b)
            c.bezierCurveTo(a+22,b-4+15*sin(swing),u-12,v+23,u,v)
            c.strokeStyle=color;c.lineWidth=w;c.stroke()
          }
        }else{
          // The fluke sweeps in front of the locks during the slap. The
          // root stays behind the dress and both legs.
          c.beginPath();c.rect(0,0,106,320);c.clip()
        }
        pivot(c,120,286,swing,()=>c.drawImage(tail,0,0))
        c.restore()
      }
      if(tail)fluke(false)
      for(const [i,label] of ['left','right'].entries()){
        const stride=p[label+'Leg'],foot=(i?rx:lx)+.85*stride
        const height=p.jump+.64*p[label+'Lift']
        const poly=spec.shoes[i],center=(poly[0]+poly[2])/2
        c.save();c.translate(foot,305-height)
        c.rotate(atan2(hip-stride,40)-.2*p[label+'Toe'])
        c.drawImage(feet[i],-center,-305);c.restore()
      }

      c.save();c.translate(p.dx,lift)
      c.translate(x,y);c.rotate(p.lean);c.translate(-x,-y)
      if(wings)for(const [i,wing] of wings.entries()){
        oval(c,i?232:88,207,22,27,hair)
        pivot(c,i?224:96,199,(i?1:-1)*p.fin*.39,()=>c.drawImage(wing,0,0))
      }
      // The upper body remains rigid. Gather the skirt below the waist
      // as the knees bend, letting the shoes disappear behind the hem.

      if(p.rigid)c.drawImage(turned,0,0)
      else{
        c.drawImage(turned,0,0,320,waist,0,0,320,waist)
        c.translate(0,waist);c.transform(1,0,-p.skirt,1,0,0);c.translate(0,-waist)
        c.drawImage(turned,0,waist-1,320,height+1,0,waist-1,320,1+height*sweep)
      }
      c.restore()
      if(name==='tail-tap')fluke(true)
      c.save();c.translate(dx,dy)
      pivot(c,x,y,angle,()=>{
        // The eye anchors used by the transition see this same projection.
        const detail=name==='cheek-grain'?ctx=>{
          ctx.save();ctx.globalAlpha*=ease((p.phase-.12)/.12)*ease((.52-p.phase)/.04)
          oval(ctx,x-34,y-6,4,2.6,'#bba7a2')
          oval(ctx,x-34,y-6,3.5,2.1,'#fffdf4')
          ctx.restore()
        }:paintFace
        c.drawImage(face.draw(p,detail),0,0)
      })
      c.restore()
      c.translate(x+p.dx,y+lift);c.rotate(p.lean)
      trace(c,name,p,cuffs)
      cuffs.forEach((g,i)=>sleeve(c,g,i?1:-1))
      cuffs.forEach((g,i)=>clothing.hand(c,g,i?1:-1,tools.gripping(action.tool,i)&&!(action.tool==='plane'&&p.phase>.747),p[i?'rightOpen':'leftOpen'],p[i?'rightHand':'leftHand'],i?p.chinHand:0))
      if(action.tool)prop(c,action.tool,cuffs,p)
      if(name==='cheek-grain'&&p.phase>.48&&p.phase<.66){
        c.globalAlpha*=ease((p.phase-.48)/.04)*ease((.66-p.phase)/.05)
        oval(c,cuffs[0].gx+3,cuffs[0].gy-5,3.5,2.1,'#fffdf4')
      }
      c.restore()
    }
  }
  return {create,landmark}
})()
if(typeof module!=='undefined')module.exports=PetPuppet
