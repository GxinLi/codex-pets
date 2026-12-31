'use strict'
const PetRender=(()=>{
  const {models,loop,ease,catalog,bell}=typeof module==='undefined'?PetMotion:require('./motion.js')
  const turns=typeof module==='undefined'?PetTurns:require('./turns.js')
  const cels=typeof module==='undefined'?PetCels:require('./cels.js')
  const atlas=typeof module==='undefined'?PetAtlas:require('./atlas.js')
  const palette=typeof module==='undefined'?PetPalette:require('./palette.js')
  const stories=typeof module==='undefined'?PetScenes:require('./scenes.js')
  const {cos,sin,min,max,PI}=Math,tau=2*PI
  const widerActing=new Set(['detective','bubbles-practice','eureka','splash','follow'])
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

  // Effects live in stage coordinates. Only points of contact move with
  // the drawing, so the comet can leave the palm and the leaves can fall.
  function accents(c,name,n,loc,frame){
    const fade=bell(n,.06,.17,.82,.94)
    if(!fade)return
    c.save()
    c.globalAlpha*=fade
    // Follow the hand continuously, including between the painted poses.
    // The prop keeps its own momentum after letting go.
    function grip(points){
      if(frame.hand)return frame.hand
      const a=points[frame.a]||points.rest,b=points[frame.b]||points.rest
      const k=frame.k
      return loc(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k)
    }
    function polygon(color,...coords){
      c.beginPath()
      for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
      c.closePath();c.fillStyle=color;c.fill()
      c.strokeStyle='#775668';c.lineWidth=1.5;c.stroke()
    }
    if(name==='kite'||name==='pendulum'){
      const kite=name==='kite'
      const [x,y]=grip(kite?{rest:[212,189],hello:[226,158],waveOut:[251,160]}:
        {rest:[194,175],hello:[213,160],waveOut:[238,161]})
      const lift=bell(n,.145,.34,.69,.845)
      if(kite){
        const u=min(1,max(0,(n-.15)/.7))
        const wind=sin(tau*u-.6)
        const kx=x+lift*(22+19*wind),ky=y-lift*(107+12*cos(u*8))
        c.globalAlpha*=ease(lift*3)
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+34*lift,(ky+y)/2+12,kx,ky)
        c.lineWidth=2;c.strokeStyle='#885265';c.stroke()
        c.translate(kx,ky);c.rotate(wind*.25);c.scale(lift,lift)
        let px=0,py=28
        for(let j=1;j<=12;j++){
          const dx=sin(j*.47-14*n)*j*1.3,dy=28+3.3*j
          line(c,px,py,dx,dy,2,'#d25264')
          if(j%4===0)polygon('#ffd470',dx-6,dy-3,dx+6,dy+3,dx+6,dy-3,dx-6,dy+3)
          px=dx;py=dy
        }
        const silk=c.createLinearGradient(-24,-20,24,28)
        silk.addColorStop(0,'#fdf0fd');silk.addColorStop(.42,'#c09be6');silk.addColorStop(1,'#8763b0')
        polygon(silk,0,-25,23,-4,0,29,-23,-4)
        const trim=c.createLinearGradient(-18,-12,19,14)
        trim.addColorStop(0,'#ffe5b4');trim.addColorStop(.56,'#f8aa6e');trim.addColorStop(1,'#d27e85')
        polygon(trim,0,-25,0,0,-23,-4)
        polygon(trim,0,0,23,-4,0,29)
        line(c,-20,-4,17,-4,1.1,'#fff4e0b0')
        line(c,0,-22,0,25,1,'#fff9ebcd')
        star(c,0,0,8,0,4,'#fffbc3')
      }else{
        const time=max(0,n-.205)*10
        const a=.54*Math.exp(-.31*time)*sin(3.76*time)*lift
        c.translate(x,y);c.rotate(a);c.scale(lift,lift)
        line(c,0,0,0,65,3.7,'#875136')
        for(let j=1;j<10;j++)circle(c,0,j*6,2,'#ffd179')
        circle(c,0,62,6,'#fcd880','#865034',2)
        circle(c,0,85,22,'#d79545','#865034',2.2)
        circle(c,0,85,17.5,'#fff5dc','#ffdf8a',2)
        for(let j=0;j<12;j++)circle(c,14*sin(j*PI/6),85+14*cos(j*PI/6),j%3?1:1.8,'#a56839')
        line(c,0,85,-6,80,2.5,'#704843')
        line(c,0,85,11*sin(time),85-11*cos(time),2.2,'#704843')
        circle(c,0,85,2.5,'#ce6246')
      }
    }else if(name==='lantern'){
      const fly=ease((n-.46)/.46),appear=ease((n-.14)/.17)
      const [x,y]=(n>.46?frame.release:frame.hand)||loc(160,184)
      c.translate(x+94*fly+7*sin(fly*tau),y-5-120*fly)
      c.rotate(.085*sin(n*16));c.scale(appear,appear)
      const glow=c.createRadialGradient(0,1,1,0,0,49)
      glow.addColorStop(0,'#ffdc77bb');glow.addColorStop(1,'#ffd95e00')
      circle(c,0,0,49,glow)
      oval(c,0,0,22,26,'#a85b60')
      const paper=c.createRadialGradient(-3,-6,2,0,0,26)
      paper.addColorStop(0,'#fff3b4');paper.addColorStop(.61,'#ffc978');paper.addColorStop(1,'#df8656')
      oval(c,0,0,20,24,paper)
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(side*6,-22);c.quadraticCurveTo(side*20,0,side*7,22)
        c.lineWidth=1.3;c.strokeStyle='#c56f559e';c.stroke()
      }
      for(const s of [-1,1])line(c,-11,s*23,11,s*23,5,'#9f5051')
      star(c,0,0,13,0,5,'#fffde4')
      line(c,0,25,0,36,2.5,'#ac5365')
      for(const s of [-1,0,1])line(c,0,34,s*4,44,2.4,'#e5655b')
    }else if(name==='rainbow'){
      const u=ease((n-.17)/.37)
      if(u>0){
        for(const [j,color] of ['#ed8991','#ffb876','#f6df78','#8bdab3','#91c6f4','#baa2ee'].entries()){
          c.beginPath();c.arc(160,160,145-j*5,-PI*u,0)
          c.strokeStyle=color;c.lineWidth=5.5;c.stroke()
        }
        for(const x of [21,299]){
          c.save();c.translate(x,160)
          const scale=x<160?ease((u-.86)/.14):ease(u/.15)
          c.scale(scale,scale)
          for(const dx of [-8,8,0])circle(c,dx,dx?0:-5,dx?9:11,'#fffaff')
          c.restore()
        }
        star(c,160+131*cos(PI*u),160-131*sin(PI*u),11,u*3,4,'#fffedb')
      }
    }else if(name==='camellia'){
      const open=ease((n-.25)/.28),rise=ease((n-.6)/.28)
      const [x,y]=grip({rest:[157,179],palms:[107,177],idea:[113,181]})
      c.translate((1-rise)*x+rise*62-18*open,y-3-rise*96)
      c.rotate(.13*sin(12*n)-rise*.6)
      const size=bell(n,.21,.36,.72,.88)
      c.scale(size,size)
      for(const s of [-1,1]){
        oval(c,15*s,1,17,7,'#50826c',-.4*s)
        line(c,0,6,s*26,-4,1.6,'#a6d580')
      }
      for(let j=0;j<2;j++)for(let i=0;i<7;i++){
        const a=i*tau/7+j*.43,d=(j?8:14)*open
        oval(c,d*sin(a),-13+d*cos(a),j?7:10,12,j?'#ffaaa6':'#d54a60',-a)
      }
      circle(c,0,-13,6*open,'#ffd766')
      for(let i=0;i<6;i++)circle(c,open*5*cos(i),-13+open*5*sin(i),1.7*open,'#fff1a3')
    }else if(name==='paper-crane'){
      const flight=ease((n-.43)/.47)
      const [x,y]=(n>.43?frame.release:frame.hand)||loc(153,181)
      c.translate(x+170*flight,y-6-106*flight-19*sin(flight*PI)+6*sin(n*54)*flight)
      c.rotate(-.30+.39*flight+.12*sin(16*n))
      const size=bell(n,.13,.29,.81,.96)
      c.scale(size,size)
      const wing=.20+(.5+.3*cos((n-.43)*tau*8))*ease(flight*6)
      polygon('#f4ae7c',-6,2,11,-11-21*wing,9,6)
      polygon('#fff2d5',-29,-15,-9,0,11,2,4,12,-7,10)
      polygon('#ffc484',3,9,17,-18,23,-18,10,6)
      polygon('#f6a466',17,-18,24,-18,31,-10,22,-13)
      polygon('#fffdf1',-6,5,-19,14-45*wing,8,5)
      line(c,-6,5,6,5,1.1,'#c9897299')
      line(c,-17,13-45*wing,-6,5,1.1,'#c9897299')
    }else if(name==='catch-comet'){
      const [palmX,palmY]=loc(160,174)
      const at=t=>{
        const fall=ease((t-.075)/.40),rise=ease((t-.56)/.34)
        return [palmX-126*(1-fall*fall)+123*(2-rise)*rise,
          palmY-119*(1-fall)**2-144*rise*rise]
      }
      for(let j=10;j>=0;j--){
        const [x,y]=at(n-j*.008)
        if(j)circle(c,x,y,(11-j)*.85,'#ffc55855')
        else{
          circle(c,x,y,21,'#fff5ad60')
          star(c,x,y,16+2*sin(20*n),5*n,5,'#ffbd3e')
          star(c,x-3,y-4,4,0,4,'white')
        }
      }
      const burst=bell(n,.43,.50,.54,.69)
      for(let j=0;j<7;j++){
        const a=j*tau/7,d=21+30*ease((n-.44)/.23)
        star(c,palmX+d*cos(a),palmY+d*sin(a),burst*6,a)
      }
    }else if(name==='star-map'||name==='moon-phase'){
      const moon=name==='moon-phase'
      const points=moon?[[41,89],[86,41],[151,23],[224,35],[273,81]]:
        [[35,123],[52,55],[102,71],[135,24],[196,34],[223,71],[278,57],[286,129]]
      for(const [i,[x,y]] of points.entries()){
        const k=ease((n-.13-i*.46/points.length)/.089)
        if(!k)break
        if(i&&!moon){
          const [a,b]=points[i-1]
          line(c,a,b,a+(x-a)*k,b+(y-b)*k,4,'#fffaf0')
          line(c,a,b,a+(x-a)*k,b+(y-b)*k,1.8,'#b394e1')
        }
        if(!moon)star(c,x,y,k*(9+2*sin(22*n+i)),n+i,4,i%2?'#a789e6':'#ffc457')
        else{
          c.save()
          circle(c,x,y,13*k,'#73557c','#fff2ca',2)
          c.clip()
          const edge=cos(i*PI/2)
          c.beginPath()
          for(let j=0;j<=32;j++){
            const a=PI*j/32
            c.lineTo(x+(i>2?-1:1)*13*k*sin(a),y-13*k*cos(a))
          }
          for(let j=32;j>=0;j--){
            const a=PI*j/32
            c.lineTo(x+(i>2?-1:1)*13*k*edge*sin(a),y-13*k*cos(a))
          }
          c.fillStyle='#ffe291';c.fill()
          c.restore()
          star(c,x+12,y-12,4+2*cos(i-18*n),0)
        }
      }
    }else if(name==='cloud-spin'){
      for(let j=0;j<7;j++){
        const t=n*tau*1.5+j*tau/7,x=160+105*cos(t),y=275+13*sin(t)
        const k=bell(n,.12,.29,.64,.82)*(.77+.22*sin(t))
        for(const [dx,dy,r] of [[-20,0,13],[20,0,14],[0,-7,21]])
          circle(c,x+dx*k,y+dy*k,r*k,'#eefaffde','#b4e5fb',1.4*k)
        star(c,x+20,y-33-13*cos(2*t),8*k,n+j)
      }
    }else if(name==='leaf-waltz'){
      for(let i=0;i<13;i++){
        const t=loop(n*1.4+i*.618),a=t*tau+i*2
        const x=160+(104+21*cos(i))*sin(a),y=23+t*266
        c.save();c.translate(x,y);c.rotate(2*a)
        c.globalAlpha*=sin(PI*t)
        c.scale(.6+.45*cos(a),1)
        oval(c,0,0,8,15,i%2?'#f0b442':'#de7843')
        line(c,0,-11,0,17,1.8,'#ffedb1')
        c.restore()
      }
    }else if(name==='moth'){
      const rest=bell(n,.23,.52,.62,.83),u=ease((n-.09)/.44),v=ease((n-.62)/.3)
      const [x,y]=loc(228,136)
      c.translate(40*(1-u)+x*u+51*v,48*(1-u)+y*u-109*v+13*sin(27*n)*(1-rest))
      c.rotate(.45*sin(18*n)*(1-rest)-.27)
      const wings=.63+(.34-.20*rest)*cos(n*79-11*rest)
      for(const sign of [-1,1]){
        c.save();c.scale(sign*wings,1)
        oval(c,12,-9,10,16,'#48558b',.8);oval(c,11,6,10,9,'#48558b')
        oval(c,12,-9,7.5,12.5,'#9fdef1',.8);oval(c,11,6,7.5,6.5,'#b59be5')
        circle(c,17,-12,3,'#fffde5')
        c.restore()
      }
      line(c,0,-8,0,9,4,'#443751')
    }else if(name==='juggle'){
      for(let j=0;j<3;j++){
        const t=loop(2*n+j/3),u=t*2%1,side=t<.5?1:-1
        const x=160+side*79*(2*u-1),y=175-144*4*u*(1-u)
        circle(c,x,y,12,['#69b4ee','#ffc068','#fb91a3'][j],'white',2)
        circle(c,x-4,y-4,3,'#fffefa')
      }
    }else if(name==='filing'){
      for(let j=0;j<4;j++){
        const u=ease((n-.12-.135*j)/.235)
        c.save();c.translate(78+164*u,223-j*4-51*sin(PI*u));c.rotate(-.13+.26*u)
        c.fillStyle='#fffcf6';c.strokeStyle='#7994c3';c.lineWidth=2
        c.fillRect(-22,-17,44,34);c.strokeRect(-22,-17,44,34)
        for(let i=-1;i<=1;i++)line(c,-13,i*7,10,i*7,2,'#9dbdeb')
        c.restore()
      }
    }else if(name==='pace'){
      for(let j=0;j<3;j++)circle(c,126+34*j,25+4*sin(20*n-j),6,'#87cdff','#fff',2.4)
    }
    c.restore()
  }
  // Exactly one call paints the character. All bearings, blinks and frontal
  // gestures use the same camera, handedness and contact line.
  function make(id,image,film,tween,pivots){
    const paint=palette.painter(id,image)
    const spec=atlas[id],m=models[id],isFish=id==='deepseek'
    const {tile,columns,key,links}=cels.layout(id,spec)
    const sourceTile=film.width?film.width/columns:tile
    let pivotLayer
    const reverseArt=!!pivots&&isFish
    function cel(c,name,px,py){
      if(pivots&&name==='idle'){
        // Return to the same forward-facing model used by the original
        // takes. Undo the custom atlas's stage scale around its foot line.
        const side=320/.911
        return c.drawImage(pivots,0,0,320,320,px+160-side/2,py+305-304/.911,side,side)
      }
      c.save()
      if(reverseArt){
        // Match the side of the native whale tail without reflecting
        // lettering or effects on the desktop stage.
        c.translate(2*px+320,0);c.scale(-1,1)
      }
      if(spec[name])paint(c,image,...spec[name].slice(0,4),px,py,320,320)
      else{
        const slot=typeof name==='number'?name:key[name]
        if(slot===undefined)throw Error('Missing full drawing for '+id+'/'+name)
        paint(c,film,(slot%columns)*sourceTile,Math.floor(slot/columns)*sourceTile,sourceTile,sourceTile,px,py,320,320)
      }
      c.restore()
    }
    function expose(c,{a,b,k,angle,direct}){
      if(a===b||k<=0||k>=1)return cel(c,k<.5?a:b,-160,-305)
      const reverse=a>b,link=links[reverse?b+'~'+a:a+'~'+b]
      if(!link&&!direct)throw Error('Missing in-betweens for '+id+'/'+a+' to '+b)
      const [start,count]=direct?[0,0]:link
      const at=j=>j===0?a:j>count?b:start+(reverse?count-j:j-1)
      const t=k*(count+1),i=Math.floor(t)
      // Interpolate only adjacent drawings. A real prop appearing in an
      // empty hand is a cut, never a translucent version of the object.
      if(tween&&t-i>.001&&t-i<.999){
        const contact=!count&&cels.grip(a)!==cels.grip(b)
        c.drawImage(tween(cel,at(i),at(i+1),t-i,contact,angle!==undefined),-160,-305,320,320)
      }else if(direct&&!tween){
        for(const [key,weight] of [[a,1-k],[b,k]]){
          c.save();c.globalAlpha*=weight;cel(c,key,-160,-305);c.restore()
        }
      }else cel(c,at(Math.round(t)),-160,-305)
    }
    function bearing(c,angle){
      c.save()
      c.translate(160,303);c.scale(.911,.911)
      expose(c,turns.exposure('',0,reverseArt?-angle:angle,id))
      c.restore()
    }
    function pivotFrame(c,p,name,amount){
      const n=p.phase,path=turns.paths[name],angle=turns.heading(id,name,n)
      const yaw=Math.abs(((angle+180)%360+360)%360-180)
      const arc=Math.round(turns.reference(angle))
      // Join to the original forward-facing approach when a turn starts,
      // passes the front, or reverses. This keeps the face within one take.
      const approach=ease(n/(path[0][0]/100))
      const settle=ease((1-n)/.18)
      const rest=29*approach*settle
      const u=ease(yaw/12)*ease(amount)
      const loc=(x,y)=>[x,y]
      decorate(c,id,p,name,amount,{},loc,()=>{
        if(!pivotLayer){
          const tile=typeof module==='undefined'?document.createElement('canvas'):require('@napi-rs/canvas').createCanvas(320,320)
          tile.width=tile.height=320
          pivotLayer=tile.getContext('2d')
        }
        const layer=pivotLayer
        layer.clearRect(0,0,320,320)
        layer.globalCompositeOperation='lighter'
        function exposure(v,weight){
          const first=Math.floor(v),f=v-first
          for(const [index,opacity] of [[first,weight*(1-f)],[first+1,weight*f]]){
            if(!opacity)continue
            layer.globalAlpha=opacity
            layer.drawImage(pivots,(index%turns.referenceColumns)*320,Math.floor(index/turns.referenceColumns)*320,
              320,320,0,0,320,320)
          }
        }
        exposure(rest,1-u)
        exposure(arc,u)
        c.save()
        c.translate(160+.48*p.dx*amount,304-(1+.57*p.breath)*(1-amount))
        c.rotate((.009-.005*u)*p.breath*amount)
        c.drawImage(layer.canvas,-160,-304)
        c.restore()
      })
    }
    function draw(c,p,name,amount=1){
      if(pivots&&amount>0&&turns.referenceFor(id,name))return pivotFrame(c,p,name,amount)
      const n=p.phase,r=n*tau
      let view=amount>0&&turns.frame(id,name,p,amount)
      if(reverseArt&&view&&!view.rest){
        const bearing=(name==='paint'?1:-1)*view.angle,yaw=Math.abs(bearing)
        if((name==='walk'||name==='paint')&&yaw<22.5){
          // Blend the original rest frame into the first quarter view
          // before exposing the custom walking or painting profile.
          view={...view,a:'idle',b:bearing>0?'right22':'left22',k:ease(yaw/22.5),direct:true}
        }else if(name!=='paint')view={...view,...turns.exposure(name,n,bearing,id)}
      }
      const extra=catalog[name]
      const resting=amount===0||view?.rest
      // Match the quiet look-around in the 10 s reference take. Use the
      // character's own quarter views so the far cheek and hair turn too.
      let glance=0
      if(name==='idle'&&!isFish){
        const dragon=id==='gpt'
        glance=dragon ? -26*bell(n,.232,.358,.412,.505)+22*bell(n,.51,.612,.657,.748)
          : 19*bell(n,.29,.40,.47,.555)-24*bell(n,.56,.653,.702,.796)
        const t=dragon?n:n-.063
        p={...p,lid:bell(t,.164,.179,.188,.208)+bell(t,.761,.777,.786,.807),
          breath:p.breath+bell(n,0,.1,.9,1)*(2.1*sin(3*r)+.65*sin(5*r)-p.breath)}
      }
      let drawingPose=p
      if(reverseArt&&name==='read'){
        const edge=min(n,1-n),u=edge/.10
        if(u<1){
          // Sit down and rise from the native pose over several exposures.
          // The curve joins the book's original timeline at unit speed.
          const t=.10*u*u*(2-u)
          drawingPose={...p,phase:n<.5?t:1-t}
        }
      }
      const frame=resting?{a:'idle',b:'idle',k:0}:glance?turns.exposure(name,n,glance,id):view||cels.sample(id,name,drawingPose)
      const prop=cels.handoffs[id][name]
      const using=prop?bell(n,prop.start-.035,prop.start+.035,prop.end-.035,prop.end+.035):1
      const envelope=bell(n,0,.115,.885,1)
      const weight=resting?0:envelope
      let x=0,y=-1-.57*p.breath,roll=.0035*sin(r)
      if(view&&!view.rest&&(name==='walk'||name==='paint')){
        x=view.x;y=view.y;roll=view.roll
      }else if(!resting){
        // Weight changes are a single rotation around the support, with
        // vertical travel from the painted bends and the jump trajectory.
        const grounded=name==='mirror'||name==='curtsy'
        const pulse=bell(n,.10,.24,.24,.38)+bell(n,.41,.54,.54,.7)
        const jump=name==='done'?29*pulse:name==='puddle'||name==='splash'?16*sin(2*r)**2:
          name==='balloon'?13*using*sin(r*.5)**2:name==='cheer-up'?13*using*sin(4*r)**2:p.jump
        y-=weight*(name==='eureka'?36*bell(n,.445,.54,.55,.65):min(30,jump))
        const active=widerActing.has(name)
        const slide=active?7:4,angle=active?.06:.035
        const lean=grounded?.07:active?.40:.24
        x=grounded?0:weight*max(-slide,min(slide,p.dx*(active?.45:.26)))
        roll+=weight*max(-angle,min(angle,p.lean*lean))
        if(glance){
          const transfer=glance/26
          x+=1.9*transfer
          y+=1.5*transfer*transfer
          roll+=.012*transfer
        }
        if(name==='swing'){
          // The entire seat and passenger follow one pendulum arc.
          roll=.115*sin(2*r)*weight
          x=-255*sin(roll);y-=255*(1-cos(roll))
        }
        if(view){
          // Recover the frontal balance over the final part of a turn.
          // Switching support axes in one frame displaced the head by up
          // to nine source pixels even when the angle was already zero.
          const pivot=ease(Math.abs(view.angle)/22.5)
          x+=(view.x-x)*pivot
          y+=(view.y-y)*pivot
          roll+=(view.roll-roll)*pivot
        }
      }
      const fixed=(name==='paint'||name==='work')&&!resting
      if(fixed){
        // Settle into the stationary screen/easel without snapping off
        // the breathing and balance clocks on the first and last frames.
        const lock=bell(n,0,.12,.88,1)
        const seat=name==='paint'?-(isFish?22:id==='claude'?16:10)*
          bell(n,turns.profile,.26,.74,1-turns.profile):0
        x+=(seat-x)*lock
        y+=(-1+.14*sin(5*r)-y)*lock
        roll+=(.00055*sin(4*r)-roll)*lock
        if(name==='work'&&!isFish){
          // Settle into a typing burst, lift the head to read, then
          // return to the keys. Only the artist moves behind the lid.
          const typing=bell(n,.235,.33,.72,.772)
          const read=id==='gpt'?bell(n,.408,.491,.524,.615):bell(n,.36,.437,.472,.55)
          y+=typing*(1.15-3.0*read+.38*sin(6*r))
          roll+=typing*((id==='gpt'?-.012:.011)*(1-1.7*read)+.004*sin(4*r))
        }
      }
      // Reflect the seated artist and the approach together. A turn to
      // the right before facing the now left-hand easel would snap at the cut.
      if(reverseArt&&name==='paint'){
        x=-x
        roll=-roll
      }
      const loc=(u,v)=>{
        const dx=(reverseArt?160-u:u-160)*.911,dy=(v-305)*.911
        return [160+x+dx*cos(roll)-dy*sin(roll),304+y+dx*sin(roll)+dy*cos(roll)]
      }
      decorate(c,id,p,name,amount,frame,loc,figure,prop,using,x)
      function figure(){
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
          c.translate(160+(reverseArt?-stand:stand),304);c.scale(reverseArt?-.911:.911,.911);c.translate(-160,-305)
          c.beginPath()
          for(let j=0;j<edge.length;j+=2)c.lineTo(edge[j],edge[j+1])
          c.closePath();c.clip()
          paint(c,image,...spec[name].slice(0,4),0,0,320,320)
          c.restore()
        }
      }
    }
    draw.bearing=bearing
    return draw
  }
  // The scene effects are independent of how the character was drawn.
  function decorate(c,id,p,name,amount,frame,loc,figure,prop=null,using=1,x=0){
    const n=p.phase,r=tau*n,m=models[id],extra=catalog[name],isFish=id==='deepseek'
    c.save()
    c.lineJoin=c.lineCap='round'
    function story(behind){
      if(!amount)return
      c.save();c.globalAlpha*=amount
      stories.draw(c,id,name,n,loc,behind)
      c.restore()
    }
    function paintExtra(){
      if(!extra.paint||!amount)return
      c.save();c.globalAlpha*=amount
      c.translate(160+.91*p.dx,304-.91*(305-m.neck-p.dy-p.breath-p.sit*(isFish?16:20)))
      c.scale(.91,.91);c.rotate(p.lean)
      extra.paint(c,{id,n,r,p,star,line,oval,circle,loc})
      c.restore()
    }
    if(extra.behind)paintExtra()
    story(true)
    figure()
    story(false)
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
      if(name==='dance'||name==='tea'){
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
    if(extra.owner&&amount)accents(c,name,n,loc,frame)
    c.restore()
  }
  return {make,decorate}
})()
if(typeof module!=='undefined')module.exports={...PetRender,...require('./contacts.js')}
