'use strict'
// Sub-frame sampling for the desktop encoder. The atlas already contains
// the major poses and their hand-drawn / RIFE in-betweens. Resolve the
// remaining fraction of a cel interval here, never in the Electron window.
const {createCanvas}=require('@napi-rs/canvas')
const size=320,grid=4
const {min,max,round,floor}=Math

// Estimate displacement on both the ink and the silhouette. Canvas.data()
// returns premultiplied RGBA. Transparent RGB must not affect the estimate.
function pyramid(pixels){
  const result=[]
  let n=size,plane=new Float32Array(n*n)
  for(let i=0,j=0;i<plane.length;i++,j+=4)
    plane[i]=.21*pixels[j]+.45*pixels[j+1]+.09*pixels[j+2]+.25*pixels[j+3]
  result.push(plane)
  while(n>40){
    const half=new Float32Array(n*n/4)
    for(let y=0,k=0;y<n;y+=2)for(let j=y*n;j<(y+1)*n;j+=2)
      half[k++]=(plane[j]+plane[j+1]+plane[j+n]+plane[j+n+1])*.25
    result.push(plane=half)
    n/=2
  }
  return result.reverse()
}

function linear(buf,row,x,y){
  const i=floor(x),j=floor(y),p=i+j*row,u=x-i,v=y-j
  return (buf[p]*(1-u)+buf[p+1]*u)*(1-v)+(buf[p+row]*(1-u)+buf[p+row+1]*u)*v
}

// Symmetric Lucas-Kanade on a coarse-to-fine grid. Solve for the motion
// about the midpoint so a return gesture uses the same field in reverse.
function estimate(first,second){
  let field
  for(let level=0;level<first.length;level++){
    const a=first[level],b=second[level],n=Math.sqrt(a.length),w=n/grid
    const dx=new Float32Array(w*w),dy=new Float32Array(w*w)
    for(let y=0,j=0;y<w;y++)for(let x=0;x<w;x++,j++){
      let u=0,v=0
      if(field){
        const sx=max(0,min(w/2-1.001,x*.5-.25)),sy=max(0,min(w/2-1.001,y*.5-.25))
        u=2*linear(field.dx,w/2,sx,sy)
        v=2*linear(field.dy,w/2,sx,sy)
      }
      const cx=x*grid+grid/2,cy=y*grid+grid/2
      for(let iteration=0;iteration<3;iteration++){
        const mx=round(u),my=round(v),ax=cx-round(mx/2),ay=cy-round(my/2)
        const bx=ax+mx,by=ay+my
        if(min(ax,ay,bx,by)<4||max(ax,ay,bx,by)>=n-4)break
        let xx=180,yy=180,xy=0,xt=0,yt=0
        for(let r=-3;r<=3;r++){
          let i=(ay+r)*n+ax-3,k=(by+r)*n+bx-3
          for(let s=0;s<7;s++,i++,k++){
            const gx=(a[i+1]-a[i-1]+b[k+1]-b[k-1])*.25
            const gy=(a[i+n]-a[i-n]+b[k+n]-b[k-n])*.25
            const dt=a[i]-b[k]
            xx+=gx*gx;xy+=gx*gy;yy+=gy*gy;xt+=gx*dt;yt+=gy*dt
          }
        }
        const det=xx*yy-xy*xy
        const du=(xt*yy-yt*xy)/det,dv=(yt*xx-xt*xy)/det
        // Keep the coarse estimate in flat regions and prevent an
        // occlusion from pulling the next block across the whole face.
        const trust=min(1,(xx+yy-360)/1600)
        u+=trust*(mx+max(-1.5,min(1.5,du))-u)
        v+=trust*(my+max(-1.5,min(1.5,dv))-v)
        if(round(u)===mx&&round(v)===my)break
      }
      dx[j]=u;dy[j]=v
    }
    field={dx,dy}
  }
  return field
}

function render(a,b,{dx,dy},t,out,contact,turn){
  const w=size/grid,other=1-t,stride=size*4
  out.fill(0)
  for(let y=1;y<size-1;y++){
    const gy=max(0,min(w-1.001,(y+.5)/grid-.5))
    // At contact keep the object opaque. Its plate switches once at the
    // grip, but the hands, shoulders and face still move up to that point.
    const held=contact?t+(round(t)-t)*max(0,min(1,(y-146)/28)):t
    for(let x=1,j=(y*size+1)*4;x<size-1;x++,j+=4){
      const gx=max(0,min(w-1.001,(x+.5)/grid-.5))
      const u=linear(dx,w,gx,gy),v=linear(dy,w,gx,gy)
      const ax=x-t*u,ay=y-t*v,bx=x+other*u,by=y+other*v
      if(min(ax,ay,bx,by)<0||max(ax,ay,bx,by)>=size-1)continue
      const ia=4*(floor(ay)*size+floor(ax)),ib=4*(floor(by)*size+floor(bx))
      const rx=ax-floor(ax),ry=ay-floor(ay),sx=bx-floor(bx),sy=by-floor(by)
      // When a far eye or sleeve is occluded, favour the nearer exposure.
      // Aligned regions still blend normally, keeping the linework opaque.
      const delta=turn?max(Math.abs(a[ia+3]-b[ib+3]),Math.abs(a[ia+1]-b[ib+1])):0
      const edge=min(1,delta/110)
      const smooth=t*t*(3-2*t)
      const mix=held+edge*(smooth-held)
      const a0=(1-rx)*(1-ry)*(1-mix),a1=rx*(1-ry)*(1-mix),a2=(1-rx)*ry*(1-mix),a3=rx*ry*(1-mix)
      const b0=(1-sx)*(1-sy)*mix,b1=sx*(1-sy)*mix,b2=(1-sx)*sy*mix,b3=sx*sy*mix
      let scale=1
      for(let ch=3;ch>=0;ch--){
        const p=ia+ch,q=ib+ch
        const value=a[p]*a0+a[p+4]*a1+a[p+stride]*a2+a[p+stride+4]*a3+
          b[q]*b0+b[q+4]*b1+b[q+stride]*b2+b[q+stride+4]*b3
        if(ch===3){
          if(value<2)break
          scale=255/value
          out[j+3]=value
        }else out[j+ch]=value*scale
      }
    }
  }
}

function interpolate(){
  const tiles=new Map(),fields=new Map()
  const surface=createCanvas(size,size),ctx=surface.getContext('2d')
  const frame=ctx.createImageData(size,size)
  function get(cel,key){
    if(!tiles.has(key)){
      ctx.clearRect(0,0,size,size)
      cel(ctx,key,0,0)
      const pixels=surface.data()
      if(tiles.size>=40)tiles.delete(tiles.keys().next().value)
      tiles.set(key,{pixels,pyramid:pyramid(pixels)})
    }
    return tiles.get(key)
  }
  return (cel,from,to,t,contact,turn=false)=>{
    if(String(from)>String(to)){[from,to]=[to,from];t=1-t}
    const a=get(cel,from),b=get(cel,to),key=from+'/'+to
    if(!fields.has(key)){
      if(fields.size>=160)fields.delete(fields.keys().next().value)
      fields.set(key,estimate(a.pyramid,b.pyramid))
    }
    render(a.pixels,b.pixels,fields.get(key),t,frame.data,contact,turn)
    ctx.putImageData(frame,0,0)
    return surface
  }
}
module.exports={interpolate}
