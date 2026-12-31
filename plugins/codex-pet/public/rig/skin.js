'use strict'
// Pose geometry and rigid artwork layers, shared by the encoder and offline preview.
const PetSkin=(()=>{
  const {min,max,sin,cos,floor}=Math
  const seatedKeys=new Set(['read','work','tea','ramen','bake','kitten','garden','sleep','paint'])
  const livelyKeys=new Set(['dance','jump','kick','clap','puddle'])
  function smooth(x){
    if(x<=0)return 0
    if(x>=1)return 1
    return x*x*(3-2*x)
  }
  const ramp=(x,a,b)=>smooth((x-a)/(b-a))
  // The four landmarks are centres of the two irises, in texture space.
  // Closed eyes use the original painted lids. No blink is superimposed.
  const eyes={
    idle:[[135,140,184,140],[126,132,178,132],[137,152,190,152]],
    shut:[[133,142,185,142],[124,136,181,136],[133,156,191,156]],
    work:[[128,161,174,161],[125,166,173,162],[134,177,182,174]],
    think:[[147,131,191,119],[133,131,188,117],[151,149,200,138]],
    ask:[[132,143,179,140],[126,137,177,134],[137,149,188,149]],
    pray:[[138,139,187,135],[125,135,175,130],[143,152,193,150]],
    wave:[[134,142,188,135],[129,138,180,127],[137,154,192,148]],
    jump:[[147,111,199,111],[126,119,180,104],[144,131,199,125]],
    sleep:[[132,184,180,170],[125,177,174,166],[135,184,186,181]],
    walk:[[201,133,237,130],[93,129,135,131],[174,155,216,153]],
    tea:[[133,138,181,137],[124,131,177,130],[137,147,190,144]],
    ramen:[[126,157,176,156],[124,151,176,147],[135,165,187,164]],
    kick:[[133,132,182,125],[122,121,173,110],[140,140,191,138]],
    dance:[[129,129,183,124],[117,119,177,113],[140,142,193,141]],
    clap:[[145,124,197,122],[120,118,178,114],[142,143,194,134]],
    special:[[130,152,185,142],[128,125,181,122],[137,146,191,146]],
    read:[[135,158,183,155],[132,137,184,135],[145,174,192,171]],
    bake:[[135,158,183,155],[132,137,184,135],[145,174,192,171]],
    kitten:[[135,158,183,155],[132,137,184,135],[145,174,192,171]],
    swing:[[143,161,186,160],[133,151,181,151],[143,165,190,165]],
    balloon:[[140,151,178,142],[140,142,182,134],[145,154,184,143]],
    garden:[[162,157,200,157],[163,139,206,138],[164,167,205,169]],
    puddle:[[126,132,166,136],[131,120,179,114],[167,141,212,134]],
    paint:[[171,145,171,145],[175,136,175,136],[172,160,172,160]]
  }
  // A moving part is one intact painted island. In character space the
  // normal operations are rotation about a pivot and translation. The
  // inflatable balloon changes size about its knot.
  // The desktop scale (and walk reflection) are applied once to the scene.
  function pivot(x,y,dx=0,dy=0,angle=0){
    const a=cos(angle),b=sin(angle)
    return {a,b,x:dx+x-a*x+b*y,y:dy+y-b*x-a*y}
  }
  function compose(A,B){
    return {a:A.a*B.a-A.b*B.b,b:A.a*B.b+A.b*B.a,
      x:A.a*B.x-A.b*B.y+A.x,y:A.b*B.x+A.a*B.y+A.y}
  }
  function point(T,x,y){return [T.a*x-T.b*y+T.x,T.b*x+T.a*y+T.y]}
  function rig(id,key,spec,texture){
    const role=['gpt','claude','deepseek'].indexOf(id)
    const [xl,yl,xr,yr]=eyes[key][role]
    const cx=(xl+xr)*.5,cy=(yl+yr)*.5
    const closed=['wave','jump','sleep','dance','clap','shut'].includes(key)||key==='special'&&role===0
    return {id,key,role,cx,cy,xl,yl,xr,yr,closed,texture,parts:[],floor:spec[5]+spec[7]-1}
  }
  function body(r,p,name){
    const t=2*Math.PI*p.phase
    const {key,floor}=r
    const seated=seatedKeys.has(key),lively=livelyKeys.has(key)
    // Lift off at the feet. Never squeeze the face or stretch the torso
    // to match a different drawing during a handover.
    let angle=p.lean*(seated?.49:.58)+p.tilt*(seated?.25:.38)+p.turn*.05
    let x=p.dx*(seated?.31:lively?.46:.48)
    let y=seated?0:.67*p.breath+.31*p.nod
    let cx=160,cy=seated?floor:285
    if(key==='swing')return pivot(160,22,0,-4-4*sin(2*t)**2,-.146*sin(2*t))
    if(key==='walk'){
      x=1.5*sin(t);y=p.dy*.8
      angle=.021*sin(t+.66)+.008*sin(2*t)
    }else if(key==='jump'){
      y+=min(0,p.dy)+min(17,max(0,301-floor))*(1-p.bounce)
      cy=210
    }else if(key==='dance'||key==='clap'){
      if(name==='dance'){
        // Change support on the downbeat, lifting into the next one.
        angle=.126*sin(2*t-.32)+.021*sin(4*t)
        x=5*sin(2*t);y+=min(0,p.dy)-8*sin(2*t)**2
      }else if(name==='stretch'){
        angle+=.047*sin(2*t);y+=p.dy*1.8
      }else{
        angle+=.034*sin(2*t);y+=min(0,p.dy)-4.4*(1-cos(2*t))
      }
    }else if(key==='kick'||key==='puddle'){
      cx=r.role===2?181:161
      if(key==='kick')angle=.105*sin(t-.3)+.032*sin(3*t)
      y+=min(0,p.dy)*2
    }else if(key==='sleep'){
      angle=.032*sin(t-.46)
    }else if(key==='work'){
      cx=155;angle=.40*p.tilt+.16*p.lean+.006*sin(3*t)
    }else if(key==='paint'){
      cx=141;angle+=.022*sin(2*t)
    }else if(key==='garden'){
      cx=157;angle+=.048*p.sit
    }else if(key==='read'){
      angle+=.043*sin(2*t-.46)
    }else if(key==='tea'){
      angle+=.05*sin(t-.6)
    }else if(key==='ramen'){
      angle+=.056*sin(t+.5)
    }else if(key==='balloon'){
      y+=1.58*p.dy;angle+=.052*sin(t)
    }else if(key==='special'){
      angle=.084*sin(t-.3)+.036*sin(2*t)
      y+=2.8*sin((r.role===1?4:3)*t);cy=254
    }else if(key==='idle'||key==='wave'||key==='pray'||key==='think'||key==='ask'){
      if(name==='wave')angle+=(r.role===2?1:-1)*.075*sin(t*.5)**2
      if(name==='bow')angle-=.052*p.sit
      if(name==='butterfly')angle+=.077*sin(t)
      if(name==='plane')angle+=.168*p.sit
      if(name==='ask')angle+=.048*sin(t-.5)
      if(name==='fireflies'||name==='snow')angle+=.05*cos(2*t)
      y+=p.dy*.62
    }
    if(seated){
      // The seated pose pivots over the hem. A glance moves the upper
      // body while the hem and the bottom of both shoes keep their height.
      angle*=key==='work'?1:.75
    }
    return pivot(cx,cy,x,y,angle)
  }
  // Rigid transforms for each cutout. Project attachment points through
  // the exact same matrices used by drawImage, including the parent.
  function frame(r,p,name){
    const base=body(r,p,name)
    const transforms={body:base}
    for(const piece of r.parts){
      const [x,y,angle,scale=1]=piece.motion(p,2*Math.PI*p.phase,name)
      const local=pivot(piece.x,piece.y,x,y,angle)
      if(scale!==1){
        const {a,b}=local
        local.x+=(1-scale)*(a*piece.x-b*piece.y)
        local.y+=(1-scale)*(b*piece.x+a*piece.y)
        local.a*=scale;local.b*=scale
      }
      transforms[piece.label]=piece.fixed?local:compose(base,local)
    }
    const flip=r.key==='walk'&&((r.id==='claude')!==(p.stride<0))
    const horizontal=flip?-.911:.911
    function loc(x,y,label='body'){
      const [u,v]=point(transforms[label]||base,x,y)
      return [160+(u-160)*horizontal,304+(v-305)*.911]
    }
    return {loc,transforms,horizontal}
  }
  // Scan-convert a contour just once. The original outlines, not a grid
  // of independently moving vertices, determine the visible piece.
  function matte(poly){
    const m=new Uint8Array(320*320)
    for(let y=0;y<320;y++){
      const hits=[]
      for(let j=0,k=poly.length-2;j<poly.length;k=j,j+=2){
        const y0=poly[k+1],y1=poly[j+1],v=y+.5
        if((y0>v)===(y1>v))continue
        hits.push(poly[k]+(poly[j]-poly[k])*(v-y0)/(y1-y0))
      }
      hits.sort((a,b)=>a-b)
      for(let j=0;j<hits.length;j+=2){
        m.fill(1,320*y+max(0,Math.round(hits[j])),320*y+min(320,Math.round(hits[j+1])))
      }
    }
    return m
  }
  // Complete just the narrow occluded margin behind each isolated part.
  // This is a static background plate. It never samples a moving frame.
  function extract(r,piece,canvas){
    const mask=matte(piece.poly),N=320*320
    let l=320,t=320,h=0,w=0
    const pixels=new Uint32Array(r.texture.buffer,r.texture.byteOffset,N)
    for(let j=0;j<N;j++)if(mask[j]&&r.texture[j*4+3]){
      const x=j%320,y=floor(j/320)
      l=min(l,x);t=min(t,y);h=max(h,y+1);w=max(w,x+1)
    }
    if(w<=l||h<=t)throw Error(r.id+'/'+r.key+' empty '+piece.label)
    const bitmap=canvas(w-l,h-t),ctx=bitmap.getContext('2d')
    const img=ctx.createImageData(w-l,h-t),dst=new Uint32Array(img.data.buffer)
    // The upper sleeve rolls out of the bodice. Keep the painted shoulder
    // seam in the base and feather only this small area of overlap.
    const shoulder=['left','right','greeting','arm'].includes(piece.label)
    for(let y=t;y<h;y++)for(let x=l;x<w;x++){
      const i=y*320+x
      if(!mask[i])continue
      const j=(y-t)*(w-l)+x-l
      dst[j]=pixels[i]
      // The key left a few percent transparency inside the metal lid.
      // Stop the typist's moving dress showing through the stationary case.
      if(piece.label==='laptop'&&img.data[j*4+3]>=246)img.data[j*4+3]=255
      if(shoulder){
        const d=Math.hypot(x-piece.x,y-piece.y)
        img.data[j*4+3]*=ramp(d,4,16)
        if(d<16){mask[i]=0;continue}
      }
      pixels[i]=0
    }
    ctx.putImageData(img,0,0)
    piece.bitmap=bitmap;piece.left=l;piece.top=t
    if(piece.clear)return
    // Never extend fabric into the transparent space under a lifted foot.
    if(piece.hem<320)mask.fill(0,piece.hem*320)
    const q=new Int32Array(N)
    let n=0
    for(let y=1;y<319;y++)for(let x=1;x<319;x++){
      const j=y*320+x
      if(mask[j]||!(mask[j-1]||mask[j+1]||mask[j+320]||mask[j-320]))continue
      q[n++]=j
    }
    for(let i=0;i<n;i++){
      const j=q[i]
      for(const step of [-320,320,-1,1]){
        const k=j+step
        if(!mask[k]||k%320===0||k%320===319)continue
        mask[k]=0;pixels[k]=pixels[j];q[n++]=k
      }
    }
  }
  function prepare(r,canvas){
    for(const piece of r.parts)extract(r,piece,canvas)
    const bitmap=canvas(320,320),ctx=bitmap.getContext('2d')
    const img=ctx.createImageData(320,320)
    img.data.set(r.texture)
    ctx.putImageData(img,0,0)
    r.bitmap=bitmap
  }
  function draw(c,r,f,lids){
    c.save();c.translate(160,304);c.scale(f.horizontal,.911);c.translate(-160,-305)
    function place(T){c.transform(T.a,T.b,-T.b,T.a,T.x,T.y)}
    c.save();place(f.transforms.body)
    c.drawImage(r.bitmap,0,0)
    if(lids)lids(c)
    c.restore()
    for(const piece of r.parts){
      c.save();place(f.transforms[piece.label])
      c.drawImage(piece.bitmap,piece.left,piece.top);c.restore()
    }
    c.restore()
  }
  return {rig,prepare,frame,draw,point,pivot,compose,eyes,ramp,smooth}
})()
if(typeof module!=='undefined')module.exports=PetSkin
