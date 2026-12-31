'use strict'
// Shared by the Electron windows and the browser stage. Coordinates are
// display pixels, velocities are pixels per second and time samples are ms.
const PetPhysics=(()=>{
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
  function track(drag,x,y,time){
    const points=drag.points??=[]
    const last=points.at(-1)
    if(last&&x===last.x&&y===last.y)return
    points.push({x,y,time})
    while(points.length>2&&time-points[0].time>92)points.shift()
  }
  function launch(drag,x,y,time){
    const points=drag.points
    if(!points||points.length<2||time-points.at(-1).time>80)return
    const a=points[0],b=points.at(-1)
    const duration=Math.max(32,time-a.time)
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
    // Slow placement and a pause before release should stay exactly put.
    if(d<22||d/duration<.58)return
    const scale=Math.min(850/duration,1850/d)
    return {x,y,vx:dx*scale,vy:dy*scale,age:0}
  }
  function step(f,dt,bounds,obstacles=[]){
    const {left,top}=bounds,right=Math.max(left,bounds.right),bottom=Math.max(top,bounds.bottom)
    let impact=0
    // Small steps keep a fast throw from crossing a neighbour in one tick.
    for(let remaining=Math.min(.08,dt);remaining>0;){
      const h=Math.min(1/120,remaining)
      remaining-=h
      f.age+=h
      f.vx*=Math.exp(-1.7*h)
      f.vy=f.vy*Math.exp(-.8*h)+2300*h
      f.x+=f.vx*h
      f.y+=f.vy*h
      for(const pet of obstacles){
        const dx=f.x-pet.x,dy=f.y-pet.y,d=Math.hypot(dx,dy)
        if(!d||d>=pet.radius)continue
        const nx=dx/d,ny=dy/d,speed=nx*f.vx+ny*f.vy
        if(speed>=0)continue
        impact=Math.max(impact,-speed)
        f.vx-=1.52*speed*nx
        f.vy-=1.52*speed*ny
        f.x=pet.x+pet.radius*nx
        f.y=pet.y+pet.radius*ny
      }
      if(f.x<left||f.x>right){
        impact=Math.max(impact,Math.abs(f.vx))
        f.x=clamp(f.x,left,right)
        f.vx*=-.58
      }
      if(f.y<top||f.y>bottom){
        impact=Math.max(impact,Math.abs(f.vy))
        f.y=clamp(f.y,top,bottom)
        f.vy=Math.abs(f.vy)<95?0:f.vy*-.44
        if(f.y===bottom)f.vx*=.84
      }
    }
    return {impact:impact>260,done:f.age>3||f.y===bottom&&!f.vy&&Math.abs(f.vx)<18}
  }
  // Only animate the two composited layers and their fallback. A label,
  // task bubble or pointer hit area must never move with the spring.
  function spring(root,kind){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const press=kind==='press',power=kind==='impact'?.14:.085
    for(const layer of root.querySelectorAll('canvas, video')){
      layer.spring?.cancel()
      const squash=`scale(${1+power},${1-power})`
      const frames=press?['none',squash]:[squash,'translateY(-3%) scale(.95,1.045)','scale(1.025,.98)','none']
      layer.spring=layer.animate(frames.map(transform=>({transform,transformOrigin:'50% 90%'})),
        {duration:press?110:390,easing:'ease-out',fill:press?'forwards':'none'})
    }
  }
  return {track,launch,step,spring}
})()
if(typeof module!=='undefined')module.exports=PetPhysics
