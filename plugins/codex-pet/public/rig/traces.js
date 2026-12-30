'use strict'
// A few gestures leave a visible result. Draw it in the same local space
// as the hand that made it, and let it settle before the actor returns.
const PetTraces=(()=>{
  const {sample,arm,lengths,ease,bell}=typeof module==='undefined'?PetMotion:require('./motion.js')
  const {sin,cos,PI,min,max}=Math
  function create(id){
    const color={gpt:'#936ea6',claude:'#925334',deepseek:'#426994'}[id]
    const milk='#fff9e9',light='#f8ce78'
    const traces=new Map()
    // Sample the same elbow solver used by the current frame. Traces never
    // depend on which frame happened to be played first after an interruption.
    function path(key,start,end){
      if(!traces.has(key)){
        const points=[]
        for(let i=0;i<=72;i++){
          const n=start+(end-start)*i/72
          const hand=arm(id,sample(id,key,n*lengths[key],5*n),1)
          points.push([hand.gx,hand.gy])
        }
        traces.set(key,points)
      }
      return traces.get(key)
    }
    return function draw(c,key,p,grips){
      const n=p.phase,r=2*PI*n
      const [a,b]=grips
      function line(x,y,u,v,w,ink){
        c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
        c.lineWidth=w;c.strokeStyle=ink;c.stroke()
      }
      function dot(x,y,d,fill,edge){
        c.beginPath();c.arc(x,y,d,0,2*PI)
        c.fillStyle=fill;c.fill()
        if(edge){c.lineWidth=1.5;c.strokeStyle=edge;c.stroke()}
      }
      function lightAt(x,y,size){
        const g=c.createRadialGradient(x,y,0,x,y,size*2.6)
        g.addColorStop(0,milk);g.addColorStop(.37,light+'cb');g.addColorStop(1,light+'00')
        dot(x,y,size*2.6,g);dot(x,y,size,milk,'#e2a250')
      }
      function drop(x,y,s){
        c.save();c.translate(x,y);c.scale(s,s)
        c.beginPath();c.moveTo(0,-7);c.bezierCurveTo(-12,9,12,9,0,-7)
        c.fillStyle='#b6dcf4';c.fill();c.lineWidth=1.3;c.strokeStyle='#6489b0';c.stroke()
        dot(-1,1,1.4,'#ffffff');c.restore()
      }
      function wake(x,y,t,size){
        if(t<=0||t>=1)return
        c.save();c.globalAlpha*=sin(PI*t)
        const width=size*(.26+.74*t)
        c.beginPath();c.ellipse(x,y,width,width*.22,0,0,PI*2)
        c.strokeStyle='#6a9fb2';c.lineWidth=3.8;c.stroke()
        c.strokeStyle='#fffce9';c.lineWidth=1.7;c.stroke();c.restore()
      }
      c.save()
      c.globalAlpha*=bell(n,.07,.18,.8,.93)
      switch(key){
        case 'trace-square':case 'deduce':{
          const square=key==='trace-square'
          const start=square?.25:.21,end=square?.77:.52
          if(n<start)break
          const points=path(key,start,end)
          const last=min(72,Math.floor(72*(n-start)/(end-start)))
          c.beginPath();c.moveTo(...points[0])
          for(let i=1;i<=last;i++)c.lineTo(...points[i])
          if(n<end)c.lineTo(b.gx,b.gy)
          c.lineWidth=4.3;c.strokeStyle=color+'cc';c.stroke()
          c.lineWidth=1.9;c.strokeStyle=milk;c.stroke()
          const indices=square?[0,19,37,55]:[0,24,48,72]
          for(const i of indices)if(i<=last)dot(...points[i],3.8,light,color)
          break
        }
        case 'follow':{
          const x=-94*sin(r),y=1+87*cos(r)
          lightAt(x,y,5+sin(6*r))
          break
        }
        case 'look-ahead':case 'count-dots':case 'air-dots':{
          const submit=key==='air-dots',count=key==='count-dots'
          const moments=submit?[.3,.43,.61]:count?[.23,.37,.51]:[.13,.255,.38]
          for(const [i,t] of moments.entries()){
            const x=submit?85:count?-43+i*15:-23+i*32,y=submit?10:count?-1:38
            if(!submit||i===0)dot(x,y,submit?9:4.5,n>t?light:milk,color)
            wake(x,y,(n-t)/.144,submit?23:11)
          }
          break
        }
        case 'shake-drops':case 'splash':{
          const splash=key==='splash'
          for(const [i,start] of (splash?[.2,.38,.51,.65]:[.2,.3,.46,.56]).entries()){
            const t=(n-start)/.205,s=i<2?-1:1
            if(t<0||t>1)continue
            for(let j=0;j<3;j++)drop(s*(61+(31+j*13)*t),34-4*t*(1-t)*(19+j*14)+t*30,sin(t*PI)*(1-.13*j))
            if(splash)wake(s*61,64,t,32)
          }
          break
        }
        case 'apron':case 'sleeve-dust':{
          for(let i=0;i<6;i++){
            const t=(n-.24-.074*i)/.24,s=(i<3?-1:1)
            if(t<0||t>1)continue
            c.save();c.globalAlpha*=sin(PI*t)
            const grain=key==='apron'
            c.translate(s*((grain?21:44)+26*t),34+t*(grain?60:42))
            c.rotate(5*t+i)
            if(grain){
              c.beginPath();c.ellipse(0,0,4.7,2.4,0,0,2*PI)
              c.fillStyle=milk;c.fill();c.lineWidth=1;c.strokeStyle='#c4a88a';c.stroke()
            }else dot(0,0,2+(i%2),'#f6eeee','#baacb8')
            c.restore()
          }
          break
        }
        case 'bubbles-practice':{
          for(const start of [.36,.43,.68,.73]){
            const t=(n-start)/.235
            if(t<0||t>1)continue
            const s=start<.6?1:-1,x=6+s*86*t,y=-12-109*t*t
            const d=12*ease(t/.28)*(1-ease((t-.89)/.11))
            dot(x,y,d,'#badaee77','#fffaff')
            dot(x-d*.31,y-d*.4,d*.19,'#fffaff')
          }
          break
        }
        case 'savour':case 'smell-rice':case 'blow-hair':case 'slow-breath':{
          const up=key==='blow-hair'||key==='slow-breath'
          c.globalAlpha*=up?bell(n,.34,.42,.67,.78):bell(n,.1,.24,.47,.6)
          for(let i=0;i<3;i++){
            const u=(n*3+i/3)%1
            c.save();c.globalAlpha*=sin(PI*u)
            if(up)c.translate(-5+i*5,-21-43*u)
            else c.translate(-76+10*i,24-54*u)
            c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-13,-8,12,-17,0,-24)
            c.lineWidth=2.1;c.strokeStyle=milk;c.stroke();c.restore()
          }
          break
        }
        case 'pat-cheeks':case 'bravo':case 'slow-clap':case 'quiet-clap':case 'high-five':{
          const clap=key!=='pat-cheeks'&&key!=='high-five'
          const times=key==='bravo'?[.35,.59]:key==='slow-clap'?[.55,.72]:key==='quiet-clap'?[.39,.57]:key==='pat-cheeks'?[.36,.57]:[.5]
          for(const t of times){
            const f=(n-t+.015)/.098
            if(f<0||f>1)continue
            c.save();c.globalAlpha*=sin(PI*f)
            for(const s of [-1,1]){
              const g=s<0?a:b,x=clap?(a.gx+b.gx)/2:key==='high-five'?b.gx:g.gx
              const y=key==='high-five'?b.gy:g.gy
              for(const dy of [-1,-.5,.12]){
                const u=13+12*f,v=u+(key==='quiet-clap'?3:8)
                line(x+s*u,y+dy*u,x+s*v,y+dy*v,3.8,color+'b5')
                line(x+s*u,y+dy*u,x+s*v,y+dy*v,2.1,milk)
              }
            }
            c.restore()
          }
          break
        }
      }
      c.restore()
    }
  }
  return {create}
})()
if(typeof module!=='undefined')module.exports=PetTraces
