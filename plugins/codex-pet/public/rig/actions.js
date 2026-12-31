'use strict'
// Shared by the scheduler, both renderers, the action picker and the exporters.
// A new gesture can supply both pose() and paint() here. See docs/actions.md.
const PetActions=(()=>{
  const {sin,cos,PI,max}=Math, tau=2*PI
  const catalog={}
  const shared={quiet:'日常',nature:'小风景',lively:'活泼',manual:'表情和工作'}
  const themes={
    gpt:{cheer:'热情捧场',ideas:'脑洞接龙',plans:'方案清单',dragon:'白龙日常',studio:'创意工坊',stage:'即兴舞台'},
    claude:{logic:'冷静推理',tactics:'棋局演算',reserve:'高冷回应',study:'书房校勘',ritual:'仪容与节拍',tea:'准点茶歇'},
    deepseek:{rice:'白饭时间',source:'开源顶流',goofy:'憨憨日常',whale:'鲸尾小事',debug:'迷糊排错',play:'摸鱼实验'}
  }
  const groupsFor=id=>({...themes[id],...shared})
  function add(key,label,seconds,still,group,pose,paint,owner){
    if(!Object.hasOwn(owner?themes[owner]:shared,group))throw Error('Unknown group '+group)
    if(!/^[a-z][a-z0-9-]*$/.test(key)||['walk-left','sleep-loop'].includes(key)||Object.hasOwn(catalog,key)||
       !(seconds>=1&&Math.abs(seconds*30-Math.round(seconds*30))<1e-8&&still>0&&still<1))throw Error('Invalid action '+key)
    // Give the longer character routines room to ease in and out. Bake the
    // extra 24 frames into the score shared by the clips and both players.
    if(owner)seconds=(Math.round(seconds*30)+24)/30
    return catalog[key]={label,seconds,still,group,pose,paint}
  }
  add('idle','眨眼',5,.1,'manual')
  add('wave','招手',4.4,.34,'lively')
  add('work','敲电脑',5.8,.25,'manual')
  add('think','思考',5,.75,'manual')
  add('ask','等确认',4,.12,'manual')
  add('done','庆祝',3.4,.23,'manual')
  add('sleep','打盹',5,.4,'quiet')
  add('walk','散步',1.2,.09,'lively')
  add('tea','喝奶茶',5.8,.41,'quiet')
  add('ramen','吃拉面',6.4,.47,'quiet')
  add('dance','旋转舞步',5.8,.67,'lively')
  add('special','招牌动作',6.4,.45,'lively')
  add('stretch','伸懒腰',4.8,.46,'quiet')
  add('peek','侧身探头',6.4,.25,'quiet')
  add('bow','行礼',3.8,.44,'quiet')

  // Coordinates are relative to the chin. Particles fade before wrapping.
  function particles(c,n,count,cycles,draw){
    for(let i=0;i<count;i++){
      const f=(n*cycles+i*.618034)%1
      c.save();c.globalAlpha*=sin(PI*f);draw(i,f,i%2?1:-1);c.restore()
    }
  }
  const accents={gpt:'#baa0d2',claude:'#e69451',deepseek:'#73adde'}
  add('butterfly','转身追蝴蝶',6,.26,'nature',(p,{r})=>{
    p.gaze=3.1*sin(r);p.look=-2.5+cos(2*r);p.turn=.18*sin(r)
    p.tilt+=.135*sin(r-.5);p.nod+=2*cos(2*r-.55);p.fin+=.17*cos(2*r)
  })
  add('fireflies','背身看萤火虫',7.2,.48,'nature',(p,{r})=>{
    p.tilt+=.1*cos(r);p.gaze=2.7*sin(2*r);p.look=2.6*cos(r);p.mouth=.32
    p.tail+=.19*sin(r-.4);p.turn=.1*sin(2*r)
  },(c,{n,r,circle})=>particles(c,n,9,1,(i,f,s)=>{
    const x=s*(90+17*cos(i+2*r)+18*sin(i+r)),y=82-176*f+17*sin(2*r+i)
    const glow=c.createRadialGradient(x,y,0,x,y,14)
    glow.addColorStop(0,'#fffde9');glow.addColorStop(.28,'#ffe091c9');glow.addColorStop(1,'#ffcf5900')
    circle(c,x,y,14,glow);circle(c,x,y,2.2,'#fffed6')
  }))
  add('breeze','迎风',6.4,.34,'nature',(p,{r,n,bell})=>{
    const wind=bell(n,.04,.29,.68,.96)*(.79+.2*sin(3*r))
    p.hair+=.16*wind;p.skirt+=.14*wind;p.flare+=.052*wind;p.tilt+=.09*wind
    p.lean-=.062*wind;p.fin+=.22*wind;p.lid=max(p.lid,wind);p.turn-=.14*wind
  },(c,{n,r,oval,line})=>particles(c,n,7,2,(i,f)=>{
    c.translate(141-282*f,39-i*21+24*sin(2*r+i));c.rotate(i+3*r)
    if(i>1&&i<6)c.globalAlpha*=.42
    oval(c,0,0,9,3.7,i%2?'#83bca0':'#bec77d',.12);line(c,-10,0,5,0,1.1,'#5c946f')
  }))
  // Seated poses come with painted contact geometry. Timing drives both
  // the fingers and the secondary action (pages, batter, kitten, brush).
  add('read','翻书',7.2,.44,'quiet',(p,{n,r,bell})=>{
    const flip=bell(n,.28,.37,.43,.52)+bell(n,.71,.79,.86,.94)
    const glance=bell(n,.48,.56,.59,.68)
    p.nod=3+1.8*sin(3*r)-4*glance;p.tilt=.054*sin(2*r)-.04*flip
    p.look=1.8-3.2*glance;p.turn=.078*sin(2*r);p.lean=.033*sin(2*r-.19)
    p.gaze=2.4*sin(4*r-.7)-1.5*flip
    p.sit=1;p.beat=flip;p.held=1;p.relaxL=p.relaxR=0
    p.leftX=-49;p.leftY=51+1.5*sin(2*r);p.rightX=49;p.rightY=51+2*sin(r)-3*flip
  })
  add('bake','搅拌面糊',7,.32,'lively',(p,{r,n,bell,id})=>{
    const stop=bell(n,.45,.53,.63,.72),mix=1-stop
    const stir=5*r+.56*sin(2*r)+.17*sin(r)+(id==='gpt'?0:id==='claude'?.6:1.3)
    p.sit=1;p.beat=mix;p.stick=stir-5*r
    p.nod=4+mix*2.3*cos(stir-.6)-4*stop
    p.lean=.051*sin(stir)*mix-.05*stop;p.tilt=.075*sin(2*r)-.10*stop
    p.gaze=-.9+1.9*sin(stir)*mix;p.look=2.4-2*stop
    p.hair+=.045*sin(stir-.9)*mix;p.tail+=.18*sin(stir-1.3)*mix
  })
  add('kitten','给猫咪顺毛',7,.43,'quiet',(p,{r,n,bell})=>{
    const nest=bell(n,.52,.67,.82,.96)
    p.sit=1;p.beat=nest;p.nod=3+6*nest+1.8*cos(3*r)
    p.tilt=.062*sin(2*r)-.12*nest;p.turn=-.055+.045*sin(r)
    p.lean=-.04*nest;p.lid=max(p.lid,nest);p.smile=nest
    p.look=2;p.gaze=-.4+1.3*sin(3*r);p.tail+=.14*sin(2*r)
  })
  add('paint','画架写生',7.6,.43,'quiet',(p,{n,r,bell})=>{
    const survey=bell(n,.39,.49,.58,.71),detail=bell(n,.67,.76,.92,.99)
    p.sit=1;p.beat=survey;p.turn=-.13*survey;p.lean=.048*sin(2*r)-.105*survey
    p.dx-=5*survey;p.nod=1.6+1.3*sin(4*r-.45)-3.6*survey+2*detail
    p.tilt=.035*sin(2*r)-.105*survey;p.gaze=.85+sin(3*r)
    p.look=1.4*sin(4*r)-2*survey;p.tail+=.22*survey
  })
  add('music','听旋律',5.2,.36,'lively',(p,{r})=>{
    p.tilt+=.112*sin(2*r);p.nod+=3.6*sin(4*r-.7);p.lean+=.061*sin(2*r-.6)
    p.smile=1;p.lid=.99;p.hair+=.053*sin(2*r-1.2);p.rightLift=7*(1-cos(4*r))
  },(c,{n,r,oval,line,id})=>particles(c,n,6,2,(i,f,s)=>{
    c.translate(s*(92+31*f+11*cos(i+r)),15-115*f);c.rotate(.3*sin(3*r+i))
    const tone=i%2?accents[id]:'#df8a83'
    for(const t of ['#fff5df',tone]){
      const w=t===tone?0:1.7
      oval(c,-4,0,6+w,4+w,t,-.42);line(c,1,-2,1,-20,3+w*2,t);line(c,1,-20,9,-17,4+w*2,t)
    }
  }))
  add('drowsy','犯困',6.2,.63,'quiet',(p,{n,r,bell})=>{
    const slump=.58*bell(n,.01,.29,.32,.38)+bell(n,.39,.69,.78,.85)
    p.nod+=9*slump;p.lean+=.076*slump;p.tilt+=.17*slump;p.lid=max(p.lid,Math.min(1,1.6*slump))
    p.mouth=.5*slump;p.fin-=.16*slump;p.hair+=.04*sin(2*r)
  })
  add('sneeze','打喷嚏',3.8,.48,'lively',(p,{n,bell})=>{
    const prep=bell(n,.01,.32,.38,.47),dip=bell(n,.39,.48,.51,.67)+.34*bell(n,.68,.75,.76,.88)
    p.nod+=8*dip-4*prep;p.dy+=6*dip;p.turn-=.13*dip;p.tilt+=.15*prep-.17*dip
    p.lid=max(p.lid,Math.min(1,1.6*dip));p.mouth=.5*prep+.72*dip;p.flare+=.064*dip;p.fin+=.28*dip
  },(c,{n,circle})=>{
    const k=(n-.43)*4
    if(k<=0||k>=1)return
    c.globalAlpha*=sin(k*PI)
    for(let i=0;i<6;i++)circle(c,-34-k*(58+i*7),4+k*(i-2)*14,3+k*(i%3)*6,'#fffcf6d9','#c3b5cd',1)
  })
  add('puddle','踩水花',4.6,.42,'lively',(p,{n,r,bell})=>{
    const step=sin(2*r),jump=bell(n,.22,.32,.35,.46)+bell(n,.72,.82,.85,.96)
    p.leftLift=17*max(step,0);p.dx+=6*step;p.lean-=.061*step
    p.dy=-4*jump;p.look=2.1;p.gaze=-2*step;p.hair+=.066*sin(2*r-.8);p.tail+=.17*step;p.smile=jump
  })
  add('wish','许愿',5.6,.57,'nature',(p,{n,r,bell})=>{
    const wish=bell(n,.32,.47,.78,.91)
    p.gaze=-2.5*cos(r);p.look=-2.6;p.tilt-=.09*cos(r);p.lid=max(p.lid,wish);p.smile=wish
    p.nod+=5*wish-3;p.breath+=2*sin(r)
  },(c,{n,star,line})=>{
    const k=(n-.03)*1.6
    if(k>0&&k<1){
      c.save();c.globalAlpha*=sin(PI*k)
      const x=-101+228*k,y=-128+68*k*k
      for(let j=0;j<7;j++)line(c,x-8*j,y-4*j*k,x-8*(j+1),y-4*(j+1)*k,5-j*.65,'#ffe5a1')
      star(c,x,y,13,k*2,5);c.restore()
    }
    particles(c,n,7,1,(i,f,s)=>star(c,s*(73+48*f),-28-i*12,8*sin(PI*f),f*2))
  })
  add('balloon','气球飘飘',6,.43,'nature',(p,{r})=>{
    p.dy=-6+6*cos(r);p.leftLift=5*(1-cos(r));p.tilt+=.09*sin(r)
    p.turn=.13;p.look=-2.3;p.gaze=2.4;p.skirt+=.075*sin(r-.5);p.hair+=.052*sin(r-.8)
  })
  add('petals','落樱',6.4,.56,'nature',(p,{r,n,bell})=>{
    p.tilt+=.11*sin(r);p.fin+=.2*sin(r);p.turn=.12*sin(r);p.gaze=2*cos(r);p.look=-2*cos(r)
    p.smile=1;p.lid=max(p.lid,bell(n,.46,.58,.74,.83));p.hair+=.06*sin(r-.36)
  },(c,{r,n,oval})=>particles(c,n,14,1,(i,f,s)=>{
    c.translate(s*(37+11*(i%8))+27*sin(2*r+i),-132+221*f);c.rotate(3*r+i)
    oval(c,0,0,7,3.7,'#e490a1');oval(c,-1,-1,6,3,'#ffd9e5')
  }))
  add('balance','单脚平衡',5.2,.31,'lively',(p,{r})=>{
    const lift=sin(r)**2,side=sin(r)
    p.leftLeg=-23*max(0,side);p.rightLeg=23*max(0,-side)
    p.leftLift=26*max(0,side)**2;p.rightLift=26*max(0,-side)**2
    p.rightToe=-.43*max(0,-side);p.leftToe=.43*max(0,side)
    p.dx-=13*side;p.tilt+=.14*side;p.lean-=.118*side;p.tail+=.29*side;p.look=2*lift;p.skirt-=.11*side
  })
  add('snow','接雪花',6.2,.43,'nature',(p,{n,r,bell})=>{
    const shiver=bell(n,.63,.73,.84,.96)
    p.nod+=-4+6*shiver;p.tilt+=.11*sin(r);p.dx+=1.6*shiver*sin(14*r)
    p.look=-2.3;p.lid=max(p.lid,shiver);p.mouth=.5;p.fin+=.19*sin(2*r)
  },(c,{n,r,line,circle})=>particles(c,n,16,1,(i,f,s)=>{
    c.translate(s*(24+i%6*18)+17*cos(i+2*r),-126+228*f);c.rotate(2*r+i)
    if(i%4)return circle(c,0,0,2+i%3,'#f5fdff','#b5d8e4')
    for(let j=0;j<6;j++){
      c.rotate(PI/3);line(c,0,0,0,10,3.6,'#91bcd4');line(c,0,0,0,10,2,'#fff')
      line(c,-3,6,0,8,1.6,'#fff');line(c,3,6,0,8,1.6,'#fff')
    }
  }))
  add('swing','荡秋千',6.6,.38,'quiet',(p,{r})=>{
    const swing=sin(2*r)
    p.sit=.87;p.dx+=4*swing;p.lean+=.036*swing
    p.leftLeg-=8+6*swing;p.rightLeg+=7-5*swing
    p.leftLift=9+8*sin(2*r-.8);p.rightLift=8+7*sin(2*r-1.35)
    p.skirt+=.088*sin(2*r-.64);p.tail+=.15*sin(2*r-1.1)
    p.hair+=.067*sin(2*r-.95);p.smile=.8;p.tilt+=.08*sin(2*r+.37)
  })
  add('plane','躲纸飞机',7,.55,'lively',(p,{n,r,bell})=>{
    const duck=bell(n,.28,.46,.57,.81)
    p.nod+=8*duck;p.sit=.77*duck;p.lean+=.13*duck;p.tilt-=.135*duck
    p.turn-=.17*sin(r);p.gaze=-3*sin(r);p.look=-2;p.mouth=.78*duck
    p.hair+=.08*sin(2*r-.45);p.fin-=.26*duck
  },(c,{n,id,line})=>{
    c.globalAlpha*=sin(PI*n)**.5
    c.translate(-127+254*n,-65-42*sin(n*PI)+12*sin(n*tau))
    c.rotate(-.18-.35*cos(n*PI))
    for(const i of [-1,1])line(c,-21,i*4,-32,i*4,1.8,'#f8faff')
    c.beginPath();c.moveTo(24,0);c.lineTo(-17,-13);c.lineTo(-10,0);c.lineTo(-12,12);c.closePath()
    c.fillStyle='#fffaf2';c.fill();c.strokeStyle='#686e8a';c.lineWidth=1.7;c.stroke()
    c.beginPath();c.moveTo(-10,0);c.lineTo(22,0);c.lineTo(-3,5);c.lineTo(-12,12)
    c.fillStyle=accents[id];c.fill();c.stroke()
  })
  add('garden','种花',6.6,.79,'nature',(p,{n,r,bell,id})=>{
    const tend=bell(n,.06,.28,.44,.78)
    p.turn=.18*tend;p.lean+=.1*tend;p.sit=.91*tend;p.nod+=7*tend
    p.look=2.4;p.gaze=2.6;p.smile=bell(n,.58,.7,.84,.96)
    p.tilt+=.09*sin(r-.5);p.tail+=.23*tend;p.fin+=.16*p.smile
    if(id!=='deepseek'){
      const check=bell(n,.44,.49,.54,.58),bloom=bell(n,.69,.76,.89,1)
      p.nod-=7*check+12*bloom;p.tilt+=.12*check-.095*bloom
      p.lid=max(p.lid,bell(n,.79,.815,.86,.89))
    }
  })
  const [sequence,dragon,orange,whale]=typeof module==='undefined'
    ?[PetSequence,DragonActions,OrangeActions,WhaleActions]
    :[require('./sequence.js'),require('./dragon.js'),require('./orange.js'),require('./whale.js')]
  for(const [owner,register] of Object.entries({gpt:dragon,claude:orange,deepseek:whale})){
    register((group,key,label,seconds,still,pose,tool,beats)=>{
      Object.assign(add(key,label,seconds,still,group,pose,null,owner),{owner,tool,beats})
    },sequence.score)
  }
  // The same order indexes the contact sheets and the action picker.
  const keysFor=id=>Object.keys(catalog).filter(k=>!catalog[k].owner||catalog[k].owner===id)
  const walkSeconds=4*catalog.walk.seconds
  const walkSpeed=88*.91/catalog.walk.seconds
  // File names in the supplied dsh-pet 0.4.1 pack. These tracks are
  // served byte for byte, including their original transparent margins.
  const whaleFilms=Object.freeze({
    idle:'待机呼吸休闲',wave:'点击回应-元气挥手',think:'工作状态-思考冒泡',
    work:'写代码','tap-code':'工作状态-忙碌点按',rice:'吃白饭',cube:'原地专心玩魔方',
    'tail-tap':'用鲸鱼尾巴拍打地面',juggle:'三球抛接',filing:'工作状态-清点归档',pace:'工作状态-原地踱步张望',
    done:'工作状态-雀跃庆祝',ask:'东张西望',rethink:'深度思考碎碎念',daze:'碎碎念-发呆碎碎念',
    'sleep-start':'睡觉-开始','sleep-loop':'睡觉-循环','sleep-end':'睡觉-起来',sleep:'原地小憩沉眠',
    sleepy:'打瞌睡被惊醒',yawn:'哈欠连天',special:'鲸鱼吐泡泡特效',dance:'小幅度原地360度旋转展示',
    bow:'女仆屈膝礼仪',stretch:'超大伸懒腰',kitten:'撸猫',swing:'荡秋千',balloon:'吹气球',
    butterfly:'蝴蝶蜜蜂环绕头顶开花',gamepad:'玩游戏气急败坏',drag:'被鼠标拖拽悬空反馈'
  })
  const filmFor=(id,key)=>id==='deepseek'&&Object.hasOwn(whaleFilms,key)?whaleFilms[key]:null
  const transitions=Object.freeze({'sleep-start':1.4,'sleep-end':1.2,drag:3.2})
  const clipsFor=id=>[...keysFor(id),'walk-left','sleep-loop',...Object.keys(transitions)]
  // Keep all 241 frames at the supplied 24 fps. The original cel clock
  // remains independent so changing tempo never changes the atlas layout.
  const clipRate=24
  const filmSeconds=241/clipRate
  const tempo={idle:.50,'sleep-loop':.88,sleep:.84,walk:.8,'walk-left':.8,
    wave:.64,ask:.73,done:.76,think:.72,work:.74,dance:.76,peek:.77,
    'catch-comet':.7,'star-map':.74,'cloud-spin':.7,
    'leaf-waltz':.74,'moon-phase':.78,moth:.74}
  function tempoFor(key){
    if(Object.hasOwn(tempo,key))return tempo[key]
    return catalog[key].seconds>=9.5?1:catalog[key].seconds>=7?.81:.77
  }
  const sourceSeconds=key=>key==='walk'||key==='walk-left'?walkSeconds:
    key==='sleep-loop'?catalog.sleep.seconds:catalog[key].seconds
  // The scheduler and the video end on the same 24 fps frame boundary.
  const clipLength=seconds=>Math.round(seconds*clipRate)/clipRate
  const playSeconds=(id,key)=>filmFor(id,key)?filmSeconds:
    clipLength(Object.hasOwn(transitions,key)?transitions[key]:sourceSeconds(key)/tempoFor(key))
  const clockRate=(id,key)=>sourceSeconds(key)/playSeconds(id,key)
  return {catalog:Object.freeze(catalog),keysFor,groupsFor,walkSeconds,walkSpeed,filmFor,clipsFor,transitions,clipRate,
    sourceSeconds,playSeconds,clockRate}
})()
if(typeof module!=='undefined')module.exports=PetActions
