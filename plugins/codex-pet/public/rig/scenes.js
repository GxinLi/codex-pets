'use strict'
// Timed foreground objects. Scene positions are in the same 320px stage
// as the painted poses. loc() maps a grip through its actual part transform.
const PetScenes=(()=>{
  const {ease,bell,loop}=typeof module==='undefined'?PetMotion:require('./motion.js')
  const {fixture,pour}=typeof module==='undefined'?PetContacts:require('./contacts.js')
  const {PI,sin,cos}=Math
  const tau=2*PI
  const role={gpt:0,claude:1,deepseek:2}
  const palettes={
    gpt:['#7d607e','#dbafdc','#fff4ea','#e5bad7'],
    claude:['#894d47','#f28b65','#fff1cc','#ffc185'],
    deepseek:['#485b8d','#76bbeb','#f2faff','#bda9ed']
  }
  const pageTurns=[[.29,.43],[.71,.83]]
  function oval(c,x,y,rx,ry,a,fill){
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fillStyle=fill;c.fill()
  }
  function line(c,color,w,...coords){
    c.beginPath();c.moveTo(coords[0],coords[1])
    for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  function glint(c,x,y,r,color){
    if(r<.1)return
    c.beginPath();c.moveTo(x,y-r)
    for(let i=0;i<4;i++){
      const a=tau*i/4,b=a+PI/2
      c.quadraticCurveTo(x+.21*r*(sin(a)+sin(b)),y-.21*r*(cos(a)+cos(b)),
        x+r*sin(b),y-r*cos(b))
    }
    c.fillStyle=color;c.fill()
  }
  function leaf(c,x,y,d,wide,high,tilt,light='#a5b86d'){
    c.save();c.translate(x,y);c.scale(d,1);c.rotate(tilt)
    const fill=c.createLinearGradient(0,-high,0,4)
    fill.addColorStop(0,light);fill.addColorStop(1,'#507957')
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(wide*.25,-high,wide,-high*.73)
    c.quadraticCurveTo(wide*.81,2,0,0)
    c.fillStyle=fill;c.fill();c.strokeStyle='#526d4f';c.lineWidth=.9;c.stroke()
    line(c,'#e3daa780',.8,1,-1,wide*.75,-high*.58)
    c.restore()
  }
  function flower(c,x,y,k,colors){
    if(k<.01)return
    const [ink,tint,light]=colors
    c.save();c.translate(x,y);c.scale(k,k)
    const petal=c.createLinearGradient(0,-18,0,3)
    petal.addColorStop(0,light);petal.addColorStop(.62,tint);petal.addColorStop(1,ink)
    for(let i=0;i<5;i++){
      c.rotate(tau/5)
      c.beginPath();c.moveTo(0,3)
      c.bezierCurveTo(-7,-3,-9,-15,-3,-17)
      c.bezierCurveTo(1,-21,10,-16,7,-9);c.quadraticCurveTo(5,-3,0,3)
      c.fillStyle=petal;c.fill();c.strokeStyle=ink;c.lineWidth=.9;c.stroke()
      line(c,light,1.2,-3,-13,-1,-15,2,-15)
    }
    oval(c,0,0,5.4,4.8,0,'#b77c53')
    oval(c,-.5,-.8,4.3,3.5,0,'#fbd77d')
    for(let i=0;i<6;i++)oval(c,2.8*cos(i),-.8+2.5*sin(i),.8,.75,0,'#fff3c2')
    c.restore()
  }
  function garden(c,id,n,loc){
    // On the two contact rigs the pot is fixed, while the spout is attached
    // to the hand. A second, shorter pour follows the first inspection.
    const [,,sx,sy,dx,dy]=fixture.water[role[id]]
    const [x,y]=loc(sx,sy,'can'),[u,v]=loc(dx,dy,'pot')
    for(let i=0;i<7;i++){
      const t=loop(11*n+i/7),wet=pour(n-.049*t)
      if(wet<.01)continue
      c.save();c.globalAlpha*=sin(PI*t)*wet
      const px=x+(u-x)*t+2.5*sin(i*2)*t,py=y+3+(v-y-4)*t*t
      oval(c,px,py,2.3,4.1,-.3,'#78bbcc')
      oval(c,px-.75,py-1.3,1,1.8,-.32,'#e9ffff')
      c.restore()
    }
    const grow=ease((n-.41)/.32),open=ease((n-.68)/.16)
    if(grow<.01)return
    const h=25+24*grow,tip=u+5*sin(7*n)*grow
    c.save();c.globalAlpha*=grow
    c.beginPath();c.moveTo(u,v-2);c.quadraticCurveTo(u-9,v-h*.45,tip,v-h)
    c.strokeStyle='#50724c';c.lineWidth=2.7;c.stroke()
    c.strokeStyle='#acd080';c.lineWidth=1.2;c.stroke()
    leaf(c,u-3,v-h*.46,-1,17*grow,8*grow,.14)
    leaf(c,u-3,v-h*.63,1,15*grow,8*grow,.1)
    flower(c,tip,v-h,.24*grow+.76*open,palettes[id])
    const shine=bell(n,.70,.77,.84,.96)
    glint(c,tip+21,v-h-11,6*shine,palettes[id][2])
    glint(c,tip-17,v-h-19,4*shine,'#fff2bf')
    c.restore()
  }
  function page(c,id,n,loc){
    const turn=pageTurns.find(([start,end])=>n>start&&n<end)
    if(!turn)return
    const [x,y,d,top,,bottom]=fixture.book[role[id]]
    const t=(n-turn[0])/(turn[1]-turn[0]),curl=sin(PI*t),s=cos(PI*ease(t))
    const hinge=loc(x,y-2,'book'),foot=loc(x,bottom-9,'book')
    const edge=loc(x+(d-3)*s,top+5-20*curl,'book')
    const corner=loc(x+(d+4)*s,bottom-20-8*curl,'book')
    const [ink,,light]=palettes[id]
    c.save();c.globalAlpha*=ease(curl*4)
    const paper=c.createLinearGradient(edge[0],edge[1],foot[0]+1,foot[1])
    paper.addColorStop(0,light);paper.addColorStop(.66,'#fff1cf');paper.addColorStop(1,'#b58c7d')
    c.beginPath();c.moveTo(...hinge)
    c.quadraticCurveTo((hinge[0]+edge[0])/2,edge[1]-5,...edge)
    c.lineTo(...corner);c.quadraticCurveTo(corner[0]*.75+foot[0]*.25,foot[1]-8,...foot)
    c.closePath();c.fillStyle=paper;c.fill();c.lineWidth=1.25;c.strokeStyle=ink;c.stroke()
    c.clip()
    for(let i=1;i<=5;i++){
      const l=i*.125,ax=hinge[0]+l*(foot[0]-hinge[0]),ay=hinge[1]+l*(foot[1]-hinge[1])
      const bx=edge[0]+l*(corner[0]-edge[0]),by=edge[1]+l*(corner[1]-edge[1])
      line(c,ink+'82',1.2,ax+.22*(bx-ax),ay+.22*(by-ay)-2,ax+.79*(bx-ax),ay+.79*(by-ay)-2)
    }
    c.restore()
  }
  function puff(c,x,y,k,ink,light){
    if(k<.01)return
    c.save();c.translate(x,y);c.scale(k,k)
    c.beginPath();c.moveTo(-10,2)
    c.bezierCurveTo(-17,-6,-6,-10,-3,-7)
    c.bezierCurveTo(1,-19,14,-15,13,-5)
    c.bezierCurveTo(25,-6,24,9,12,9)
    c.bezierCurveTo(6,13,-3,6,-4,6);c.closePath()
    c.fillStyle=light;c.fill();c.strokeStyle=ink;c.lineWidth=1.25;c.stroke()
    c.restore()
  }
  function bubbles(c,n,loc){
    const [x,y]=loc(164,166)
    // Two attempts. The second bubble survives the first pop and climbs.
    for(const [start,life,size,d] of [[.24,.29,11,1],[.57,.37,23,-1],[.66,.27,8,1]]){
      const t=(n-start)/life
      if(t<=0||t>=1)continue
      const r=size*ease(t/.24),bx=x+d*(14+68*ease(t/.86)),by=y-83*t*t
      if(r<.2)continue
      c.save();c.globalAlpha*=ease(t*10)
      if(t<.82){
        const sheen=c.createRadialGradient(bx-r*.32,by-r*.31,.1,bx,by,r)
        sheen.addColorStop(0,'#f3faff0d');sheen.addColorStop(.58,'#80b6df28')
        sheen.addColorStop(.87,'#c4a5ed90');sheen.addColorStop(1,'#a4e8f7eb')
        oval(c,bx,by,r,r*.96,0,sheen)
        oval(c,bx-r*.41,by-r*.49,r*.27,r*.10,-.55,'#fff9fa')
        oval(c,bx+r*.56,by+r*.52,r*.1,r*.075,-.65,'#fff0cf')
      }else{
        const pop=(t-.82)/.18
        for(let i=0;i<7;i++){
          const a=i*tau/7
          glint(c,bx+r*(1+.7*pop)*cos(a),by+r*(1+.7*pop)*sin(a),3*(1-pop),'#d9efff')
        }
      }
      c.restore()
    }
  }
  function butterfly(c,id,n,back){
    // Three flights use distinct paths. Each crosses either behind or in
    // front of the hair, with a pause by the outstretched palm.
    const [ink,tint,light,gold]=palettes[id]
    for(const [i,offset] of [0,.14,.49].entries()){
      if(back!==(i===1))continue
      const t=(n-.06-offset)/(.86-offset*.44)
      if(t<=0||t>=1)continue
      const hold=bell(t,.22,.30,.40,.52),u=ease(t)
      const x=i===1?281-217*u+18*sin(t*12):36+240*u-23*sin(t*7)
      const y=54+(i?19:47)*sin(t*PI)-17*sin(10*t+i)*(1-hold)+(i===0?39*hold:0)
      const wing=.49+(.43-.31*hold)*cos(t*96+i)
      c.save();c.globalAlpha*=bell(t,0,.105,.86,1)
      c.translate(x,y);c.rotate(.28*sin(12*t+i));c.scale(i===0?1:.64,i===0?1:.64)
      for(const side of [-1,1]){
        c.save();c.scale(side*wing,1)
        const fill=c.createLinearGradient(4,5,20,-15)
        fill.addColorStop(0,tint);fill.addColorStop(.63,i===1?gold:light);fill.addColorStop(1,tint)
        c.beginPath();c.moveTo(1,3)
        c.bezierCurveTo(4,-11,22,-21,25,-11)
        c.bezierCurveTo(28,-4,19,3,14,4)
        c.bezierCurveTo(24,7,14,19,7,12);c.quadraticCurveTo(2,9,1,3)
        c.fillStyle=fill;c.fill();c.strokeStyle=ink;c.lineWidth=1.7;c.stroke()
        line(c,ink+'88',1,3,3,16,-6,20,-12)
        oval(c,15,8,2.6,2.5,0,light);oval(c,20,-10,2.6,1.7,-.6,light)
        line(c,ink,1,1,-3,3,-10,6,-13)
        c.restore()
      }
      oval(c,0,2,2.1,7.7,.07,ink)
      c.restore()
    }
  }
  function littleBug(c,n){
    const step=ease((n-.15)/.45),fly=ease((n-.62)/.31)
    const x=285-49*step+56*fly,y=267-13*step-155*fly+9*sin(15*fly)
    const opacity=bell(n,.12,.19,.83,.96)
    if(!opacity)return
    c.save();c.globalAlpha*=opacity
    c.translate(x,y);c.rotate(-.20-.55*fly)
    const flutter=fly? .8+.2*cos(n*149) : 0
    for(const side of [-1,1]){
      line(c,'#4a3b53',1.2,side*3,3,side*9,6+1.4*sin(98*n))
      line(c,'#4a3b53',1.1,side*1,-6,side*4,-11,side*7,-12)
      if(flutter)oval(c,side*7,-4,7*flutter,3.9,side*.57,'#d7f5ffcb')
    }
    oval(c,0,2,7.2,8.1,0,'#4f3c54')
    oval(c,0,2,6,7.1,0,'#c57b91')
    oval(c,0,-5,4.25,3.55,0,'#5c4360')
    line(c,'#5c4360',1.1,0,-2,0,7)
    for(const side of [-1,1]){
      oval(c,side*3,1,1.2,1,0,'#65475d')
      oval(c,side*2.9,4.8,.95,.95,0,'#65475d')
    }
    oval(c,-3.8,-1,1.2,2.1,.49,'#ffe3dc')
    c.restore()
    const seen=bell(n,.57,.615,.65,.73)
    glint(c,x+16,y-16,5*seen,'#fff0bf')
  }
  function celebrate(c,id,n,back){
    const colors=palettes[id]
    for(const [j,start] of [.15,.50].entries()){
      const t=(n-start)/.36
      if(t<=0||t>=1)continue
      for(let i=0;i<9;i++){
        if(back!==(i%3===1))continue
        const side=i%2?-1:1
        const x=160+side*(28+(53+i*5)*ease(t/.55))
        const y=163-4*(55+i*5)*t*(1-t)+12*cos(i*3)+18*t
        c.save();c.globalAlpha*=bell(t,0,.14,.62,1)
        c.translate(x,y);c.rotate(.48*i+(3.5+side)*t)
        if((i+j)%3===0)glint(c,0,0,6+i%3,colors[2])
        else{
          const ink=colors[i%3+1],w=2.1+i%3
          line(c,colors[0],w+1.7,-5,0,-2,-2,2,1,5,-.8)
          line(c,ink,w,-5,0,-2,-2,2,1,5,-.8)
        }
        c.restore()
      }
    }
  }
  function draw(c,id,name,n,loc,back){
    if(name==='butterfly')butterfly(c,id,n,back)
    if(name==='done')celebrate(c,id,n,back)
    if(back)return
    if(name==='bubbles-practice')bubbles(c,n,loc)
    if(name==='detective')littleBug(c,n)
    if(name==='garden'&&id==='deepseek'){
      const bloom=bell(n,.75,.81,.87,.94)
      for(let i=0;i<4;i++){
        const t=loop(5*n+i/4)
        const [x,y]=loc(174+(i-1.5)*(10+24*t),221-42*t)
        glint(c,x,y,4.5*bloom*sin(PI*t),i%2?'#d9f0ff':'#fff0cb')
      }
    }
    if(name==='bake'&&id!=='deepseek'){
      const [,,x,y]=fixture.whisk[role[id]]
      const [px,py]=loc(x,y)
      for(const [i,at] of [.27,.38,.78].entries()){
        const t=(n-at)/.15
        if(t<0||t>1)continue
        c.save();c.globalAlpha*=bell(t,0,.15,.55,1)*.8
        puff(c,px+(i-1)*23+12*t,py-14-26*t,.4+.4*t,'#b29186','#fff0cf')
        c.restore()
      }
    }
    if(id==='deepseek')return
    if(name==='garden')garden(c,id,n,loc)
    if(name==='read')page(c,id,n,loc)
  }
  return {draw}
})()
if(typeof module!=='undefined')module.exports=PetScenes
