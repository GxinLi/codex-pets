'use strict'
// Landmarks on the original 320px paintings. The first point of a hand
// is its centre of contact. The angle follows the fingers out of the cuff.
// Keep the painter's fingers, the spaces between them and the wrist shadow.
const PetCostume=(()=>{
  const {PI,atan2,sin,hypot,min,max}=Math
  const ramp=t=>min(1,max(0,t))
  const drawings={
    gpt:{
      chin:['think',172,166,-1.43,.78,[162,162,159,158,161,155,165,156,169,160,177,155,180,157,178,161,183,170,180,176,169,182,162,176]],
      open:['wave',81,161,PI,.68,[96,157,96,173,89,170,68,170,66,168,69,166,63,165,64,162,61,159,64,155,68,154,66,152,68,149,80,150,79,144,82,142,87,147]],
      rest:['idle',211,247,.86,.88,[203,243,212,240,218,238,224,246,225,253,222,254,215,250,211,247,209,253,206,252]],
      edge:['read',106,223,0,.72,[98,222,99,218,103,213,108,212,112,214,113,217,115,219,114,226,111,231,106,234,101,232,98,229]],
      pinch:['bake',119,194,0,.65,[106,199,109,190,114,184,120,182,125,184,126,187,128,190,128,199,124,202,118,205,112,207,106,205]],
      tap:['work',173,238,0,.68,[162,234,168,230,176,231,181,236,185,244,178,244,174,246,171,245,166,244,163,243]],
      sleeve:[209,241,1.19,46,18,[179,199,183,198,188,197,194,200,203,209,224,231,225,235,219,239,207,244,197,245,190,245,186,226]],
      tone:['#eee4eb','#dbcfdf','#bdaec2','#756779']
    },
    claude:{
      chin:['think',165,166,-1.33,.91,[157,171,157,164,160,159,169,156,173,159,174,169,165,177]],
      open:['wave',81,151,PI,.7,[95,150,94,155,89,161,70,160,68,158,69,155,66,154,66,148,69,142,72,140,83,141,84,136,88,135,92,145]],
      rest:['idle',204,235,.65,.78,[193,231,203,226,214,233,216,236,215,238,211,240,202,237,203,241,200,242,195,237]],
      edge:['read',97,217,0,.74,[89,214,91,209,95,207,101,208,103,211,106,214,105,222,102,225,96,226,91,223]],
      pinch:['bake',116,184,0,.65,[105,187,106,180,109,176,115,173,121,174,124,178,127,180,127,188,120,192,116,195,109,194]],
      tap:['work',168,239,0,.69,[156,244,157,238,161,233,168,232,176,234,180,240,179,244,169,248,164,247,158,246]],
      sleeve:[198,229,1.07,43,7.5,[172,191,181,189,185,197,193,203,203,210,205,214,204,218,202,222,205,224,204,226,191,233,189,231,189,228,182,228,176,225,174,221]],
      tone:['#f6e5dc','#e7cabb','#bc9282','#795446']
    },
    deepseek:{
      chin:['think',182,182,-1.6,.77,[174,186,176,178,176,170,179,167,182,169,183,175,189,177,193,184,188,192,182,195,175,192]],
      open:['dance',234,159,-.7,.7,[220,161,220,150,223,148,226,153,236,145,239,147,244,152,247,156,246,163,233,171,228,171]],
      rest:['idle',222,239,.78,1.01,[213,239,224,230,227,232,230,234,228,240,225,243,222,244,219,243,217,245]],
      edge:['read',108,235,0,.75,[100,233,102,228,107,225,114,228,116,233,116,239,113,244,107,244,103,241,101,238]],
      pinch:['bake',133,205,0,.68,[121,207,123,201,128,196,134,194,140,195,144,199,143,207,140,212,134,216,127,216,123,213]],
      tap:['work',179,238,0,.73,[169,237,172,231,176,228,183,229,189,234,189,241,187,242,182,242,178,243,173,242,169,240]],
      sleeve:[219,235,.94,42,9.8,[190,201,198,197,205,202,211,204,223,221,224,226,227,228,226,230,213,239,209,237,204,230,196,222,189,211]],
      tone:['#555673','#464964','#33364f','#27283b']
    }
  }
  function create(id,image,atlas,canvas){
    const drawing=drawings[id]
    function piece(c,key,points){
      c.beginPath();c.moveTo(points[0],points[1])
      for(let k=2;k<points.length;k+=2)c.lineTo(points[k],points[k+1])
      c.closePath()
      // Retain the shaded antialias fringe on contours inside the portrait.
      c.lineJoin='round';c.lineWidth=.85;c.strokeStyle=drawing.tone[3]+'62';c.stroke()
      c.clip()
      c.drawImage(image,...atlas[key].slice(0,4),0,0,320,320)
    }
    const palms={}
    for(const key of ['open','rest','edge','pinch','tap','chin']){
      const [pose,x,y,a,s,points]=drawing[key]
      const stamp=canvas(64,64),ctx=stamp.getContext('2d')
      ctx.translate(32,32);ctx.scale(s*2,s*2);ctx.rotate(-a);ctx.translate(-x,-y)
      piece(ctx,pose,points)
      palms[key]=stamp
    }
    function palm(c,key){
      c.drawImage(palms[key],0,0,64,64,-16,-16,32,32)
    }
    // The sleeve includes the complete painted hem. Fold only the cloth
    // between elbow and trim, leaving the last few pixels of lace intact.
    const [x,y,a,length,radius,points]=drawing.sleeve
    const cloth=canvas(128,96),ctx=cloth.getContext('2d')
    ctx.save();ctx.translate(108,48);ctx.scale(2,2);ctx.rotate(-a);ctx.translate(-x,-y)
    piece(ctx,'idle',points)
    // Feather the two long edges into the changing silhouette. Preserve
    // the last band where the embroidery and its shadow cross the wrist.
    ctx.globalCompositeOperation='destination-out'
    const feather=ctx.createLinearGradient(x-11*Math.cos(a),y-11*sin(a),x-4*Math.cos(a),y-4*sin(a))
    feather.addColorStop(0,'#000a');feather.addColorStop(1,'#0000')
    ctx.strokeStyle=feather;ctx.lineWidth=6;ctx.stroke()
    ctx.lineWidth=3;ctx.stroke()
    ctx.restore()
    const gradient=ctx.createLinearGradient(108-length*2,0,108-length*.8,0)
    gradient.addColorStop(0,'#0000');gradient.addColorStop(1,'#000')
    ctx.globalCompositeOperation='destination-in'
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,96)
    function forearm(c,d,side,drop,spread){
      const hem=8,stretch=(d+12-hem)/(length-hem)
      c.save()
      c.translate(d+1,drop);c.scale(1,side*spread/radius)
      c.drawImage(cloth,108-2*length,0,2*(length-hem),96,-d-12,-24,(length-hem)*stretch,48)
      c.drawImage(cloth,108-2*hem,0,2*(hem+10),96,-hem,-24,hem+10,48)
      c.restore()
    }
    function hand(c,g,side,holding,open,rollBy=0,chin=0){
      const dx=side*(g.gx-g.wx),dy=g.gy-g.wy,d=hypot(dx,dy)
      const angle=atan2(dy,dx),bias=max(-1.4,min(1,(g.gy-36)*.08))
      const roll=angle+.16*sin(bias-angle)+side*rollBy
      c.save();c.translate(g.gx,g.gy);c.scale(side,1)
      // A wrist only shows along the crease between the hand and the hem.
      c.rotate(angle)
      c.beginPath();c.roundRect(-d-.6,-4.8,d+2,9.6,3)
      const bridge=c.createLinearGradient(-d-1,0,0,0)
      bridge.addColorStop(0,'#c79f90');bridge.addColorStop(1,'#f7ded1')
      c.fillStyle=bridge;c.fill();c.strokeStyle='#754b4659';c.lineWidth=.9;c.stroke()
      c.rotate(roll-angle)
      if(holding){
        c.translate(-1,0);c.scale(.89,.9);palm(c,'edge')
      }else{
        const facing=ramp(d/4),relax=ramp((g.gy-34)/20)
        open=ramp((open-.38)/.24)*facing
        if(chin>0){
          c.save();c.globalAlpha*=chin;palm(c,'chin');c.restore()
          c.globalAlpha*=1-chin
        }
        if(open<1){
          c.save()
          c.scale(1-.18*open,1-.14*open)
          if(relax<1)palm(c,'edge')
          if(relax>0){c.globalAlpha*=relax;palm(c,'rest')}
          c.restore()
        }
        if(open>0){
          c.globalAlpha*=open;c.translate(-.4,0);c.scale(.7+.3*open,1);palm(c,'open')
        }
      }
      c.restore()
    }
    function fingers(c,g,side,kind,angle=0){
      c.save();c.translate(g.gx,g.gy)
      if(kind==='tap'||kind==='strum'){
        c.rotate(-.52);c.scale(.86,.91);palm(c,'tap')
      }else{
        c.rotate(angle);c.scale(-side,1)
        if(kind==='pinch')c.rotate(-.33)
        palm(c,kind)
      }
      c.restore()
    }
    return {hand,fingers,forearm,tone:drawing.tone,radius}
  }
  return {create}
})()
if(typeof module!=='undefined')module.exports=PetCostume
