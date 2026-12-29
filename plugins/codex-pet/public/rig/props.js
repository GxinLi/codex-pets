'use strict'
// Small ink-and-wash props. World coordinates are in pixels relative to
// (160,180). Joint anchors come from the same transforms as the character.
function PetProps(c,{id,n,loc,star}){
  const {PI,sin}=Math,tau=2*PI
  const ink={gpt:'#674e78',claude:'#774b36',deepseek:'#354772'}[id]
  const white='#fff9e9',gold='#ffce65',rose='#f391a1',mint='#76d4ba',sky='#87cbf6',lilac='#bb9deb'
  const colors=[rose,gold,mint,sky,lilac]
  function at(x,y,a,fn,s=1){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore()
  }
  function style(fill,edge,width){
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  // Follow the upper-left light on the sprite. Leave films and small
  // details alone so a moving highlight never obscures a line or a pupil.
  function glaze(x,y,w,h,fill){
    if(w<8||h<8||!fill||fill.length!==7||fill===ink)return fill
    const g=c.createLinearGradient(x-w*.4,y-h,x+w*.35,y+h)
    const v=parseInt(fill.slice(1),16)
    const tint=(r,g,b,k)=>'rgb('+[r,g,b].map((tone,i)=>
      Math.round(((v>>>(16-8*i))&255)*(1-k)+tone*k)).join(',')+')'
    g.addColorStop(0,tint(255,251,235,.58))
    g.addColorStop(.48,fill)
    g.addColorStop(1,tint(78,52,96,.24))
    return g
  }
  function oval(x,y,w,h,fill,angle=0,edge=ink,width=2){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);style(glaze(x,y,w,h,fill),edge,width)
  }
  const dot=(x,y,r,fill,edge=ink,width=2)=>oval(x,y,r,r,fill,0,edge,width)
  function box(x,y,w,h,fill,corner=4,edge=ink,width=2.3){
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,corner);style(glaze(x,y,w/2,h/2,fill),edge,width)
  }
  function poly(points,fill,edge=ink,width=2){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    if(fill)c.closePath()
    style(fill,edge,width)
  }
  const line=(x,y,u,v,color=ink,w=2)=>poly([x,y,u,v],null,color,w)
  function arc(x,y,r,a,b,color=ink,w=2){
    c.beginPath();c.arc(x,y,r,a,b);style(null,color,w)
  }
  function curve(x,y,a,b,u,v,color=ink,w=2){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);style(null,color,w)
  }
  const spark=(x,y,r,color=gold,a=0,points=4)=>star(c,x,y,r,a,points,color)
  function flower(x,y,size,shade=rose,a=0){
    at(x,y,a,()=>{
      for(let i=0;i<5;i++){c.rotate(tau/5);oval(0,-7,5,8,shade,0,ink,1.4)}
      dot(0,0,5,gold,ink,1.4)
    },size/15)
  }
  function leaf(x,y,size,a=0,shade=mint){
    at(x,y,a,()=>{oval(0,0,13,6,shade);line(-14,0,8,0,ink,1.3)},size/13)
  }
  function heart(x,y,size,shade=rose,a=0){
    at(x,y,a,()=>{
      c.beginPath();c.moveTo(0,13)
      c.bezierCurveTo(-29,-6,-8,-20,0,-7)
      c.bezierCurveTo(8,-20,29,-6,0,13);style(shade,ink,1.8)
    },size/14)
  }
  function gem(x,y,size,shade=sky,a=0){
    at(x,y,a,()=>{
      poly([-14,-4,-7,-12,7,-12,14,-4,0,13],shade)
      poly([-14,-4,14,-4,0,13,-5,-4,0,-12,6,-4,0,13],null,white,1.6)
    },size/14)
  }
  function bubble(x,y,size,shade='#bceeff91'){
    dot(x,y,size,shade,'#598cc4',1.6)
    arc(x,y,size*.77,3.53,4.64,'#fff',2)
    dot(x+size*.44,y+size*.43,.14*size,white,null)
  }
  function stream(count,cycles,draw){
    for(let i=0;i<count;i++){
      const f=(cycles*n+i/count)%1
      c.save();c.globalAlpha*=sin(PI*f);draw(f,i,i%2?1:-1);c.restore()
    }
  }
  function joint(x,y,part){
    const [u,v]=loc(x,y,part)
    return [u-160,v-180]
  }
  return {at,oval,dot,box,poly,line,arc,curve,spark,flower,leaf,heart,gem,bubble,
    stream,joint,c,ink,white,gold,rose,mint,sky,lilac,colors}
}

// Each score controls five channels in local joint space: weight shift,
// rise, nod, left/right sleeve reach. The same paths drive the fins and tail.
PetProps.score=(add,group)=>(key,label,art,seconds,still,move,paint)=>{
  add(group,key,label,art,seconds,still,(p,{r,n,bell})=>{
    const [side,lift,nod,left=0,right=0]=move(r,n)
    p.dx+=7*side;p.dy-=lift;p.lean+=.076*side;p.tilt+=.105*side-.008*nod
    p.nod+=nod;p.gaze+=2*side;p.look+=.32*nod-.1*lift
    p.reachL=.14*left;p.reachR=.14*right
    p.hair+=.05*side;p.tail-=.16*side;p.fin+=.02*lift
    p.bounce=Math.min(1,Math.max(0,lift/14))
    if(art==='read')p.beat=bell(n,.22,.35,.42,.56)+bell(n,.67,.79,.85,.96)
    if(art==='tea')p.straw=bell(n,.16,.32,.61,.83)
    if(art==='work')p.beat=1-bell(n,.57,.65,.79,.9)
    if(art==='bake')p.beat=.82+.18*Math.cos(r)
    if(art==='sleep')p.lid=1
  },paint)
}
if(typeof module!=='undefined')module.exports=PetProps
