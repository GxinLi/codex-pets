'use strict'
// All contact points live in the same shoulder frame as the arms. Tools
// are layered between the palm and fingers. Each item decides which
// fingers remain visible on its near side and when the grip is released.
const PetProps=(()=>{
const {fileMotion}=typeof module==='undefined'?PetSequence:require('./sequence.js')
// Detail swatches from this character's painted book, laptop and porcelain.
// Texture coordinates stay attached to the object through a reach or turn.
function illustrations(id,image,atlas){
  const swatches={
    gpt:{cover:['read',117,211,35,37],silver:['work',94,201,57,46],wash:['idle',193,215,13,21]},
    claude:{cover:['read',115,208,30,34],silver:['work',104,220,43,33],wash:['idle',180,203,13,15]},
    deepseek:{cover:['read',187,224,30,23],silver:['work',105,211,54,39],wash:['idle',200,204,9,13],
      porcelain:['bake',137,245,56,23]}
  }[id]
  return (c,name,x,y,w,h,amount=1)=>{
    const [key,u,v,width,height]=swatches[name],[a,b]=atlas[key]
    c.save();c.clip();c.globalAlpha*=amount
    c.drawImage(image,a+u,b+v,width,height,x-w/2,y-h/2,w,h)
    c.restore()
  }
}
function materials(c,id,art){
  const tau=2*Math.PI
  const ink={gpt:'#705a70',claude:'#795447',deepseek:'#41445c'}[id]
  const white='#f4e7db',gold='#dfa962',rose='#cb8d8d',mint='#84ada4',sky='#90a9c4',lilac='#b9a3bc'
  function at(x,y,a,fn,s=1){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore()
  }
  function style(fill,edge,width,grain){
    if(fill){
      c.fillStyle=fill;c.fill()
      if(art&&grain){
        const [x,y,w,h]=grain
        art(c,'wash',x,y,w,h,.09)
        // A small reflected wash at the edge, inside the original shape.
        c.save();c.clip()
        c.strokeStyle='#fffae67a';c.lineWidth=3.4;c.stroke();c.restore()
      }
    }
    if(edge){
      c.strokeStyle=edge
      if(edge===ink){
        // A dilute outer stroke softens the edge of the pen line.
        c.save();c.globalAlpha*=.24;c.lineWidth=width*.78+.76;c.stroke();c.restore()
        c.lineWidth=width*.57
      }else c.lineWidth=width*.84
      c.stroke()
    }
  }
  function glaze(x,y,w,h,fill){
    if(w<4||h<3||!fill||fill.length!==7||fill===ink)return fill
    const g=c.createLinearGradient(x-w*.35,y-h,x+w*.28,y+h)
    const v=parseInt(fill.slice(1),16)
    const tint=(r,g,b,k)=>'rgb('+[r,g,b].map((tone,i)=>
      Math.round(((v>>>(16-8*i))&255)*(1-k)+tone*k)).join(',')+')'
    g.addColorStop(0,tint(255,248,228,.63))
    g.addColorStop(.29,tint(255,250,234,.23))
    g.addColorStop(.54,fill)
    g.addColorStop(.9,tint(91,59,75,.24))
    g.addColorStop(1,tint(130,91,88,.14))
    return g
  }
  function oval(x,y,w,h,fill,angle=0,edge=ink,width=2){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);style(glaze(x,y,w,h,fill),edge,width,fill&&w>=11&&h>=9&&[x,y,2*w,2*h])
  }
  const dot=(x,y,r,fill,edge=ink,width=2)=>oval(x,y,r,r,fill,0,edge,width)
  function box(x,y,w,h,fill,corner=4,edge=ink,width=2.3){
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,corner);style(glaze(x,y,w/2,h/2,fill),edge,width,fill&&w>=16&&h>=12&&[x,y,w,h])
  }
  function poly(points,fill,edge=ink,width=2){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    if(!fill)return style(null,edge,width)
    c.closePath()
    const xs=points.filter((v,i)=>!(i%2)),ys=points.filter((v,i)=>i%2)
    const w=max(...xs)-min(...xs),h=max(...ys)-min(...ys)
    const x=min(...xs)+w/2,y=min(...ys)+h/2
    style(glaze(x,y,w/2,h/2,fill),edge,width,w>=22&&h>=12&&[x,y,w,h])
  }
  const line=(x,y,u,v,color=ink,w=2)=>poly([x,y,u,v],null,color,w)
  function arc(x,y,r,a,b,color=ink,w=2){
    c.beginPath();c.arc(x,y,r,a,b);style(null,color,w)
  }
  function curve(x,y,a,b,u,v,color=ink,w=2){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);style(null,color,w)
  }
  return {at,oval,dot,box,poly,line,arc,curve,ink,white,gold,rose,mint,sky,lilac}
}
const names=[
  'goldStar','checklist','cards','roadmap','tape','stamp','camera','sketch','plane','blocks','kaleido','drum','harp','ukulele','maraca',
  'chess','puzzle','compassBoard','scales','proofread','letter','envelope','files','specs','comb','mug','mirror','watch','bell','cookie',
  'rice','refill','hotRice','onigiri','repo','branch','stars','bug','glass','abacus','block','coin','hourglass','pad','windmill'
]
const {cos,sin,PI,atan2,hypot,abs,min,max}=Math
const oneHanded=new Set(['goldStar','comb','bell','glass','watch','coin','windmill'])
function gripping(name,index){
  if(!name)return false
  if(name==='mirror')return index===0
  return index===1||!oneHanded.has(name)
}
function draw(c,name,grips,p,id,touch=()=>{},art){
  const {at,oval,dot,box,poly,line,arc,curve,ink,white,gold,rose,mint,sky,lilac}=materials(c,id,art)
  const [{gx:x,gy:y},{gx:u,gy:v}]=grips
  const dx=u-x,dy=v-y,d=hypot(dx,dy),angle=atan2(dy,dx)
  const r=2*PI*p.phase
  const centre=fn=>at((x+u)/2,(y+v)/2,angle,fn)
  const both=fn=>{for(const [i,g] of grips.entries())at(g.gx,g.gy,0,()=>fn(i?1:-1))}
  const wood='#ad7854',iron='#8c8997'
  const rod=(x1,y1,x2,y2,tint,w)=>{
    line(x1,y1,x2,y2,ink,(w+1.55)/.57);line(x1,y1,x2,y2,tint,w/.84)
    if(w>=3){
      const length=hypot(x2-x1,y2-y1)||1
      const u=(y2-y1)*w*.21/length,v=(x1-x2)*w*.21/length
      line(x1+u,y1+v,x2+u,y2+v,'#fff4d987',w*.25)
      line(x1-u,y1-v,x2-u,y2-v,'#67414250',w*.32)
    }
  }
  const one=(a,b,w=5)=>rod(0,a,0,b,wood,w)

  const n=p.phase
  const step=(a,b)=>{
    const t=min(1,max(0,(n-a)/(b-a)))
    return t*t*(3-2*t)
  }
  const lens=(cx,cy,radius)=>{
    dot(cx,cy,radius,iron);dot(cx,cy,radius*.77,'#3b496c')
    arc(cx,cy,radius*.55,3.64,5.1,'#d2effc',2.3)
  }
  const board=(edge,paper)=>{
    const a=x-3,b=x+65
    poly([a,y+12,b,y+12,b,y+18,a,y+18],edge)
    poly([x+2,y-13,x+60,y-13,b,y+13,a,y+13],paper)
    line(a+2,y+14,b-2,y+14,'#ffefcda0',1.1)
    line(a+2,y+16,b-2,y+16,ink+'80',.75)
    for(const X of [a+4,b-4]){
      box(X,y+15.5,5,5,gold,1.3,ink,1.1)
      dot(X,y+15.2,.87,ink,null)
    }
  }
  const star=(x,y,size,angle=0,fill=gold)=>{
    const points=[]
    for(let j=0;j<10;j++){
      const a=angle+PI*j/5,r=size*(j%2 ? .52 : 1)
      points.push(x+r*sin(a),y-r*cos(a))
    }
    poly(points,fill,ink,min(2,size/5))
    if(size>9){
      const center=[x,y]
      for(let j=0;j<5;j++){
        const k=4*j
        poly([...center,points[k],points[k+1],points[k+2],points[k+3]],'#fff8d783',null)
      }
      dot(x-1,y-1,size*.17,white,null)
    }
  }
  const check=(cx,cy,k,color=mint)=>{
    const a=min(1,k*3),b=max(0,(k-1/3)*1.5)
    if(k)poly([cx-4,cy,cx-4+3*a,cy+3*a,cx-4+3*a+7*b,cy+3*a-8*b],null,color,2.4)
  }
  const riceBowl=(cx,cy,level)=>{
    // Keep the blue porcelain rim level and let the mound settle after each bite.
    at(cx,cy,0,()=>{
      box(0,17,29,6,'#d9cac2',3)
      c.beginPath();c.moveTo(-29,-6);c.bezierCurveTo(-25,26,25,26,29,-6)
      c.closePath();c.fillStyle='#e7d5c7';c.fill()
      art?.(c,'porcelain',0,6,58,24)
      c.lineWidth=1.2;c.strokeStyle=ink;c.stroke()
      oval(0,-6,29,7,'#b7a89e',0,ink,1.7)
      curve(-26,-1,0,8,26,-1,'#868ca9',1.9)
      oval(0,-6,26.5,5.4,'#e4d6ca',0,'#fff2e6',1.2)
      const top=-6-12*level
      if(level>0){
        oval(0,-6,26,5+level*10,'#f5eee9',0,'#b9a8ac',1.4)
        for(let i=0;i<19;i++){
          const a=2.4*i,t=Math.sqrt(i/18)
          oval(22*t*cos(a),-8+(2+9*level)*t*sin(a),3,1.7,'#fffaf4',a*.4,'#d9c7b9',.75)
        }
      }
      for(let i=-1;i<=1;i++){
        const x=13*i+2*sin(3*r+i)
        curve(x,top-5,x+6*cos(2*r+i),top-12,x-1,top-19+2*sin(4*r+i),'#fffcf4cb',2.5)
      }
    })
  }
  switch(name){
    case 'goldStar':{
      const earn=step(.24,.6)
      rod(u,v,u,v-13,wood,4)
      star(u,v-12,17+5*earn,.25*sin(2*r))
      for(let j=0;j<5;j++){
        const a=2*PI*j/5
        const glow=sin(PI*earn)
        if(glow)star(u+36*cos(a),v-12+36*sin(a),5*glow,a,white)
      }
      break
    }
    case 'cards':centre(()=>{
      // Fan the coloured backs towards the viewer. All notes face the dragon.
      const spread=step(.18,.45)*(1-step(.73,.9))
      for(const j of [-1,1,0])at(21*j,-4*j*j*spread,j*.28*spread,()=>{
        const tint=['#8791b1','#b68aa5','#8dada8'][j+1]
        box(0,0,28,41,white,3)
        box(0,0,24,37,tint,2,ink,1)
        art?.(c,'cover',0,0,24,37,j?.54:1)
        box(0,0,20,33,null,2,'#fff3d4be',.9)
        for(const s of [-1,1])poly([-3,15*s,0,13*s,3,15*s],null,'#ffedda',.95)
      })
    });break
    case 'checklist':
    case 'roadmap':
    case 'proofread':
    case 'sketch':
    case 'letter':
    case 'stamp':
    case 'compassBoard':{
      const clip=name==='checklist'||name==='proofread'
      const tint=name==='proofread'?'#bd6762':name==='letter'?'#526962':'#cd995f'
      // A tilted writing pad. The binding is at the top for the writer.
      board(clip?wood:lilac,white)
      c.save();c.translate(x+31,y+1);c.scale(-1,-.52)
      if(clip){
        box(0,-21,22,7,iron,2,ink,1.7)
        box(0,-22,9,2.8,white,1,null)
      }
      if(name==='checklist'){
        for(let j=0;j<3;j++){
          const cy=-11+11*j,t=3*step(.21,.71)-j
          box(-19,cy,8,8,white,1,ink,1.3)
          line(-9,cy,18-4*j,cy,ink,2)
          check(-19,cy,min(1,max(0,t*1.5)),'#36856f')
        }
      }else if(name==='roadmap'){
        const points=[[-19,10],[-9,-9],[5,5],[18,-10]]
        for(const [i,[px,py]] of points.entries()){
          const k=min(1,3*step(.23,.67)-i+1)
          if(k<=0)break
          if(i){
            const [ax,ay]=points[i-1]
            line(ax,ay,ax+(px-ax)*k,ay+(py-ay)*k)
          }
          dot(px,py,3.7*k,i===3?rose:mint)
        }
      }else if(name==='proofread'){
        for(let j=-1;j<=1;j++)line(-22,j*10,20,j*10)
        c.save();c.scale(1,.73)
        arc(4,0,11,0,2*PI*step(.25,.48),'#ca5f54',3.1)
        c.restore()
        check(13,10,step(.5,.64),'#ca5f54')
      }else if(name==='sketch'||name==='compassBoard'){
        const compass=name==='compassBoard'
        arc(0,0,compass?18:14,0,2*PI*(compass?step(.27,.68):step(.23,.67)),ink,2.1)
        if(!compass&&n>.6){
          for(const s of [-1,1])dot(6*s,-1,2,ink,null)
          curve(-4,5,0,9,4,5)
        }
      }else if(name==='letter'){
        for(let j=0;j<3;j++){
          const k=min(1,(3*step(.22,.72)-j)/.72)
          if(k>0)line(-18,-11+j*11,-18+36*k,-11+j*11,ink,2.5)
        }
      }else if(n>.45){
        arc(0,0,9,0,2*PI,'#c34c4c',3)
        star(0,0,6,0,rose)
      }
      c.restore()
      touch(1,'palm')
      if(name==='stamp'){
        box(u,v+1,9,20,wood,3)
        dot(u,v-7,6,rose)
        box(u,v+10,23,6,rose,2)
        touch(1,'pinch')
      }else if(name==='compassBoard'){
        const cx=x+31,cy=y+1,a=2*PI*step(.27,.68)
        rod(u,v,cx,cy,iron,3)
        rod(u,v,cx-18*cos(a),cy-9.36*sin(a),wood,3)
        dot(u,v,4,gold)
        touch(1,'pinch')
      }else{
        const px=u-10,py=v+11
        rod(u+11,v-12,px+2,py-2,tint,3.2)
        line(u+8,v-12,u+11,v-9,gold,1.7)
        line(u+6,v-10,u+9,v-7,ink,1)
        poly([px,py,px+1,py-4,px+4,py-1],ink,ink,.8)
        touch(1,'pinch',.74)
      }
      touch(0,'edge')
      break
    }
    case 'chess':
    case 'puzzle':{
      const chess=name==='chess',count=chess?4:3
      board(wood,white)
      // Far ranks are narrower. Pieces stand perpendicular to the board.
      const grid=(i,j)=>[x+31+(i/count-.5)*(55+7*j/count),y-11+24*j/count]
      for(let i=0;i<count;i++)for(let j=0;j<count;j++){
        poly([...grid(i,j),...grid(i+1,j),...grid(i+1,j+1),...grid(i,j+1)],
          chess&&(i+j)%2?wood:white,ink,.79)
        if(!chess){
          const k=(i+j)%3
          if(i===2&&j===1)continue
          const [cx,cy]=grid(i+.5,j+.5)
          if(k===0)oval(cx,cy,4,2.6,sky,0,ink,1.3)
          if(k===1)box(cx,cy,8,5,rose,1,ink,1.1)
          if(k===2)poly([cx-5,cy+2.5,cx,cy-3,cx+5,cy+2.5],gold,ink,1.2)
        }
      }
      const approach=chess ? .31 : .2,release=chess ? .58 : .56
      const held=n>=approach&&n<=release
      if(chess){
        const [kx,ky]=grid(3.5,3.5)
        oval(kx,ky,5,1.8,ink)
        box(kx,ky-4,6,7,ink)
        line(kx,ky-14,kx,ky-5,ink,2.8);line(kx-3,ky-11,kx+3,ky-11,ink,2.6)
      }
      touch(1,'palm')
      if(chess){
        const h=step(.33,.57)
        at(x+23,y-15+18*h-8*sin(PI*h),0,()=>{
          oval(0,7,7,2.8,'#613f4866',0,null)
          box(0,1,7,10,white,1)
          for(const i of [-1,0,1])box(i*3.2,-4,3.5,5,white,0,ink,1.15)
          box(0,6,12,3.6,white,1)
        })
      }else{
        const [cx,cy]=grid(2.5,1.5)
        const drop=step(.39,.54)
        oval(u+(cx-u)*drop,v+4+(cy-v-4)*drop,5,3,sky)
      }
      if(held)touch(1,'pinch')
      touch(0,'edge')
      break
    }
    case 'scales':centre(()=>{
      const a=.37*sin(2*r)*sin(PI*step(.15,.7))
      rod(-d/2,0,d/2,0,wood,5);rod(0,-25,0,4,gold,4)
      at(0,-21,a,()=>{
        rod(-27,0,27,0,gold,3)
        for(const side of [-1,1])at(26*side,0,-a,()=>{
          poly([-12,26,0,0,12,26],null,ink,1.5)
          oval(0,26,14,5,gold)
        })
      })
      dot(0,-21,5,rose)
    });break
    case 'files':
    case 'envelope':{
      const files=name==='files',sheet=files&&fileMotion(n)
      const slide=files?sheet.release:step(.54,.6)
      const w=64
      box(x+31,y,w-3,39,files?wood:sky,3)
      const tabs=[mint,sky,rose]
      if(files)for(let j=0;j<3;j++){
        if(j===sheet.index)continue
        box(x+31,y-1,49,28,white,2)
        box(x+15+j*15,y-(j<sheet.index?15:20),13,7,tabs[j],2)
      }
      else poly([x+1,y-17,x+31,y-34,x+61,y-17],white)
      // Feed the sheet from the opening on the far side. The fingers let
      // go at the lip and never appear on the outside of the pocket.
      touch(1,'palm')
      const paperX=u-24+(x+55-u)*slide,paperY=v+10+(y+(files?-1:3)-v-10)*slide
      box(paperX,paperY,48,28,white,2)
      if(files)box(paperX-16+sheet.index*15,paperY-14,13,7,tabs[sheet.index],2)
      if(files?sheet.grip:n<.56)touch(1,'edge')
      if(files){
        box(x+31,y+6,w,29,'#ab754c')
        box(x+31,y+6,w-5,24,null,2,'#f0cf92',1.2)
        box(x+31,y+4,20,6,white,2)
      }else{
        box(x+31,y+6,w,29,'#ead2aa',2)
        poly([x+1,y-7,x+31,y+10,x+61,y-7],null,'#9a745e',1.2)
        poly([x+1,y+19,x+22,y+6,x+40,y+6,x+61,y+19],null,'#ba9271',1.3)
        dot(x+31,y+8,6,'#ae5246',ink,1.4);dot(x+31,y+8,3.7,null,'#efc092',1)
      }
      touch(0,'edge')
      break
    }
    case 'specs':centre(()=>{
      c.translate(0,-9)
      for(const s of [-1,1]){
        rod(39*s,-3,42*s,9,wood,2)
        oval(24*s,0,16,14,'#dcfaff50',0,ink,2.6)
        arc(24*s,0,10,3.45,4.46,white,2.2)
      }
      curve(-8,-1,0,-8,8,-1,ink,2.5)
    });break
    case 'watch':at(u,v,.14*sin(2*r),()=>{
      // The winding crown and engraved back of a pocket watch.
      dot(0,0,6,gold);box(0,6,7,6,wood,2)
      oval(0,22,16,18,wood);oval(-2,22,15,18,gold)
      oval(-2,22,12,14,'#90634b',0,'#be824e',1.3)
      art?.(c,'cover',-2,22,24,28)
      oval(-2,22,12,14,null,0,'#f8d897',1.1)
    });break
    case 'rice':{
      riceBowl(x+25,y,1-.4*step(.27,.34)-.48*step(.57,.65))
      touch(1,'palm')
      const cx=u-28+7*p.stick,cy=v+12-16*p.stick
      rod(u+7,v+1,cx,cy,wood,3.3)
      oval(cx,cy,9,4,'#b5cbe2')
      const bite=p.stick*(1-step(.425,.485)+step(.57,.65)-step(.716,.75))
      if(bite>0)oval(cx,cy-3,8*bite,4*bite,'#fffaf4',0,'#ddd7db',1)
      break
    }
    case 'hotRice':
      riceBowl(x+25,y,1)
      at(u,v,.45*sin(5*r),()=>{
        one(-18,4);oval(0,-26,13,16,mint)
        for(let j=-1;j<=1;j++)line(0,-13,j*8,-31,'#468d86',1.7)
      })
      break
    case 'refill':centre(()=>riceBowl(0,0,step(.47,.64)));break
    case 'onigiri':centre(()=>{
      const w=d*.5+1,h=20+6*step(.4,.6)
      c.beginPath();c.moveTo(-w,6)
      c.bezierCurveTo(-w,-3,-10,-h,-3,-h)
      c.bezierCurveTo(9,-h,w,0,w,8)
      c.bezierCurveTo(w,22,-w,22,-w,6)
      c.fillStyle='white';c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke()
      box(-3,11,18,17,'#40535b',2)
      for(let i=0;i<12;i++)oval(-.55*w+i*w*.096,-4+6*sin(7*i),2.3,1.4,'#fff',i,'#e2d9d6',.9)
    });break
    case 'repo':case 'branch':case 'bug':{
      // The brushed metal and camera are on the outside. Activity emerges
      // from the far edge, where the working hand reaches the screen.
      const twoHands=name==='repo'
      const cx=twoHands?(x+u)/2:x+31,cy=twoHands?(y+v)/2:y,w=twoHands?72:63
      if(name==='branch'){
        const merge=step(.24,.55)
        rod(u,v,u+9,v-13,sky,3)
        rod(u,v,u-6,v+10,sky,3)
        touch(1,'pinch',.54)
        for(const k of [-1,1]){
          const px=cx-19+38*merge,py=cy-23-(1-merge)*(9+k*8)
          curve(cx-21,cy-31-8*k,px,cy-31-8*k,px,py,k===1?gold:mint,3)
          dot(px,py,3.6,k===1?gold:mint,ink,1.3)
        }
      }
      if(name==='bug'){
        const fix=step(.48,.67)
        if(fix<1)at(u-4,v-6,-.3+.28*sin(5*r),()=>{
          for(const k of [-1,0,1])line(-10,4*k,10,4*k,ink,2.6)
          dot(0,-7,5,ink);oval(0,0,7,8,rose);line(0,-6,0,7)
        },1-fix)
        if(n<.57)touch(1,'pinch')
      }
      c.save()
      if(twoHands){
        c.translate(cx,cy);c.rotate(angle);c.translate(-cx,-cy)
      }
      box(cx,cy+2,w,40,'#75717f',6)
      box(cx,cy,w,39,'#b7b3c2',6)
      art?.(c,'silver',cx,cy,w,39)
      box(cx,cy,w-2.5,36.5,null,5,'#fff8ef84',1.1)
      box(cx-w/2+10,cy-12,14,7,ink,3)
      dot(cx-w/2+7,cy-12,2.1,sky,null)
      dot(cx-w/2+13,cy-12,1.65,white,null)
      for(const side of [-1,1])for(let j=0;j<3;j++)
        dot(cx+side*(w/2-7-j*2.5),cy+15,.64,'#676377',null)
      if(name==='repo')for(const i of [-1,1])
        star(cx+45*i,cy-11-9*step(.24,.57),8*step(.2,.43),.22*sin(3*r+i))
      if(name==='bug'&&n>.58)star(cx+27,cy-22,9*step(.58,.67),0,gold)
      c.restore()
      touch(0,'edge',twoHands?angle:0)
      if(twoHands)touch(1,'edge',angle)
      break
    }
    case 'stars':centre(()=>{
      for(let i=0;i<7;i++){
        const t=step(.12+i*.06,.42+i*.06)
        star((i%4-1.5)*13+(1-t)*23*sin(i),-7-80*(1-t)**2,9,i+t*2)
      }
      box(0,6,d+6,28,sky,8)
      star(0,5,10)
    });break
    case 'tape':centre(()=>{
      rod(-d/2+6,0,d/2,0,gold,9)
      for(let i=3;i<d-20;i+=6)line(d/2-i,4,d/2-i,i%12===3?-2:1,ink,1)
      box(-d*.5+10,0,23,26,rose,8);box(d/2,0,5,16,iron,1)
      dot(-d*.5+12,0,5,white,ink,1.2)
    });break
    case 'bell':at(u,v,.72*sin(5*r),()=>{
      one(-8,15);line(0,14,6*sin(5*r-1),35,ink,3)
      dot(6*sin(5*r-1),35,5,gold)
      poly([-6,9,-14,29,-19,32,19,32,14,29,6,9],gold)
    });break
    case 'camera':centre(()=>{
      // Lens towards the pet, viewfinder, shutter wheel and wrist strap
      // outside. The exposure light blinks when the shutter is pressed.
      const snap=step(.44,.5)*(1-step(.52,.61))
      box(0,-17,25,15,iron,4)
      box(25,-21+3*snap,12,7,rose)
      box(0,0,73,42,'#887484',7)
      art?.(c,'cover',0,0,73,42,.64)
      box(0,-12,69,13,'#c3b3ab',5)
      box(0,-15,16,9,ink,3)
      box(0,-15,11,5,sky,2,null)
      box(-5,4,40,21,'#454558',4)
      line(-19,1,7,1,'#706e83',1)
      dot(23,2,6,iron);dot(23,2,2,ink,null)
      dot(-26,-12,2.7,snap>.3?white:rose)
      if(snap)star(-26,-15,11*snap,.5,white)
      curve(34,6,53,37,39,35,ink,2.4);curve(39,35,35,34,36,8,ink,2)
    });break
    case 'plane':{
      // Keep the two paper edges in the grips until the fold is set.
      // The finished plane pivots at the pinched underside of its wing.
      const fold=step(.23,.55),pass=step(.55,.7)
      const flight=step(.74,.936)
      at(u+(104-u)*flight,v+(-99-v)*flight-15*sin(PI*flight),angle*(1-pass)-.22*pass-.26*sin(PI*flight),()=>{
        const left=-d+(d-30)*pass,tip=34*fold
        const bottom=17-13*fold
        poly([left,-17,tip,-17,1,bottom,left,17],white)
        c.globalAlpha*=step(.2,.38)
        poly([left,-17,tip,-17,left*.54,6+11*(1-fold)],sky)
        poly([left*.54,6+11*(1-fold),tip,-17,1,bottom,-9*fold,17],white)
      })
      break
    }
    case 'drum':{
      const cy=y+6
      box(x+24,cy,48,29,rose)
      for(const k of [7,23,39])poly([x+k-6,cy-7,x+k,cy+9,x+k+7,cy-7],null,white,1.9)
      oval(x+24,cy-13,24,8,white)
      touch(1,'palm')
      const end=cy-17-9*(.5+.5*cos(8*PI*(n-.24)))
      rod(u,v,x+25,end,wood,4)
      dot(x+25,end,6,gold)
      break
    }
    case 'harp':centre(()=>{
      box(0,0,73,19,iron)
      line(-28,4,28,4,ink,3)
      for(const s of [-1,1])dot(24*s,0,1.5,white,null)
      line(-30,-6,30,-6,white,2)
    });break
    case 'ukulele':{
      const a=atan2(v-44,u+18)
      at(-18,44,a,()=>{
        const length=hypot(u+18,v-44)
        oval(-9,5,22,17,'#986440');oval(13,5,17,13,'#986440')
        oval(-9,-2,22,16,wood);oval(13,-2,17,13,wood)
        box(18+length/2,0,length,11,'#8c5741',3)
        box(length+11,0,22,16,wood)
        oval(0,-2,11,7,'#55353c')
        for(let i=-1;i<=1;i++)line(-16,3*i-2,length+8,3*i,white,1)
      })
      break
    }
    case 'maraca':both(s=>at(0,0,s*(.4+.24*sin(3*r)),()=>{
      one(-18,7);oval(0,-20,13,18,s<0?rose:mint)
    }));break
    case 'blocks':{
      box(x+23,y+12,46,19,mint)
      const a=step(.46,.56)
      touch(1,'palm')
      box(u-9+(x+24-u+9)*a,v+(y-8-v)*a,20,21,gold)
      break
    }
    case 'kaleido':{
      const ox=5*sin(angle),oy=-5*cos(angle)
      const ax=x-19*cos(angle)+ox,ay=y-19*sin(angle)+oy
      rod(ax,ay,u+9*cos(angle)+ox,v+9*sin(angle)+oy,lilac,14)
      lens(ax,ay,12)
      arc(ax,ay,8,3*r,3*r+1,gold,2)
      break
    }
    case 'mug':centre(()=>{
      oval(-18,3,8,10,null,0,ink,4);box(0,2,44,40,'#956f54',9)
      art?.(c,'cover',0,4,39,36)
      curve(-19,14,0,24,19,14,gold,1.1)
      oval(0,-15,22,7,white);oval(0,-14,17,4,'#a26946')
    });break
    case 'comb':at(u,v,.32+.22*sin(2*r),()=>{
      box(0,-8,12,50,wood)
      for(let i=0;i<6;i++)rod(-4,-29+i*5,-19,-29+i*5,wood,1.4)
    });break
    case 'mirror':at(x,y,.2+.1*cos(2*r),()=>{
      one(-14,12)
      oval(0,-29,20,26,wood);oval(-2,-29,19,25,gold)
      oval(-2,-29,16,21,'#906344',0,white,1.5)
      art?.(c,'cover',-2,-29,32,42)
      oval(-2,-29,14,19,null,0,'#f5d8aa',1.1)
      for(const h of [-1,1])dot(-2,-29+h*22,2.3,'#f3d3ad',ink,1)
    });break
    case 'cookie':{
      for(const [i,g] of grips.entries())at(g.gx,g.gy,i?.3:-.3,()=>{
        const s=i?1:-1
        c.beginPath();c.arc(-s*7,0,18,i?-PI/2:PI/2,i?PI/2:PI*1.5)
        c.closePath();c.fillStyle='#d2a06a';c.fill();c.strokeStyle=wood;c.lineWidth=2;c.stroke()
        dot(0,-7,2,wood);dot(4*s,5,2,wood)
      })
      break
    }
    case 'glass':{
      rod(u+6,v+10,u-8,v-15,wood,7)
      dot(u-8,v-17,18,'#c4dceb99',ink,4)
      arc(u-8,v-17,12,3.8,4.9,white,3)
      break
    }
    case 'abacus':{
      board(wood,'#d8b998')
      for(let i=0;i<5;i++){
        const cx=x+9+i*11,t=5*step(.2,.72)-(4-i)
        line(cx,y-10,cx,y+11,ink,1.5)
        const pushed=min(1,max(0,t/.55))
        oval(cx,y-7+8*pushed,4.4,3.5,i%2?'#83594d':'#9c5241',0,ink,1.2)
        oval(cx,y+8,4.6,3.4,wood,0,ink,1.2)
      }
      touch(0,'edge');touch(1,'palm');touch(1,'tap')
      break
    }
    case 'block':centre(()=>{
      // Show the upper face and two sides. Each row slides round a corner.
      const colors=[sky,gold,rose,mint,white]
      const top=(i,j)=>[8*(i-j),-25+3*(i+j)]
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)
        poly([...top(i,j),...top(i+1,j),...top(i+1,j+1),...top(i,j+1)],colors[(i+2*j)%5],ink,1.6)
      for(const side of [-1,1])for(let j=0;j<3;j++){
        const t=step(.19+j*.17,.34+j*.17)
        const corner=sin(t*PI)*5
        const pt=(i,row)=>[side*i*8+corner,-7+10*row-3*i]
        for(let i=0;i<3;i++)poly([...pt(i,j),...pt(i+1,j),...pt(i+1,j+1),...pt(i,j+1)],
          colors[(i+j+(side+1)+(t>.5?1:0))%5],ink,1.7)
      }
    });break
    case 'coin':{
      const t=step(.34,.67)
      const arcHeight=4*t*(1-t)
      oval(u+13*arcHeight,v-5-44*arcHeight,11,2+9*abs(cos(t*6*PI)),gold)
      break
    }
    case 'hourglass':centre(()=>{
      const turn=PI*step(.23,.5),h=cos(turn),depth=sin(turn)
      const cap=s=>{
        oval(0,26*s*h,25,3+14*depth,wood)
        oval(0,24*s*h,21,1.5+11*depth,gold,0,ink,1.1)
      }
      cap(-1)
      for(const s of [-1,1]){
        rod(s*21,-26*h,s*21,26*h,wood,4)
        poly([-16,s*23*h,16,s*23*h,0,0],'#b9dce5')
        const fill=17*(s===1?1-step(.5,.85):step(.5,.85))
        poly([-14,s*22*h,14,s*22*h,0,s*(22-fill)*h],gold,null)
      }
      if(n>.5)line(0,0,0,21,gold,2)
      cap(1)
      for(const s of [-1,1])dot(21*s,0,5,gold)
    });break
    case 'pad':centre(()=>{
      // Battery door and shoulder triggers. The buttons face the player.
      for(const s of [-1,1])box(23*s,-14,19,10,'#665e72',4)
      box(0,0,70,32,'#8a8ba0',15)
      for(const s of [-1,1]){
        oval(s*26,9,10,16,iron,-s*.43)
        line(s*24,3,s*30,17,'#d9edfa8f',2)
        dot(s*21,-6,1.5,ink,null)
      }
      box(0,0,32,17,'#b9b4b9',4)
      box(0,-6,10,3,'#536585',1,null)
      for(let j=-1;j<=1;j++)line(-7,2+j*2,7,2+j*2,'#597693',.95)
    });break
    case 'windmill':{
      rod(u,v+8,u+5,v-25,wood,4)
      const turn=step(.22,.53)+step(.56,.83)
      at(u+5,v-25,turn*PI*3,()=>{
        for(const tint of [rose,sky,gold,mint]){
          c.rotate(PI/2);poly([0,0,23,0,13,12],tint)
        }
        dot(0,0,4,white)
      })
      break
    }
    default:throw Error('Unknown tool '+name)
  }
  // The palms already sit on the far side. Wrap only the short arcs of
  // the fingers over exposed rims, or pinch the visible grip of a handle.
  switch(name){
    case 'mug':case 'onigiri':case 'refill':case 'stars':case 'block':case 'pad':
    case 'harp':case 'camera':case 'cards':case 'specs':case 'cookie':
      touch(0,'edge');touch(1,'edge');break
    case 'hotRice':case 'drum':case 'rice':case 'tape':
      touch(0,'edge');touch(1,'pinch',name==='rice'?-1.34:name==='drum'?-1.22:0);break
    case 'blocks':touch(0,'edge');if(n<.56)touch(1,'edge');break
    case 'plane':if(n<.56)touch(0,'edge');if(n<.747)touch(1,'pinch');break
    case 'kaleido':touch(0,'pinch',angle);touch(1,'pinch',angle);break
    case 'maraca':case 'scales':
      touch(0,'pinch');touch(1,'pinch');break
    case 'ukulele':touch(0,'palm');touch(0,'strum');touch(1,'pinch',angle);break
    case 'hourglass':touch(0,'edge',angle);touch(1,'edge',angle);break
    case 'mirror':touch(0,'pinch');break
    case 'coin':if(n<.34||n>.67)touch(1,'pinch');break
    case 'goldStar':case 'watch':case 'bell':case 'comb':case 'windmill':case 'glass':
      touch(1,'pinch');break
  }
}
return {draw,names,gripping,illustrations}
})()
if(typeof module!=='undefined')module.exports=PetProps
