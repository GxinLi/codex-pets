'use strict'
const PetRender=(()=>{
  const {models,loop,ease,catalog,bell}=typeof module==='undefined'?PetMotion:require('./motion.js')
  const turns=typeof module==='undefined'?PetTurns:require('./turns.js')
  const cels=typeof module==='undefined'?PetCels:require('./cels.js')
  const atlas=typeof module==='undefined'?PetAtlas:require('./atlas.js')
  const {cos,sin,min,max,PI}=Math,tau=2*PI
  function circle(c,x,y,r,color,stroke,width=1){
    c.beginPath();c.arc(x,y,r,0,tau)
    if(color){c.fillStyle=color;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function line(c,x,y,tx,ty,w,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  function oval(c,x,y,rx,ry,fill,a=0){
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fillStyle=fill;c.fill()
  }
  function star(c,x,y,r,angle=0,points=4,color='#ffda7b'){
    if(r<=.25) return
    c.save();c.translate(x,y);c.rotate(angle);c.beginPath()
    for(let i=0;i<points*2;i++){
      const a=PI*i/points, len=i%2?r*(points===5?.57:.31):r
      c.lineTo(len*sin(a),-len*cos(a))
    }
    c.closePath();c.fillStyle=color;c.fill()
    c.lineWidth=1.8;c.strokeStyle='#fff8df';c.stroke();c.restore()
  }

  // Exactly one call paints the character. All bearings, blinks and frontal
  // gestures use the same camera, handedness and contact line.
  function make(id,image,film){
    const spec=atlas[id],m=models[id],isFish=id==='deepseek'
    const {tile,columns,key,links}=cels.layout(id,spec)
    const sourceTile=film.width?film.width/columns:tile
    function expose(c,{a,b,k},px=-160,py=-305){
      let slot
      if(a!==b&&k>0&&k<1){
        const reverse=a>b,link=links[reverse?b+'~'+a:a+'~'+b]
        if(!link)throw Error('Missing in-betweens for '+id+'/'+a+' to '+b)
        const [start,count]=link
        const j=Math.round(k*(count+1))
        if(j>0&&j<=count)slot=start+(reverse?count-j:j-1)
      }
      if(slot===undefined){
        const name=k<.5?a:b
        if(spec[name])return c.drawImage(image,...spec[name].slice(0,4),px,py,320,320)
        slot=key[name]
      }
      if(slot===undefined)throw Error('Missing full drawing for '+id+'/'+a)
      c.drawImage(film,(slot%columns)*sourceTile,Math.floor(slot/columns)*sourceTile,sourceTile,sourceTile,px,py,320,320)
    }
    function bearing(c,angle){
      c.save()
      c.translate(160,303);c.scale(.911,.911)
      expose(c,turns.exposure('',0,angle))
      c.restore()
    }
    function draw(c,p,name,amount=1){
      const n=p.phase,r=n*tau
      const view=amount>0&&turns.frame(id,name,p,amount)
      const extra=catalog[name]
      const resting=amount===0||view?.rest
      const frame=resting?{a:'idle',b:'idle',k:0}:view||cels.sample(id,name,p)
      const prop=cels.handoffs[id][name]
      const using=prop?bell(n,prop.start-.035,prop.start+.035,prop.end-.035,prop.end+.035):1
      const envelope=bell(n,0,.115,.885,1)
      const weight=resting?0:envelope
      let x=0,y=-1-.57*p.breath,roll=.0035*sin(r)
      if(view&&!view.rest){
        x=view.x;y=view.y;roll=view.roll
      }else if(!resting){
        // Weight changes are a single rotation around the support, with
        // vertical travel from the painted bends and the jump trajectory.
        const grounded=name==='mirror'||name==='curtsy'
        const pulse=bell(n,.10,.24,.24,.38)+bell(n,.41,.54,.54,.7)
        const jump=name==='done'?29*pulse:name==='puddle'||name==='splash'?16*sin(2*r)**2:
          name==='balloon'?13*using*sin(r*.5)**2:name==='cheer-up'?13*using*sin(4*r)**2:p.jump
        y-=weight*(name==='eureka'?36*bell(n,.445,.54,.55,.65):min(30,jump))
        x=grounded?0:weight*max(-4,min(4,p.dx*.26))
        roll+=weight*max(-.035,min(.035,p.lean*(grounded?.07:.24)))
        if(name==='swing'){
          // The entire seat and passenger follow one pendulum arc.
          roll=.115*sin(2*r)*weight
          x=-255*sin(roll);y-=255*(1-cos(roll))
        }
      }
      const fixed=(name==='paint'||name==='work')&&!resting
      if(fixed){
        // Leave a brush length between the seated artist and the board.
        // The complete figure settles back as the knees bend.
        x=name==='paint'?-(isFish?22:id==='claude'?16:10)*bell(n,turns.profile,.26,.74,1-turns.profile):0
        y=-1+.14*sin(5*r);roll=.00055*sin(4*r)
      }
      const loc=(u,v)=>[160+x+.911*((u-160)*cos(roll)-(v-305)*sin(roll)),
        304+y+.911*((u-160)*sin(roll)+(v-305)*cos(roll))]
      c.save()
      c.lineJoin=c.lineCap='round'
      function paintExtra(){
        if(!extra.paint||!amount)return
        c.save();c.globalAlpha*=amount
        c.translate(160+.91*p.dx,304-.91*(305-m.neck-p.dy-p.breath-p.sit*(isFish?16:20)))
        c.scale(.91,.91);c.rotate(p.lean)
        extra.paint(c,{id,n,r,p,star,line,oval,circle,loc})
        c.restore()
      }
      if(extra.behind)paintExtra()
      c.save()
      c.translate(160+x,304+y)
      c.rotate(roll)
      c.scale(.911,.911)
      expose(c,frame)
      c.restore()
      if(fixed){
        // Only the foreground object is locked in room coordinates.
        // The artist, brush, hair and clothes remain a single exposure.
        const i=['gpt','claude','deepseek'].indexOf(id)
        const edge=name==='paint'?[
          [244,70,302,70,302,313,198,313,220,236,214,236],
          [248,62,313,62,313,313,203,313,219,239,214,239],
          [237,70,306,70,306,313,198,313,208,248,203,248]
        ][i]:[
          [80,199,151,199,174,246,99,250],
          [87,213,151,213,170,257,105,260],
          [92,207,164,207,183,249,111,251]
        ][i]
        const current=frame.k<.5?frame.a:frame.b
        c.save()
        // The lid belongs to the seated drawing while it is opening.
        // Only lock the stationary screen during the actual typing cycle.
        c.globalAlpha*=name==='paint'?bell(n,.045,.115,.885,.955):
          Number(current==='work'||current==='keyDown')
        const stand=name==='paint'?(id==='claude'?3:10):0
        c.translate(160+stand,304);c.scale(.911,.911);c.translate(-160,-305)
        c.beginPath()
        for(let j=0;j<edge.length;j+=2)c.lineTo(edge[j],edge[j+1])
        c.closePath();c.clip()
        c.drawImage(image,...spec[name].slice(0,4),0,0,320,320)
        c.restore()
      }
      if(amount>0){
        c.save()
        c.globalAlpha*=amount
        // Two small glints mark the change between empty and occupied
        // hands. The fingers and the prop stay opaque in both drawings.
        if(prop){
          const taking=n<.5
          const dt=(n-(taking?prop.appear:prop.vanish))*extra.seconds
          if(Math.abs(dt)<.21){
            const u=(taking?dt:-dt)/.36+.5
            const y=prop.height
            star(c,160+x-50-13*u,y-15*u,8*sin(PI*u),u*.48)
            star(c,160+x+49+10*u,y+8-22*u,6*sin(PI*(u-.08)),-u*.55)
          }
        }
        c.translate(160+.91*p.dx,304-.91*(305-m.neck-p.dy-p.breath))
        c.scale(.91,.91);c.rotate(p.lean)
        if(name==='wave'){
          const side=isFish?1:-1
          for(let i=0;i<3;i++){
            const u=loop(n*4+i*.13)
            star(c,side*(108+12*i+8*u),-14-14*i-8*u,p.twinkle*6*sin(u*PI),u*2)
          }
        }
        if(name==='think'||name==='ask'){
          const k=p.twinkle
          c.save();c.translate(113,-75-7*sin(3*r));c.rotate(.23+.13*cos(2*r));c.scale(k,k)
          if(name==='ask'){
            line(c,0,-15,0,6,12,'#fff3d3');line(c,0,-15,0,6,8,'#eca950')
            circle(c,0,19,5,'#eca950','#fff3d3',2)
          }else{
            circle(c,0,0,15,'#ffe488','#ab7246',2)
            line(c,-5,15,5,15,5,'#956853');line(c,-4,20,4,20,3.5,'#956853')
            line(c,-6,0,0,9,2,'#fffce9');line(c,6,0,0,9,2,'#fffce9')
            for(let i=0;i<5;i++){const a=PI+i*.78;line(c,21*cos(a),21*sin(a),28*cos(a),28*sin(a),3,'#eca94f')}
          }
          c.restore()
        }
        if(name==='done'||name==='dance'||name==='tea'){
          for(let i=0;i<6;i++){
            const u=loop(n*(name==='tea'?1:2)+i*.27),s=i%2?1:-1
            star(c,s*(99+i*5+9*sin(u*PI)),27-u*(90+6*i),using*p.twinkle*(i%3===1?12:7)*sin(u*PI),.65*u)
          }
        }
        if(name==='sleep'){
          for(let i=0;i<3;i++){
            const u=loop(n+i/3),a=sin(u*PI)
            c.save();c.globalAlpha*=a
            c.translate(82+41*u,-58-69*u);c.rotate(.14*sin(u*tau))
            const w=3+6*u
            for(const color of ['#fff7ea','#706685']){
              const thickness=color==='#706685'?2.35:5.75
              line(c,-w,-w,w,-w,thickness,color);line(c,w,-w,-w,w,thickness,color)
              line(c,-w,w,w,w,thickness,color)
            }
            c.restore()
          }
        }
        if(name==='special'&&isFish){
          // Soap films expand on the loop, detach and drift up before bursting.
          for(let i=0;i<4;i++){
            const u=(n-prop.start-i*.074)/(.43-.023*i)
            if(u<=0||u>=1) continue
            const v=ease(u/.85)
            const [loopX,loopY]=loc(153.5,169.5)
            const offsetX=(loopX-160)/.91-p.dx,offsetY=(loopY-304)/.91+305-m.neck-p.dy-p.breath
            const bx=offsetX*cos(p.lean)+offsetY*sin(p.lean)+(76+19*i)*v+9*sin(u*tau)+13*ease(u/.23)
            const by=offsetY*cos(p.lean)-offsetX*sin(p.lean)-(117-18*i)*v-6*sin(u*PI)
            const radius=(19-2.4*i)*ease(u/.29)
            if(radius<.15)continue
            c.save();c.globalAlpha*=ease(u/.11)*(1-ease((u-.88)/.12))
            if(u<.83){
              const g=c.createRadialGradient(bx-3,by-4,.1,bx,by,radius)
              g.addColorStop(0,'#a8d8ff35');g.addColorStop(.57,'#c6fff23c');g.addColorStop(.83,'#ffcada8c');g.addColorStop(1,'#91def9cc')
              circle(c,bx,by,radius,g,'#fffaff',1.55)
              oval(c,bx-radius*.39,by-radius*.49,radius*.3,radius*.14,'#fffeff',-.53)
              circle(c,bx+radius*.5,by+radius*.47,radius*.118,'#ffffffdc')
            }else for(let j=0;j<7;j++){
              const a=tau*j/7,len=radius*(1+4*(u-.82))
              circle(c,bx+len*cos(a),by+len*sin(a),1.9,'#fffaff')
            }
            c.restore()
          }
        }
        if(name==='special'&&!isFish){
          for(let i=0;i<4;i++){
            const u=loop(1*n+i/4),s=i%2?1:-1
            c.save();c.globalAlpha*=using*sin(PI*u)
            c.translate(s*(97+31*u)+10*sin(2*PI*u),-22-110*u)
            c.rotate(.23*sin(u*tau+i));c.scale(.65+.4*u,.65+.4*u)
            const color=['#df9486','#a68aca','#6dbdba','#efb450'][i]
            for(const tint of ['#fff4e1',color]){
              const w=tint===color?3.5:6.2
              line(c,0,0,0,-16,w,tint)
              line(c,0,-16,10,-13,w,tint)
              oval(c,-4,1,w+3,w+1,tint,-.42)
            }
            c.restore()
          }
        }
        c.restore()
      }
      if(!extra.behind)paintExtra()
      c.restore()
    }
    draw.bearing=bearing
    return draw
  }
  return {make}
})()
if(typeof module!=='undefined')module.exports={...PetRender,...require('./contacts.js')}
