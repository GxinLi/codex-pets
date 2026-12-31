'use strict'
// Local coordinates in the original paintings. The face and the bodice turn
// about separate vertical axes. A circular cross-section through the eyes
// foreshortens the distant eye, leaving the back of the hair at its own depth.
const PetPortrait=(()=>{
  const {sin,cos,min,max,abs,sqrt}=Math
  const clamp=x=>min(1,max(0,x))
  const smooth=x=>clamp(x)**2*(3-2*clamp(x))
  const sizes={gpt:68,claude:67,deepseek:76}
  const cheek={gpt:'#fbe4da',claude:'#f6d9c8',deepseek:'#f8ded1'}
  // Where the curved face ends, continue the near lock through to the
  // silhouette. This also keeps the hair ornament on its original side.
  function across(x,r,a,b){
    const u=abs(x),rim=.69*r,edge=1.39*r
    if(u<rim)return x*a+sqrt(r*r-x*x)*b
    if(u>=edge)return x
    const k=(u-rim)/(edge-rim),sign=x<0?-1:1
    const bound=sign*rim*a+sqrt(r*r-rim*rim)*b
    return bound+(x/u*edge-bound)*k
  }
  // Reserve the frontal portrait for small glances. Beyond this arc the
  // cheek would stretch the hair above the collar and squeeze the far eye.
  // Large rotations are painted as complete views in turns.js.
  const glance=angle=>.42*Math.tanh(angle/.42)
  const elevation=(v,pitch)=>v+31*sin(pitch)*smooth((v+99)/84)*smooth((37-v)/34)
  const latitude=v=>.25+.75*smooth((v+78)/65)
  function feature(id,spec,p,x,y){
    const row=spec.eyes[2],u=y-row,t=glance(p.yaw)*latitude(u),cx=spec.chin[0]
    return [cx+across(x-cx,sizes[id],cos(t),sin(t)),row+elevation(u,p.pitch)]
  }
  // Scan-convert rows of the textured surface in screen order. In particular
  // the eyes, lashes and lips are painted *before* projection. No frame-to-
  // frame resampling, and the shoulder and hair edges never change scale.
  function projector(canvas,cx,row,r,start,end,face){
    const out=canvas(320,320),ctx=out.getContext('2d')
    const pixels=ctx.createImageData(320,end-start),dst=pixels.data
    const left=Math.floor(cx-r*1.4),right=Math.ceil(cx+r*1.4)
    function draw(source,yaw,pitch=0){
      const src=source.data
      let sy=start,ny=start
      for(let y=start;y<end;y++){
        if(face){
          while(ny<end-1&&row+elevation(ny+1-row,pitch)<y)ny++
          const v=row+elevation(ny-row,pitch)
          sy=ny+(y-v)/(row+elevation(ny+1-row,pitch)-v)
        }else sy=y
        const lat=face?latitude(sy-row):1-.48*smooth((y-row-20)/109)
        const t=yaw*lat,a=cos(t),b=sin(t)
        const j=max(0,min(end-start-1,sy-start)),top=4*320*Math.floor(j)
        const bottom=min(src.length-1280,top+1280),f=j%1
        const offset=4*320*(y-start)
        dst.set(src.subarray(top,top+1280),offset)
        let dx=left
        for(let u=left;u<right;u+=4){
          const x0=cx+across(u-cx,r,a,b),x1=cx+across(u+4-cx,r,a,b)
          const step=4/(x1-x0)
          for(;dx<x1;dx++){
            const sx=u+(dx-x0)*step,k=sx%1
            const index=4*Math.floor(sx)
            let i=top+index,l=bottom+index,d=offset+4*dx
            for(let h=0;h<4;h++,d++,i++,l++){
              const up=src[i]+(src[i+4]-src[i])*k
              dst[d]=up+(src[l]+(src[l+4]-src[l])*k-up)*f
            }
          }
        }
      }
      ctx.putImageData(pixels,0,start)
      return out
    }
    return draw
  }
  function eyelids(id,image,atlas,canvas){
    const fish=id==='deepseek',orange=id==='claude'
    // Sample the actual sleeping and smiling eyelids. Work in a local
    // horizontal eye frame so either eye can wink independently.
    const lids={}
    const coords=fish?[[133,156,191,156],[137,154,192,148]]:
      orange?[[124,136,175,136],[129,138,180,127]]:
        [[133,142,185,142],[134,142,188,135]]
    for(const [i,key] of ['shut','wave'].entries()){
      const [lx,ly,rx,ry]=coords[i]
      lids[key]=[lx,rx].map((u,j)=>{
        const stamp=canvas(44,42),ctx=stamp.getContext('2d')
        ctx.save();ctx.translate(22,21)
        ctx.rotate(-Math.atan2(ry-ly,rx-lx));ctx.translate(-u,-(j?ry:ly))
        ctx.drawImage(image,...atlas[key].slice(0,4),0,0,320,320)
        ctx.restore()
        const mask=ctx.createRadialGradient(22,21,13.3,22,21,20)
        mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000')
        ctx.fillStyle=mask;ctx.globalCompositeOperation='destination-in';ctx.fillRect(0,0,44,42)
        return stamp
      })
    }
    return lids
  }
  function create(id,spec,head,body,image,atlas,canvas){
    const [x,y]=spec.chin,[left,right,row]=spec.eyes
    const face=projector(canvas,x,row,sizes[id],0,y+20,true)
    const dress=projector(canvas,x,y,38,y-16,320,false)
    const cloth=body.getContext('2d').getImageData(0,y-16,320,336-y)
    const sheet=canvas(320,320),c=sheet.getContext('2d',{willReadFrequently:true})
    const skin=cheek[id],fish=id==='deepseek',orange=id==='claude'
    const ink=fish?'#28243a':orange?'#5e3730':'#65404a'
    function oval(cx,cy,w,h,fill){
      c.beginPath();c.ellipse(cx,cy,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill()
    }
    function stroke(x,y,u,v,a,b,color,width){
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b)
      c.lineCap='round';c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    const lids=eyelids(id,image,atlas,canvas)
    function eye(p,cx,s){
      const shut=max(p.lid,s<0?p.winkL:p.winkR)
      const k=clamp(shut+.39*p.squint),happy=p.arc
      const cy=row+(fish?0:-1),w=fish?15:13.8,h=fish?14.5:12.2
      const raised=p.brow*(s<0?1:-.38)
      const lookX=3.8*Math.tanh(p.gaze*.37),lookY=2.45*Math.tanh(p.look*.45)
      c.save()
      // Lower the upper lash independently on either side. Use the painted
      // iris for the open eye, including the reflected light on its surface.
      c.translate(cx,cy)
      if(k<.96){
        c.save()
        c.beginPath();c.ellipse(0,1,w-3,h-3.1,0,0,Math.PI*2);c.clip()
        c.drawImage(head,-cx+lookX,-cy+lookY)
        if(p.spark>.01){
          c.globalAlpha=p.spark
          oval(lookX-3,lookY-4,3.3,3.3,'#fffafa')
          oval(lookX+3,lookY+3,1.6,1.6,'#fff6e0')
        }
        c.restore()
      }
      if(k>.001){
        const v=-h+2+(h+1)*k,closed=smooth((k-.48)/.36)
        if(closed<1){
          c.save();c.globalAlpha=clamp(k*4)*(1-closed)
          c.beginPath()
          c.moveTo(-w,v+1);c.quadraticCurveTo(0,v-6,w,v+1)
          c.bezierCurveTo(w-1,-h-6,-w+1,-h-6,-w,v+1)
          c.fillStyle=skin;c.fill()
          stroke(-w,v+1,0,v-5.7,w,v+1,ink,2.3)
          c.restore()
        }
        if(closed>0){
          c.save()
          const index=s<0?0:1
          c.globalAlpha=closed
          c.drawImage(lids.shut[index],-22,-21)
          if(happy>0){c.globalAlpha=closed*happy;c.drawImage(lids.wave[index],-22,-21)}
          c.restore()
        }
      }
      if(abs(raised)+p.squint+p.startle>.01){
        c.save();c.globalAlpha=.72*clamp(abs(raised)+p.squint+p.startle)
        const u=-h-1-5*raised-3.2*p.startle
        stroke(-s*7,u+3*p.squint,0,u-3.2,s*8,u-1.5*p.squint,ink,1.5)
        c.restore()
      }
      if(p.flush>.001){
        c.save()
        c.translate(s*5,h+2);c.scale(1,.51)
        const shade=c.createRadialGradient(0,0,.3,0,0,15)
        shade.addColorStop(0,'#e86f67af');shade.addColorStop(1,'#f58c8700')
        c.globalAlpha=p.flush;oval(0,0,15,15,shade)
        for(let i=-1;i<=1;i++)stroke(5*i-1,3,5*i,0,5*i+1,-3,'#b467604e',1.4)
        c.restore()
      }
      c.restore()
    }
    function mouth(p){
      const [mx,my]=spec.mouth
      const open=clamp(p.mouth),grin=clamp(p.smile)
      const w=5.2+3.6*grin-1.85*p.pout,h=1+open*(7.8+3*p.startle)
      c.save();c.translate(mx,my)
      c.globalAlpha=orange?1:clamp(1.6*(grin+open+p.pout+p.squint))
      oval(0,0,6.5,3.6,skin)
      const v=-open*2.6
      if(p.pout>.1){
        stroke(-w,1,0,-3*p.pout,w,1,'#a8645d',1.45)
      }else if(open>.16){
        c.beginPath();c.moveTo(-w,v)
        c.quadraticCurveTo(0,v-5*open+3*grin,w,v)
        c.bezierCurveTo(w,h,-w,h,-w,v);c.closePath()
        const tint=c.createLinearGradient(0,v,0,h)
        tint.addColorStop(0,'#b96362');tint.addColorStop(.63,'#faaca2')
        c.fillStyle=tint;c.fill();c.strokeStyle='#a9655d';c.lineWidth=1.15;c.stroke()
        c.clip();oval(0,h*.84,.73*w,3,'#ffc3b1')
      }else stroke(-w,-grin,0,4.2*grin,w,-grin-p.brow*2,'#a8645d',1.24)
      c.restore()
    }
    function draw(p,extra){
      c.clearRect(0,0,320,y+20)
      c.drawImage(head,0,0)
      eye(p,left,-1);eye(p,right,1);mouth(p)
      if(extra)extra(c)
      // A flat portrait is already complete. Sampling it again through a
      // cylindrical projection can bend the fringe even at a tiny angle.
      if(!p.yaw&&!p.pitch)return sheet
      return face(c.getImageData(0,0,320,y+20),glance(p.yaw),p.pitch)
    }
    return {draw,turn:p=>p.twist?dress(cloth,p.twist):body}
  }
  return {create,feature,eyelids}
})()
if(typeof module!=='undefined')module.exports=PetPortrait
