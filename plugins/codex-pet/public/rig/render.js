'use strict'
// The painter's reference pose determines the silhouette, contacts and grip.
// Keep each painted layer intact. Effects attach to the same rigid frames.
const PetRender=(()=>{
  const {models,loop,ease,catalog,bell}=typeof module==='undefined'?PetMotion:require('./motion.js')
  const skin=typeof module==='undefined'?PetSkin:require('./skin.js')
  const atlas=typeof module==='undefined'?PetAtlas:require('./atlas.js')
  const {cos,sin,min,max,PI,atan2,hypot,abs}=Math,tau=2*PI
  const {ramp}=skin
  const canvas=(width=320,height=320)=>typeof module==='undefined'?Object.assign(document.createElement('canvas'),{width,height}):
    require('@napi-rs/canvas').createCanvas(width,height)
  const poses={
    wave:'wave',work:'work',think:'think',ask:'ask',done:'jump',sleep:'sleep',walk:'walk',
    tea:'tea',ramen:'ramen',special:'special',dance:'dance',stretch:'dance',bow:'pray',
    read:'read',bake:'bake',kitten:'kitten',paint:'paint',music:'clap',balance:'kick',
    wish:'pray',puddle:'puddle',sneeze:'ask',peek:'ask',snow:'pray',fireflies:'pray',
    butterfly:'think',balloon:'balloon',garden:'garden',swing:'swing',plane:'ask',petals:'clap'
  }
  const fixture={
    // Screen quadrilateral, visible (near) typing hand
    work:[[80,199,151,252,173,238],[87,214,149,260,170,241],[92,207,160,253,181,235]],
    // Hinge between the pages, distance to the paper crest, crest Y,
    // outside edge of a cover, and foot of the spine.
    book:[[162,208,50,185,64,263],[159,205,54,178,68,261],[168,216,50,191,66,266]],
    whisk:[[118,195,145,229,158,230],[116,186,147,226,160,226],[133,205,158,234,166,234]],
    cat:[[141,193,157,220,135,251],[133,199,155,226,174,258],[146,212,170,234,148,253]],
    // Hand, shaft crossing the edge, slope of the front rail in screen space
    brush:[[201,175,226,166,.17],[202,177,229,167,.20],[191,200,214,191,.14]],
    // Chopstick hand, strands, bowl, lips, outside end of chopsticks.
    ramen:[[109,191,146,185,151,222,152,176,68],[103,190,145,189,148,235,151,171,76],[126,207,164,201,163,235,160,181,103]],
    // Lip centre, hole in the lid, free straw tip, grip, diameter.
    tea:[[157.7,156.2,157.3,189.4,157.5,162.1,206,6.2],
         [150,152.5,146.8,181.5,148.2,161,202,5.8],
         [164.8,162.6,165.8,189.6,165.6,172,216,5.6]],
    wave:[[80,160,-1],[79,151,-1],[229,181,1]],
    // Fixed hand on the string, centre of the balloon.
    string:[[201,193,239,64],[209,186,246,61],[206,198,236,64]],
    // Handle, spout and the root of the sprout.
    water:[[186,213,242,239,266,270],[177,204,241,225,266,265],[183,215,231,234,259,270]],
    // Raised rain boot and the grounded one.
    boots:[[112,264,165,286],[129,257,167,287],[156,266,190,288]],
    clap:[[170,167],[152,159],[170,183]]
  }
// Polygons follow the original seams, hems and occlusion boundaries in
  // each 320px drawing. A grip and the object in it share one transform.
  function bind(r){
    const {role:i,key}=r
    const pick=(...options)=>options[i]
    const add=(label,x,y,poly,motion,fixed=false,clear=false,hem=320)=>
      r.parts.push({label,x,y,poly,motion,fixed,clear,hem})
    const still=()=>[0,0,0]
    if(key==='work'){
      add('laptop',0,0,pick(
        [78,198,152,198,167,244,189,245,190,250,166,255,93,254],
        [85,213,150,213,161,248,184,248,184,253,162,264,100,262],
        [90,206,160,206,170,242,195,242,195,248,171,256,103,254]
      ),still,true)
      const [,,,,hx,hy]=fixture.work[i]
      add('fingers',hx+13,hy-6,pick(
        [162,234,170,229,181,229,185,236,184,244,165,245],
        [157,238,162,232,175,230,183,234,183,245,178,249,159,249],
        [167,232,173,226,185,225,194,230,193,241,181,244,169,244]
      ),(p,t)=>{
        const tap=p.beat*(.5-.5*cos(12*t+.45*sin(4*t)))
        return [1.2*sin(3*t)*p.beat,-3.2*tap,.1*tap]
      })
    }
    if(key==='read'){
      const [x,y,d,top,w,b]=fixture.book[i]
      add('book',x,y,[x-w-1,top+6,x-d,top-2,x-18,top+6,x,y-4,x+18,top+6,x+d,top-2,x+w+1,top+6,
        x+w-2,y+1,x+w+7,y+10,x+w+6,y+24,x+w,y+30,x+w-6,y+29,x+w-10,b-13,
        x+7,b+1,x-7,b+1,x-w+10,b-13,x-w+5,y+28,x-w,y+29,x-w-7,y+24,x-w-7,y+8,x-w+2,y],
        (p,t)=>[.6*sin(t),-2.4*p.beat-.75*sin(2*t),.016*sin(2*t-.68)])
    }
    if(key==='tea'){
      const [,,x,y,,,g]=fixture.tea[i],a=pick(20,21,21),b=pick(25,29,32)
      add('cup',x,g,[x-a,y-4,x-11,y-8,x+10,y-8,x+a,y-4,x+a,g-6,x+b,g-4,x+b,g+10,
        x+a,g+14,x+15,g+14,x+14,g+26,x-15,g+26,x-16,g+14,x-b,g+13,x-b,g-4,x-a,g-8],
        (p,t)=>[.7*sin(t)*(1-p.straw),-3.8*p.straw+.55*sin(t*3),.012*sin(t)])
    }
    if(key==='paint'){
      add('easel',0,0,pick(
        [233,70,302,70,302,313,198,313,220,236,209,236],
        [245,62,313,62,313,313,203,313,219,239,210,239],
        [233,70,306,70,306,313,198,313,208,248,199,248]
      ),still,true,true)
      add('arm',pick(162,156,157),pick(217,211,221),pick(
        [160,201,175,185,187,182,192,165,203,160,216,163,214,181,201,191,204,212,198,241,168,254,128,254,136,228],
        [120,207,137,199,165,205,183,191,189,170,203,162,219,165,216,187,205,197,201,214,189,230,171,234,146,223],
        [131,207,156,206,174,207,181,191,191,186,204,187,203,207,194,217,188,226,159,238,141,228]
      ),(p,t)=>{
        const angle=.115*sin(3*t+.32*sin(t))+.036*sin(7*t+.8)
        return [-pick(40,32,23)*angle-4*p.beat,1.1*sin(2*t),angle]
      })
    }
    if(key==='special'&&i===0){
      add('bow',128,193,[112,189,120,182,131,180,141,183,147,191,143,201,121,213,107,214,102,225,90,218,98,202],(p,t)=>{
        const travel=8.7*sin(3*t+.3*sin(t))
        return [travel*.873,-travel*.488,0]
      })
    }
    if(key==='special'&&i===1){
      add('baton',99,169,[49,100,57,100,82,142,91,146,97,155,96,163,106,169,99,182,85,174,70,166,70,150,75,145],
        (p,t)=>[0,1.35*sin(4*t),.118*cos(4*t)+.045*sin(2*t)])
    }
    if(key==='bake'){
      const [x,y]=fixture.whisk[i]
      add('whisk',x-6,y+3,pick(
        [101,174,113,168,124,181,130,185,131,201,134,209,126,213,122,207,108,210,102,197,109,182],
        [101,164,114,159,123,173,128,184,132,201,122,205,117,199,104,198,100,184,106,174],
        [117,186,126,180,138,192,145,200,151,213,140,218,137,217,122,220,115,214,119,198,124,197]
      ),(p,t)=>{
        const a=5*t+p.stick,k=p.beat
        return [2.4*sin(a)*k,-1.3+1.9*cos(a)*k,-.085*sin(a)*k]
      })
    }
    if(key==='kitten'){
      const [x,y]=fixture.cat[i]
      add('pat',x-16,y+6,pick(
        [124,193,132,183,145,180,157,185,158,196,148,198,138,203,124,205],
        [115,196,124,188,134,188,149,195,149,205,137,211,124,209,115,207],
        [129,214,134,204,148,199,161,204,161,213,149,222,133,222]
      ),(p,t)=>[4.7*sin(3*t-.4)*(1-p.beat),-1.8+1.6*cos(3*t-.4),.056*sin(3*t)*(1-p.beat)])
    }
    if(key==='ramen'){
      add('sticks',pick(106,105,127),pick(198,194,212),pick(
        [66,174,98,178,116,177,122,181,154,183,156,192,118,191,116,201,102,205,96,197,95,186,67,184],
        [75,180,94,181,106,178,116,184,154,188,154,198,114,195,107,204,95,200,91,192,74,190],
        [103,194,117,194,125,191,138,195,169,198,169,207,137,205,133,219,119,223,111,211,112,205,103,204]
      ),p=>[1.8*p.stick,-2.3*p.stick,-.051*p.stick])
    }
    if(key==='garden'){
      add('pot',0,0,pick(
        [239,256,250,248,250,236,299,236,299,311,239,311],
        [236,244,250,235,250,229,301,229,301,311,237,311],
        [232,249,244,234,290,234,290,310,232,310]
      ),still,true,true)
      const [x,y]=fixture.water[i]
      add('can',x,y,pick(
        [157,215,165,205,183,202,200,201,211,207,225,229,240,227,253,244,248,251,237,247,215,262,211,271,162,256,167,223],
        [152,195,177,182,193,183,207,193,224,220,242,214,251,234,237,235,214,246,208,256,158,242,160,217,149,210],
        [157,211,174,201,190,203,206,203,216,230,235,223,241,243,230,244,211,251,202,264,163,249,157,227]
      ),p=>{const pour=bell(p.phase,.07,.21,.47,.61);return [0,-4.8*pour,.115*pour]})
    }
    if(key==='kick'){
      add('shoe',pick(125,105,114),pick(247,266,264),pick(
        [82,266,98,255,114,241,127,232,140,248,111,289,86,288],
        [70,280,85,271,93,260,105,263,120,269,104,296,70,299],
        [79,264,105,251,116,256,132,263,113,278,99,296,77,295]
      ),(p,t)=>[-2.2*sin(t)**2,-2.8*sin(t)**2,.103*sin(t)],false,false,pick(257,269,274))
    }
    if(key==='sleep'){
      add('pillow',157,245,pick(
        [89,237,116,220,126,197,141,197,158,204,187,200,182,230,171,254,163,269,119,271],
        [107,230,136,210,152,190,163,188,181,208,207,217,198,238,200,254,128,265,107,247],
        [126,218,148,210,160,195,170,193,188,212,205,219,201,249,188,266,141,266]
      ),(p,t)=>[0,-1.25*sin(t-.55),.014*sin(t-.33)])
    }
    if(key==='clap'||key==='pray'){
      const [x,y]=fixture.clap[i],v=y+(key==='pray'?pick(14,11,12):0)
      add('palms',x,v+15,[x-18,v-1,x-9,v-15,x+7,v-16,x+18,v-3,x+17,v+11,
        x+9,v+18,x-9,v+18,x-17,v+9],(p,t)=>[.36*sin(2*t),key==='clap'?-2.8*sin(2*t)**2:-1.15*sin(t),.018*sin(2*t)])
    }
    if(key==='puddle'){
      const [x,y]=fixture.boots[i]
      add('boot',x+14,y-22,pick(
        [92,262,106,253,109,243,114,233,125,232,136,239,133,254,131,262,121,287,99,287,90,277],
        [105,258,116,249,128,235,140,232,151,241,149,254,146,261,130,287,103,282,101,267],
        [139,264,151,251,157,246,169,240,180,239,192,248,186,258,177,267,158,289,136,291,136,265]
      ),(p,t)=>{
        const lift=.5+.5*cos(2*t-.95)
        return [-1.7*lift,1.2-7.6*lift,.129*lift]
      },false,false,pick(265,258,259))
    }
    if(key==='balloon'){
      const [x,y]=fixture.string[i]
      add('heart',x,y,pick(
        [181,13,295,13,295,115,238,111,221,112,215,108,221,97,194,82],
        [198,13,296,13,296,114,243,106,229,106,219,103,226,96,203,81],
        [184,13,297,13,297,116,234,113,214,113,212,110,216,101,194,86]
      ),(p,t)=>[0,0,.057*sin(t-.5)+.012*sin(3*t)])
    }
    if(key==='swing'){
      const x=pick(160,159,169),y=pick(276,267,279)
      add('feet',x,y,[x-24,y-2,x+25,y-2,x+27,311,x-27,311],(p,t)=>[3*sin(2*t-.8),-2-2*cos(4*t),.065*sin(2*t-.8)])
    }
    if(key==='wave'){
      add('greeting',pick(127,130,193),pick(181,169,194),pick(
        [58,148,83,138,101,151,142,170,147,183,132,213,105,254,87,244,78,176,59,171],
        [62,138,86,136,93,146,111,149,136,165,145,180,139,186,105,185,90,179,87,164,63,161],
        [184,181,207,178,220,165,245,164,250,186,232,197,212,207,184,207]
      ),(p,t)=>[0,0,(i===2?-1:1)*.135*sin(3*t-.42+.4*sin(t))])
    }
    if(key==='dance'||key==='jump'||key==='idle'){
      // Counter-swing the entire sleeve. The shoulder and collar remain
      // painted together, including during the heaviest landing.
      const idle=key==='idle',up=key==='jump'
      const arms=idle?pick(
        [[129,190,142,197,137,244,116,259,90,256,94,234],[181,197,194,189,228,231,229,254,204,257,187,239]],
        [[126,181,137,184,123,225,118,240,88,243,91,232,103,224,102,212],[168,184,179,180,206,209,208,222,220,236,211,243,190,241,177,217]],
        [[130,200,138,205,126,225,113,242,98,241,100,227],[187,205,194,198,232,227,231,242,213,244]]
      ):up?pick(
        [[70,101,92,93,149,144,158,157,109,205,84,182,84,126,69,120],[194,145,253,92,279,97,279,124,256,124,257,201,239,208,188,160]],
        [[77,122,96,118,114,137,144,157,143,175,106,170,96,159,79,146],[175,153,209,120,226,113,238,133,222,147,218,161,177,173]],
        [[88,151,106,137,125,152,150,163,146,182,117,171,93,164],[194,158,218,129,233,133,251,146,234,160,202,180]]
      ):pick(
        [[52,129,77,122,123,148,143,171,136,185,108,210,83,195,78,149,55,148],[185,173,207,147,243,119,264,123,261,145,241,149,230,203,210,206]],
        [[63,122,79,120,86,131,103,134,137,156,138,180,89,165,80,147,61,140],[163,158,216,122,236,123,237,142,221,151,213,170,163,181]],
        [[83,155,95,143,111,148,121,161,144,175,143,199,111,180,100,173,85,166],[188,175,214,154,233,143,252,157,242,168,225,178,187,201]]
      )
      arms.forEach((poly,j)=>add(j?'right':'left',pick(136,131,138)+j*pick(48,39,53),idle?pick(198,187,205):pick(166,156,176),poly,
        (p,t)=>{
          const swing=idle?.034*sin(t-.53):up?.066*sin(2*t-.45):.078*sin(2*t+.84*j)
          const reach=j?p.reachR:p.reachL
          return [0,0,(j?1:-1)*(swing+reach)]
        }))
    }
    return r
  }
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

  // The aperture closes from above. Reveal the matching closed-eye art
  // below the moving lash, keeping the cheek and hairline from this pose.
  function eyelids(r,p,shut,scratch){
    if(r.closed||p.lid<.005||r.key==='paint'||r.key==='walk')return r.texture
    const k=p.lid
    scratch.set(r.texture)
    for(const side of ['l','r']){
      const x=r['x'+side],y=r['y'+side],sx=shut['x'+side],sy=shut['y'+side]
      const radius=r.role===1?19:18
      const h=r.role===2?16:15
      const slope=(r.yr-r.yl)/(r.xr-r.xl||1)
      for(let b=-18;b<=18;b++)for(let a=-20;a<=20;a++){
        const u=a/radius,v=b-a*slope
        const edge=ramp((u*.94)**2+v*v/(h*h),1.56,.99)
        const lid=h*(2.42*k-1.14)+(4*k-2)*(1-u*u)
        const w=edge*ramp(v,lid+1,lid-1)*min(1,k*3)
        if(!w)continue
        // Keep the one painted lash at the rim while the lid descends.
        const offset=min(0,lid-1)
        const off=4*((b+y)*320+x+a),base=4*((sy+Math.round((v-offset)*h/(h+1)))*320+sx+Math.round(u*17))
        const lash=sin(min(1,k/.55)*PI)*ramp(abs(v-lid+1),1.9,.55)
        for(let j=0;j<3;j++){
          const dst=shut.texture[base+j]*(1-lash)+lash*[73,50,52][j]
          scratch[off+j]+=(dst-scratch[off+j])*w
        }
      }
    }
    return scratch
  }
// The reader's right is screen left. A sheet rotates around the crease,
  // bows slightly along its free edge, then settles behind the other cover.
  function page(c,r,loc,n){
    const [x,y,half,top]=fixture.book[r.role]
    const f=n<.57?(n-.258)/.252:(n-.677)/.252
    if(f<=0||f>=1)return
    const phi=ease(f)*PI,side=-cos(phi),lift=sin(phi)
    const [ox,oy]=loc(x,y),[rx,ry]=loc(x+half,y)
    const height=y-top,scale=hypot(rx-ox,ry-oy)/half
    c.save();c.translate(ox,oy);c.rotate(atan2(ry-oy,rx-ox));c.scale(scale,scale)
    // The visible area is bounded by both painted stacks of paper. There is
    // no alpha blend over the cover art, bookmarks or hands.
    c.beginPath();c.moveTo(-half,-height-25);c.lineTo(-half,-height+1)
    c.quadraticCurveTo(-.31*half,-height+4,0,.5)
    c.quadraticCurveTo(.31*half,-height+4,half,-height+1)
    c.lineTo(half,-height-25);c.closePath();c.clip()
    const tip=half*side+1.4*lift,up=height+[.7,2.4,-5.5][r.role]*lift
    const bend=half*.076*lift
    // Separate high and low corners give the page thickness at 90 degrees.
    function edge(u){
      const a=sin(PI*u)
      return [tip*u-bend*a, -up*(1.67*u-.67*u*u)-1.25*lift*a]
    }
    const grad=c.createLinearGradient(0,0,tip,-up)
    grad.addColorStop(0,'#c2a98b');grad.addColorStop(.28,'#ecdbc1')
    grad.addColorStop(.76,'#fff9e8');grad.addColorStop(1,'#f9ebce')
    c.globalAlpha*=min(1,lift*7)
    c.beginPath()
    for(let j=0;j<=18;j++)c.lineTo(...edge(j/18))
    c.lineTo(tip+.85*lift,-up+.72)
    c.bezierCurveTo(tip+1.18*lift,-up+4,tip+1.44*lift,-up+7,tip+1.44*lift,-up+13)
    c.lineTo(0,16);c.closePath()
    c.fillStyle=grad;c.strokeStyle='#aa8d76';c.lineWidth=.95;c.fill();c.stroke();c.clip()
    for(const h of [3,5.5,8]){
      c.beginPath()
      for(let j=3;j<=16;j++){
        const [u,v]=edge(j/18)
        c.lineTo(u+h*lift*.48,v+h)
      }
      c.strokeStyle='#a5876e73';c.lineWidth=.69;c.stroke()
    }
    c.restore()
  }
  function straw(r,loc,p){
    const [mx,my,lx,ly,tx,ty,,width]=fixture.tea[r.role]
    const lip=loc(mx,my),lid=loc(lx,ly,'cup'),free=loc(tx,ty+1.7)
    const k=ramp(p.straw,.04,.72)
    const tip=free.map((v,j)=>v+(lip[j]-v)*k)
    return {lip,lid,tip,k,width}
  }
  function sip(c,r,loc,p){
    const {lid:[x,y],tip:[u,v],k,width}=straw(r,loc,p)
    const i=r.role,d=width*.911
    const shade=['#432f36','#4b3227','#282539'][i],body=['#755448','#80583a','#454361'][i]
    const len=hypot(x-u,y-v)
    c.save();c.translate(u,v);c.rotate(atan2(y-v,x-u)-PI/2)
    // Stop the tube at the aperture of the lid. A soft lip overlaps the
    // upper rim while sipping; both ends use the current frame's projection.
    c.lineCap='butt'
    line(c,0,0,0,len,d+.7,shade)
    line(c,0,0,0,len,d-1.1,body)
    line(c,-d*.24,0,-d*.24,len,.82,'#ffeace65')
    oval(c,0,0,d*.53,1.35,shade)
    if(k>.01){
      c.save();c.globalAlpha*=k
      c.beginPath();c.moveTo(-3.8,-.85);c.quadraticCurveTo(-2.3,1.8,0,.38)
      c.quadraticCurveTo(2.3,1.8,3.8,-.85);c.strokeStyle='#b6786b';c.lineWidth=1.18
      c.lineCap='round';c.stroke();c.restore()
      const f=loop(p.phase*5)
      c.globalAlpha*=k*sin(PI*f)
      circle(c,0,2+(len-4)*(1-f),1.29,'#dfb580')
    }
    c.restore()
  }
  function brushLine(r,loc,p){
    const [x,y,rail,ey,slope]=fixture.brush[r.role]
    const [a,b]=loc(x+7,y-(r.role===0?7:5),'arm')
    const [rx,ry]=loc(rail+5,ey,'easel')
    const angle=-.225+.105*sin(4*tau*p.phase-.2)
    const edge=(rx-4.8-a-slope*(b-ry))/(cos(angle)+slope*sin(angle))
    return {a,b,angle,len:min(edge,(rail-x-4)*.911+1.2)}
  }
  function details(c,r,loc,p,name){
    const n=p.phase,t=tau*n,i=r.role
    if(name==='special'&&i===0){
      // The hair rides on the strings. Draw one straight shaft of constant
      // length at the angle from the frog to the moving contact point.
      const [x,y]=loc(145,191,'bow'),[u,v]=loc(188,167)
      c.save();c.translate(x,y);c.rotate(atan2(v-y,u-x))
      const length=87.6
      line(c,-2,2.9,length,2.9,2.4,'#6f5251')
      line(c,-2,2.9,length,2.9,1.24,'#f4e0be')
      line(c,-2,-1.1,length,-1.1,3.9,'#493135')
      line(c,-2,-1.5,length,-1.5,1.64,'#90634c')
      line(c,2,-2.1,length-3,-2.1,.55,'#d6a174')
      line(c,length-3,-1.1,length,3.2,3.1,'#4e3232')
      line(c,0,-1.4,1,2.1,2.9,'#b89a73')
      c.restore()
    }
    if(name==='balloon'){
      const [x,y]=[[230,106],[235,101],[227,108]][i]
      const [u,v]=loc(x,y,'heart'),[a,b]=loc(...[[203,185],[210,178],[207,189]][i])
      c.beginPath();c.moveTo(a,b);c.bezierCurveTo(a+19,b-31,u-2,v+42,u,v)
      c.strokeStyle=['#b6a3c1','#96542e','#a8b6d0'][i];c.lineWidth=1.28;c.stroke()
    }
    if(name==='garden'){
      const [,,sx,sy,gx,gy]=fixture.water[i],[x,y]=loc(sx,sy,'can'),[u,v]=loc(gx,gy,'pot')
      const pour=bell(n,.165,.235,.439,.575)
      if(pour>0)for(let j=0;j<8;j++){
        const a=loop(8*n+.13*j),dx=u-x+4*sin(j*2.3)
        c.save();c.globalAlpha*=pour*sin(a*PI)**.55
        const px=x+2+a*dx,py=y+1+(v-y-1)*a*a
        oval(c,px,py,1.52,2.68,'#76c2e6',-atan2(dx,2*a*(v-y)))
        circle(c,px+.14,py-.6,.84,'#e2fbff');c.restore()
      }
      const grow=bell(n,.36,.64,.86,.981),bloom=bell(n,.53,.687,.836,.916)
      if(grow>0){
        const bx=u+grow*(6+4.8*cos(2*t)),by=v-12-43*grow
        c.save();c.globalAlpha*=min(1,grow*3)
        line(c,u,v-12,bx,by,2.8,'#6f8d54')
        oval(c,bx-5,by+10,6*grow,3*grow,'#93b773',.66)
        for(let j=0;j<6;j++){
          const a=j*PI/3+.16*sin(2*t)
          oval(c,bx+7.9*cos(a)*bloom,by+7.9*sin(a)*bloom,7.7*bloom,4.8*bloom,'#fff8e8',a)
          oval(c,bx+6.4*cos(a)*bloom,by+6.4*sin(a)*bloom,6.9*bloom,3.9*bloom,
            ['#dbc8e9','#ffb882','#a5c4df'][i],a)
        }
        circle(c,bx,by,4.5*bloom,'#ffe39c','#bc8b60',bloom+.02);c.restore()
      }
    }
    if(name==='puddle'){
      const [x,y]=fixture.boots[i],[u,v]=loc(x,y,'boot')
      const f=loop(2*n-.395)
      if(f<.68){
        const k=f/.68,ground=min(303,v+20+8*k)
        c.save();c.globalAlpha*=sin(k*PI)**.7
        c.strokeStyle='#a0dae7';c.lineWidth=2
        c.beginPath();c.ellipse(u,ground,12+42*k,2+6*k,0,0,tau);c.stroke()
        for(let j=0;j<8;j++){
          const side=j%2===0?-1:1
          const dx=side*(11+(31+6*j)*k),dy=(j%3*9+13)*4*k*(k-1)
          oval(c,u+dx,ground+dy,1.8+j*.14,3.6,'#a9dfef',side*(.74-k))
          circle(c,u+dx,ground+dy-1.4,1.15,'#efffff')
        }
        c.restore()
      }
    }
    if(name==='read')page(c,r,(x,y)=>loc(x,y,'book'),n)
    if(name==='paint'){
      // The ferrule is behind the edge of the canvas, never on its back.
      // The unseen part of the tip emerges as the painter leans back.
      const {a,b,angle,len}=brushLine(r,loc,p)
      const tx=a+len*cos(angle),ty=b+len*sin(angle)
      const bristle=min(4,p.beat*4)
      const fx=tx-bristle*cos(angle),fy=ty-bristle*sin(angle)
      line(c,a,b,fx,fy,3.7,'#694a42')
      line(c,a,b-.45,fx,fy-.45,2.1,'#c49463')
      line(c,fx-3.9*cos(angle),fy-3.9*sin(angle)-.5,fx,fy-.5,2.53,'#dfd8c8')
      if(bristle>.5)line(c,fx,fy,tx,ty,2.05,['#ba96d1','#f69f58','#7bb8db'][i])
    }
    if(name==='work'){
      const [x,y]=fixture.work[i],taps=bell(n,.13,.2,.51,.62)+bell(n,.79,.86,.9,.97)
      for(let k=0;k<3;k++){
        const [x0,y0]=loc(x-5,y-3,'laptop')
        const u=loop(n*6+.22*k)
        c.save();c.globalAlpha*=taps*sin(PI*u)
        line(c,x0-u*8,y0-6*k,x0-u*8-6,y0-6*k-1-k*1.4,2.6,'#fff2bd')
        c.restore()
      }
    }
    if(name==='kitten'){
      for(let j=0;j<2;j++){
        const u=(n-.48-.115*j)*3.3
        if(u<0||u>=1)continue
        const [x,y]=loc(213+18*j,211)
        c.save();c.globalAlpha*=sin(u*PI);c.translate(x+u*16,y-58*u)
        const s=(j?.71:1)*(.65+.45*sin(PI*u))
        c.scale(s,s);c.rotate(.1+.25*u)
        c.beginPath();c.moveTo(0,8);c.bezierCurveTo(-17,-1,-7,-12,0,-5)
        c.bezierCurveTo(7,-12,17,-1,0,8);c.fillStyle='#e68991';c.fill()
        c.strokeStyle='#ffeddb';c.lineWidth=1.45;c.stroke();c.restore()
      }
    }
    if(name==='bake'){
      const [,,tx,ty,x,y]=fixture.whisk[i],a=p.stick+5*t
      // The metal loops slide across the rim without taking the ceramic or
      // batter with them. Immerse their ends just below the batter surface.
      const [ox,oy]=[[129,209],[127,201],[145,214]][i]
      const [ax,ay]=loc(ox,oy,'whisk')
      for(const j of [-1.5,-.5,.5,1.5]){
        const [bx,by]=loc(tx+j*6.1-2,ty-1-j*1.6,'whisk')
        const [cx,cy]=loc(ox+j*6+6,oy+6,'whisk')
        for(const [color,width] of [['#745853',2.1],['#e6dcd6',1.13]]){
          c.beginPath();c.moveTo(ax+j*1.3,ay-j*.6);c.quadraticCurveTo(cx,cy,bx,by)
          c.lineWidth=width;c.strokeStyle=color;c.stroke()
        }
      }
      const [fx,fy]=loc(tx-1,ty,'whisk')
      oval(c,fx,fy+1,9.6,1.46,'#f9e0aeaa',-.15)
      for(const j of [-1,1]){
        const [u,v]=loc(x+17*j,y)
        c.save();c.globalAlpha*=.39*p.beat;c.strokeStyle='#fff4bc';c.lineWidth=1.25
        c.beginPath();c.ellipse(u,v,8.4+1.2*cos(a),2.7,.04,a+j,a+j+PI);c.stroke()
        c.restore()
      }
      for(let j=0;j<4;j++){
        const k=(n-.44-j*.018)*5.2
        if(k<=0||k>=1)continue
        const [u,v]=loc(tx+12,ty)
        c.save();c.globalAlpha*=sin(k*PI)
        oval(c,u+(j+1)*6*k,v-4*k*(1-k)*(j*3+14),1.7,2.3,'#ffe4a0',k-.45);c.restore()
      }
    }
    if(name==='ramen'){
      const [,,x,y,u,v,mx,my]=fixture.ramen[i]
      const [sx,sy]=loc(x,y,'sticks')
      if(p.beat>0){
        const [ex,ey]=loc(mx,my),k=ease(p.beat),slurp=sin(11*t)
        for(let j=-1;j<=1;j++){
          c.beginPath();c.moveTo(sx+2.1*j,sy+1.5)
          c.quadraticCurveTo(sx+1.8*j+slurp,sy+(ey-sy)*.75*k,sx+(ex-sx)*k+1.35*j,sy+(ey-sy)*k)
          c.strokeStyle='#ab7949';c.lineWidth=2.41;c.stroke()
          c.strokeStyle=j?'#ffe2a2':'#f3cc7f';c.lineWidth=1.65;c.stroke()
        }
      }
      for(let j=0;j<3;j++){
        const f=loop(2*n+j/3),[bx,by]=loc(u+16+8*j,v)
        c.save();c.globalAlpha*=.5*sin(PI*f)
        c.translate(bx+sin(f*tau)*3,by-32*f);c.beginPath();c.moveTo(0,0)
        c.bezierCurveTo(-7,-7,7,-9,0,-16);c.lineWidth=2.5;c.strokeStyle='#fff9ee';c.stroke();c.restore()
      }
    }
    if(name==='tea')sip(c,r,loc,p)

  }
  // Shoes pass one another behind the hem. Each has its own sole pivot
  // and rigid material, so it cannot collapse as the other foot advances.
  function walkingShoes(r){
    const [hip,polygons]=[
      [187,[[[132,291],[136,285],[139,282],[148,279],[162,282],[166,284],[171,293],[170,314],[131,314]],
                [[199,291],[204,282],[216,281],[221,280],[228,278],[234,281],[238,285],[248,289],[248,315],[199,315]]]],
      [136,[[[73,286],[84,283],[91,279],[103,282],[116,284],[124,285],[124,313],[73,313]],
                [[148,283],[162,279],[179,274],[186,277],[192,282],[192,311],[147,311]]]],
      [173,[[[122,285],[133,274],[148,278],[165,281],[169,282],[168,313],[122,313]],
                [[183,281],[200,281],[213,277],[227,285],[233,294],[233,315],[185,315]]]]
    ][r.role]
    const plates=polygons.map((points,index)=>{
      const ankle=[[150,217],[104,169],[145,204]][r.role][index]
      const left=Math.min(...points.map(p=>p[0])),right=Math.max(...points.map(p=>p[0]))
      const plate=canvas(right-left,50),c=plate.getContext('2d'),data=c.createImageData(right-left,50)
      let a=320,b=0,bottom=0
      for(let y=270;y<320;y++)for(let x=60;x<260;x++){
        const j=(y*320+x)*4
        if(!r.texture[j+3])continue
        let inside=false
        for(let m=0,k=points.length-1;m<points.length;k=m++){
          const [u,v]=points[m],[w,h]=points[k]
          if((v>y)!==(h>y)&&x<u+(w-u)*(y-v)/(h-v))inside=!inside
        }
        if(!inside)continue
        if(r.texture[j+3]>100){a=min(a,x);b=max(b,x);bottom=max(bottom,y)}
        const k=4*((y-270)*(right-left)+x-left)
        data.data.set(r.texture.subarray(j,j+4),k)
        // Only keep the sock inside the ankle at the upper edge. The
        // outside corners belong to the stationary lower edge of the dress.
        const upper=max(0,290-y)
        data.data[k+3]*=ramp(y,276,283)*ramp(abs(x-ankle),18+max(0,y-287)-upper*.65,14+max(0,y-288)-upper*.65)
        r.texture[j+3]=0
      }
      c.putImageData(data,0,0)
      return {plate,pivot:(a+b)/2-left,bottom:bottom-270,offset:ankle-(a+b)/2}
    })
    return (c,p)=>{
      const dir=r.role===1?-1:1,sign=p.stride<0?-1:1
      const base=160+.911*(hip-160)*sign*dir
      for(let i=0;i<2;i++){
        const side=i?'right':'left'
        const {plate,pivot,bottom,offset}=plates[dir<0?1-i:i]
        const lift=p[side+'Lift'],leg=p[side+'Leg']
        const x=base+.911*(leg+sign*(i?4:-4)),y=304-.911*lift
        c.save();c.translate(x,y);c.scale(.911*sign*dir,.911)
        c.rotate(sign*dir*p[side+'Toe']*.55)
        const tint=['#ebe2ee','#e5c3a7','#debbaf'][r.role]
        const thigh=-leg*.49*dir*sign
        line(c,offset,-19,thigh,-39,24.1,['#746878','#6b4436','#413641'][r.role])
        line(c,offset,-19,thigh,-39,21.1,tint)
        c.drawImage(plate,-pivot,-bottom)
        c.restore()
      }
    }
  }
  function make(id,image){
    const spec=atlas[id],m=models[id]
    const isFish=id==='deepseek'
    const buffer=canvas(),ctx=buffer.getContext('2d',{willReadFrequently:true})
    const source=new Map(),surface=canvas(),painter=surface.getContext('2d')
    const picture=painter.createImageData(320,320),scratch=picture.data
    function get(key){
      if(!source.has(key)){
        ctx.clearRect(0,0,320,320)
        ctx.drawImage(image,...spec[key].slice(0,4),0,0,320,320)
        const rig=skin.rig(id,key,spec[key],ctx.getImageData(0,0,320,320).data)
        if(key==='walk')rig.shoes=walkingShoes(rig)
        if(key==='special'&&id==='gpt'){
          // Only uncover the strip under the original bow. The adjacent
          // illustration on the same source sheet shows the bare strings.
          ctx.clearRect(0,0,320,320)
          ctx.drawImage(image,...spec.violin.slice(0,4),0,0,320,320)
          const clean=ctx.getImageData(0,0,320,320).data
          for(let x=144;x<234;x++)for(let y=134;y<203;y++){
            const d=y-(191-24*(x-145)/43)
            const w=ramp(abs(d-.5),8.8,4.8)*ramp(x,144,147)*ramp(x,234,229)
            if(!w)continue
            const dst=4*(x+320*y),src=4*(x-3+320*(y-3))
            for(let ch=0;ch<3;ch++)rig.texture[dst+ch]+=(clean[src+ch]-rig.texture[dst+ch])*w
          }
        }
        if(key==='balloon'){
          // Mark the thread separately where it crosses hair. Fill to either
          // side with the nearest local background, keeping the bow intact.
          const pts=[[[230,111],[227,133],[222,156],[214,172],[204,185]],
            [[235,105],[232,127],[225,151],[219,162],[212,171],[210,178]],
            [[226,111],[223,136],[217,160],[208,188]]][rig.role]
          for(let j=1;j<pts.length;j++){
            const [x,y]=pts[j-1],[u,v]=pts[j]
            for(let b=y;b<v;b++){
              const m=Math.round(x+(u-x)*(b-y)/(v-y)),k=4*(320*b+m)
              for(let d=-3;d<=3;d++){
                const a=k+4*d,src=k+(d<0?-16:16)
                for(let z=0;z<4;z++)rig.texture[a+z]=rig.texture[src+z]
              }
            }
          }
        }
        if(key==='bake'){
          // Continue the fixed bowl behind the wire loops from the opposite
          // half of the same bowl. Do this once, before extracting the grip.
          const [x,y,cx,low]=[[129,209,157,234],[127,201,155,230],[145,214,166,239]][rig.role]
          const src=rig.texture.slice()
          for(let v=y;v<low;v++){
            const k=(v-y)/(low-y),l=Math.round(x-5+4*k),h=Math.round(x+5+24*k)
            for(let u=l;u<h;u++){
              const a=4*(320*v+u),b=4*(320*v+Math.min(2*cx-u,cx+29))
              const w=ramp(u,l,l+2)*ramp(u,h,h-2)*ramp(v,low,low-3)
              for(let ch=0;ch<3;ch++)rig.texture[a+ch]+=(src[b+ch]-rig.texture[a+ch])*w
            }
          }
        }
        if(key==='paint'){
          // The shaft has its own rigid transform. Preserve the grip and
          // the original easel edge as separate occlusion boundaries.
          const [x,y,rail,ey,slope]=fixture.brush[rig.role]
          for(let v=ey-7;v<ey+8;v++)for(let u=x+9;u<rail-slope*(v-ey);u++)
            rig.texture[(v*320+u)*4+3]=0
          const [left,top,right,cut]=[[175,170,192,.42],[173,171,191,.26],[170,191,184,.51]][rig.role]
          for(let v=top;v<top+9;v++)for(let u=left;u<Math.round(right-cut*(v-top));u++)
            rig.texture[(v*320+u)*4+3]=0
        }
        skin.prepare(bind(rig),canvas)
        source.set(key,rig)
        if(typeof module==='undefined'&&source.size>6){
          for(const old of source.keys())if(old!=='idle'&&old!=='shut'&&old!==key){
            source.delete(old);break
          }
        }
      }
      return source.get(key)
    }
    // Resolve both poses at the current joint positions. Align the eyes
    // before exchanging the drawings, keeping props attached to their rig.
    // The temporary surfaces are only touched during a change of artwork.
    let plate,blend
    function draw(c,p,name,amount=1){
      const key=catalog[name].art||poses[name]||'idle'
      const active=get(amount>0?key:'idle')
      const frame=skin.frame(active,p,name)
      if(amount<=0)return paint(c,p,'idle',0,active,frame)
      if(amount>=1||key==='idle')return paint(c,p,name,amount,active,frame)
      const rest=get('idle'),neutral=skin.frame(rest,p,'idle')
      const [x,y]=neutral.loc(rest.cx,rest.cy)
      const [u,v]=frame.loc(active.cx,active.cy)
      const dx=max(-24,min(24,u-x)),dy=max(-6,min(32,v-y))
      plate??=canvas(320,320).getContext('2d')
      blend??=canvas(320,320).getContext('2d')
      blend.clearRect(0,0,320,320)
      const face=ease((amount-.34)/.32)
      function layer(r,f,action,weight,eyeWeight,tx,ty){
        plate.clearRect(0,0,320,320)
        paint(plate,p,action,1,r,f)
        // Pass the expression from one drawing to the other faster than
        // the costume. Both masks have the same centre in scene space.
        const cx=x+amount*dx-tx,cy=y+amount*min(6,dy)-ty
        const mask=plate.createRadialGradient(cx,cy,42,cx,cy,86)
        mask.addColorStop(0,'rgba(0,0,0,'+eyeWeight+')')
        mask.addColorStop(1,'rgba(0,0,0,'+weight+')')
        plate.save()
        plate.globalCompositeOperation='destination-in'
        plate.fillStyle=mask
        plate.fillRect(0,0,320,320)
        plate.restore()
        blend.drawImage(plate.canvas,tx,ty)
      }
      // Add premultiplied samples on a transparent surface. Two source-over
      // draws at 50% would make opaque areas 25% transparent every time.
      blend.globalCompositeOperation='lighter'
      layer(rest,neutral,'idle',1-amount,1-face,amount*dx,amount*min(6,dy))
      layer(active,frame,name,amount,face,(amount-1)*dx,(amount-1)*dy)
      c.drawImage(blend.canvas,0,0)
    }
    function paint(c,p,name,amount,active,frame){
      const {loc}=frame
      const extra=catalog[name]
      c.save()
      c.lineJoin=c.lineCap='round'
      function paintExtra(){
        if(!extra.paint||!amount)return
        c.save();c.globalAlpha*=amount
        if(extra.owner)c.translate(160,180)
        else {
          c.translate(160+.91*p.dx,304-.91*(305-m.neck-p.dy-p.breath-p.sit*(isFish?16:20)))
          c.scale(.91,.91);c.rotate(p.lean)
        }
        extra.paint(c,{id,n:p.phase,r:p.phase*tau,p,star,line,oval,circle,loc})
        c.restore()
      }
      if(extra.behind)paintExtra()
      if(active.shoes)active.shoes(c,p)
      if(active.key==='paint'){
        // Draw the other end of the same straight shaft behind the hand.
        const {a,b,angle}=brushLine(active,loc,p)
        c.save();c.translate(a,b);c.rotate(angle)
        line(c,-26,0,-1,0,3.55,'#724b39');line(c,-25,-.23,-1,-.23,1.93,'#c5935e')
        c.restore()
      }
      const lids=p.lid>.005&&!active.closed&&active.key!=='walk'&&active.key!=='paint'?ctx=>{
        const x=active.xl-21,y=min(active.yl,active.yr)-19
        const w=active.xr-active.xl+42,h=abs(active.yr-active.yl)+38
        eyelids(active,p,get('shut'),scratch)
        // Filtered edge samples must not pick up the previous pose’s eyelid.
        painter.clearRect(x-2,y-2,w+4,h+4)
        painter.putImageData(picture,0,0,x,y,w,h)
        ctx.drawImage(surface,x,y,w,h,x,y,w,h)
      }:null
      skin.draw(c,active,frame,lids)
      if(amount>0){
        c.save()
        details(c,active,loc,p,extra.art||name)
        c.globalAlpha*=amount
        c.translate(160+.91*p.dx,304-.91*(305-m.neck-p.dy-p.breath))
        c.scale(.91,.91);c.rotate(p.lean)
        const n=p.phase,r=n*tau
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
            star(c,s*(99+i*5+9*sin(u*PI)),27-u*(90+6*i),p.twinkle*(i%3===1?12:7)*sin(u*PI),.65*u)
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
            const u=(n-.20-i*.084)/(.50-.023*i)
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
            c.save();c.globalAlpha*=sin(PI*u)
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
    return draw
  }
  return {make,poses,fixture,bind,straw}
})()
if(typeof module!=='undefined')module.exports=PetRender
