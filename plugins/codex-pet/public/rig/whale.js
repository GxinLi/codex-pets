'use strict'
// Whale — tabletop puzzles, field observations and games in the surf.
function WhaleActions(add,score){
  const {sin:s,cos:h,PI,abs}=Math,T=2*PI
  const lab=score(add,'studio'),dive=score(add,'world'),surf=score(add,'stage')
  lab('maze','走迷宫','think',5.6,.64,t=>[.45*s(2*t),0,4+2*h(3*t)],({box,line,poly,dot,ink,sky,white,rose},t,n)=>{
    box(0,60,117,79,white)
    poly([-40,21,-40,53,13,53,13,73,42,73],null,ink,4)
    poly([-36,99,-36,74,-12,74,-12,99],null,ink,4)
    poly([32,21,32,51,58,51],null,ink,4)
    const path=[[-48,30],[-48,63],[3,63],[3,86],[48,86]],u=3.99*n,i=Math.floor(u)
    const [x,y]=path[i],[a,b]=path[i+1]
    poly([...path.slice(0,i+1).flat(),x+(a-x)*(u-i),y+(b-y)*(u-i)],null,sky,6)
    dot(x+(a-x)*(u-i),y+(b-y)*(u-i),6,rose)
  })
  lab('abacus','拨算盘','idle',5,.42,t=>[.42*h(3*t),0,3+s(5*t),h(3*t),s(3*t)],({box,line,oval,ink,sky,gold,white},t)=>{
    box(0,62,133,80,white)
    for(let i=-2;i<=2;i++){
      const y=62+14*i
      line(-58,y,58,y)
      for(let j=0;j<5;j++)oval(12*j-24+21*s(2*t+i),y,6,8,i%2?sky:gold)
    }
  })
  lab('pendulum','牛顿摆','ask',4.4,.32,t=>[.48*s(3*t),0,2+h(6*t)],({at,line,dot,box,sky,ink,white},t)=>{
    box(0,32,116,8,ink)
    for(let i=-2;i<=2;i++){
      const a=i===-2?Math.max(0,s(3*t))*.95:i===2?Math.min(0,s(3*t))*.95:0
      at(18*i,32,a,()=>{line(0,0,0,57);dot(0,57,9,sky);dot(-3,54,3,white,null)})
    }
  })
  lab('tangram','拼七巧板','pray',5.4,.41,t=>[.42*h(t),0,4*s(2*t)],({at,poly,colors,white},t)=>{
    const pieces=[[-39,-39,39,-39,0,0],[-39,-39,0,0,-39,39],[39,-39,39,0,19.5,-19.5],
      [0,0,19.5,-19.5,39,0,19.5,19.5],[0,0,19.5,19.5,-19.5,19.5],
      [-39,39,-19.5,19.5,19.5,19.5,0,39],[39,0,39,39,0,39]]
    pieces.forEach((p,i)=>at(7*h(i)*h(t),62+7*s(i)*h(t),.09*h(t)*s(i),()=>poly(p,colors[i%5],white)))
  })
  lab('gears','校准齿轮','work',4.8,.42,t=>[.47+.27*s(3*t),0,3*h(2*t)],({at,dot,box,white,ink,sky,gold},t)=>{
    for(const k of [-1,1])at(96+17*k,29+17*k,k*t,()=>{
      for(let i=0;i<8;i++)at(0,0,i*PI/4,()=>box(0,21,9,11,ink,1))
      dot(0,0,21,k>0?sky:gold);dot(0,0,8,white)
    })
  })
  lab('scale','称量宝石','ask',5,.48,t=>[-.52*s(2*t),0,2*h(t)],({at,line,oval,gem,gold,sky,ink},t)=>{
    line(0,22,0,101,ink,6);line(-26,103,26,103,ink,6)
    const a=.24*s(2*t)
    at(0,36,a,()=>line(-70,0,70,0,ink,5))
    for(const k of [-1,1]){
      const x=k*62*h(a),y=36+k*62*s(a)
      for(const j of [-1,1])line(x,y,x+j*22,y+44)
      gem(x,y+34,14,k<0?sky:gold);oval(x,y+46,27,6,gold)
    }
  })
  lab('logic-grid','填格推理','think',5.2,.57,t=>[.31*s(3*t),0,4+2*h(4*t)],({box,dot,line,white,sky,rose},t)=>{
    box(0,59,95,89,white)
    for(const k of [-1,1]){line(k*15,17,k*15,101);line(-45,59+k*14,45,59+k*14)}
    for(let i=-1;i<=1;i++){
      dot(i*30,59+i*28,6+3*s(2*t+i),null,sky,5)
      for(const k of [-1,1])line(i*30+k*7,52+((i+3)%3-1)*28,i*30-k*7,66+((i+3)%3-1)*28,rose,4)
    }
  })
  lab('lens','找线索','idle',4.4,.46,t=>[.3*h(t),0,3+h(2*t),.6,1],({at,dot,line,poly,white,ink,sky},t)=>{
    for(let i=-2;i<=2;i++){dot(i*36,63,6,ink);dot(i*36+6,54,3,ink)}
    at(65*h(t),58+5*s(3*t),-.21,()=>{
      line(17,17,38,46,ink,10);dot(0,0,30,'#ace0ff96',ink,5)
      poly([-20,-7,-16,-15,-9,-20],null,white,4)
    })
  })
  lab('sort','排序小柱','work',5,.54,t=>[.3*s(2*t),0,4+2*h(3*t)],({box,line,colors,white},t)=>{
    line(46,89,139,89,white,5)
    for(let i=0;i<5;i++){
      const size=44+25*h(t+i*.66)
      box(58+17*i,88-size/2,14,size,colors[i],2)
    }
  })
  lab('cube','转魔方','pray',4.8,.39,t=>[.57*h(2*t),0,3*s(3*t)],({at,box,colors,ink},t)=>{
    at(0,62,.12*s(2*t),()=>{
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
        box(25*j+(i?0:8*h(4*t)),25*i,24,24,colors[(i*3+j+6)%5])
    })
  })
  lab('hourglass','沙漏计时','think',5.6,.46,t=>[.44*h(t),0,4*s(t)],({at,box,poly,dot,stream,gold,sky,white},t,n)=>{
    at(-98,34,PI*(1-h(t))*.5,()=>{
      poly([-25,-34,25,-34,-25,34,25,34],'#c7efffe0')
      for(const k of [-1,1]){
        box(0,k*37,65,10,sky)
        poly([-21,32*k,21,32*k,0,k*(16+12*k*h(t))],gold,null)
      }
      stream(4,3,u=>dot(0,22*u,2,gold,null))
    })
  })
  lab('magnet','磁铁实验','wave',4.6,.42,t=>[.5+.21*s(2*t),0,2*h(3*t)],({at,line,arc,box,rose,sky,white,ink},t)=>{
    at(97,13,.25*s(2*t),()=>{
      arc(0,0,23,PI,T,rose,15)
      for(const k of [-1,1]){
        line(23*k,0,23*k,27,k<0?sky:rose,15);box(23*k,33,17,12,white)
        box(23*k,61+16*h(3*t+k),10,22,sky)
      }
    })
  })
  lab('binary','开关阵列','work',4.8,.61,t=>[.32*h(3*t),0,4+h(5*t)],({box,dot,line,mint,ink,white},t)=>{
    box(-93,32,79,91,ink)
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const x=-116+23*i,y=3+28*j,a=s((i+1)*t+j*2)
      box(x,y,17,23,'#6a91be');dot(x,y-5*a,7,a>0?mint:white)
    }
  })
  lab('waveform','描正弦波','ask',5,.41,t=>[.61*s(t),0,3*h(3*t)],({box,line,poly,mint,ink,sky},t)=>{
    box(0,65,134,73,ink,8)
    for(let j=-2;j<=2;j++)line(j*24,35,j*24,95,'#637eaa')
    line(-63,65,63,65,sky)
    const a=[]
    for(let i=-60;i<=60;i+=2)a.push(i,65+23*s(.11*i+3*t))
    poly(a,null,mint,4)
  })
  lab('domino','推多米诺','kick',4.2,.37,t=>[-.57*h(t),3*s(t)**2,2+s(t)],({at,box,dot,white,ink},t,n)=>{
    for(let i=0;i<8;i++){
      const k=Math.min(1,Math.max(0,n*10-i))
      at(-118+29*i,104,k*1.05,()=>{
        box(0,-23,18,45,white,3)
        for(let j=0;j<3;j++)dot(0,-11-j*12,2,ink)
      })
    }
  })
  lab('compass','圆规画圆','think',5.2,.77,t=>[.3*h(t),0,4+s(2*t)],({line,dot,arc,box,white,ink,sky,gold},t)=>{
    box(0,61,110,91,white)
    const x=35*s(t),y=61-35*h(t)
    arc(0,61,35,-PI/2,t-PI/2,sky,4)
    line(0,61,x/2,21,ink,5);line(x/2,21,x,y,ink,5);dot(x/2,21,6,gold)
  })

  dive('submarine','潜艇巡逻','work',5.2,.6,t=>[.2*s(t),0,3*h(3*t)],({at,oval,poly,line,dot,gold,sky,ink,bubble,stream},t)=>{
    at(73*h(t),87+10*s(2*t),-.13*s(t),()=>{
      poly([-29,-3,-52,-18,-52,18,-29,3],sky)
      line(0,-14,0,-32,ink,6);line(0,-32,11,-32,ink,6)
      oval(0,0,43,20,gold);for(const j of [-1,0,1])dot(j*19,0,7,sky)
    })
    stream(4,2,u=>bubble(-104-19*u,73-69*u,5+6*u))
  })
  dive('jellyfish','跟水母漂','idle',5.2,.36,t=>[.46*s(t),6*s(t)**2,-3*h(t)],({at,curve,oval,dot,ink,lilac,rose},t)=>{
    at(-99+9*h(t),-37+43*s(t),.14*h(2*t),()=>{
      for(let j=-2;j<=2;j++)curve(j*9,0,j*12+17*s(3*t+j),30,j*11+9*h(3*t+j),55+7*s(t+j),lilac,5)
      oval(0,0,32+3*s(3*t),25,lilac);oval(0,12,30,9,rose)
      for(const k of [-1,1])dot(9*k,-4,3,ink)
    })
  })
  dive('reef','培育珊瑚','garden',5.4,.5,t=>[-.4+.21*s(2*t),0,3+h(t)],({curve,line,dot,rose,gold,sky},t)=>{
    for(let j=-1;j<=1;j++){
      const x=-96+26*j,y=47+27*h(t+j),color=[rose,sky,gold][j+1]
      curve(-93,102,x,95,x,y,color,11)
      for(const k of [-1,1])line(x,y+25,x+13*k,y+12,color,7)
      dot(x,y,6,color)
    }
  })
  dive('pearl','开蚌取珠','pray',5,.47,t=>[.26*s(2*t),0,5*h(t)],({oval,at,line,dot,lilac,rose,white,sky,spark},t)=>{
    const k=.5-.5*h(t)
    oval(0,68-29*k,46,8+24*k,rose)
    for(let i=-3;i<=3;i++)line(0,68,12*i,65-44*k,white)
    dot(0,75-27*k,20,sky);spark(-9,71-27*k,9,white,t)
    oval(0,84,51,17,lilac)
  })
  dive('school','数鱼群','think',5.8,.55,t=>[.65*s(2*t),0,4*h(2*t)],({at,oval,poly,dot,stream,colors,ink},t)=>{
    stream(8,1,(u,i,k)=>at(k*(222*u-111),22+25*(i%4)+6*s(3*t+i),k>0?0:PI,()=>{
      poly([-11,0,-24,-10,-24,10],colors[i%5]);oval(0,0,15,10,colors[i%5]);dot(7,-1,2,ink)
    }))
  })
  dive('octopus','握章鱼爪','wave',4.6,.43,t=>[.44*s(3*t),0,3*h(t),0,1],({at,curve,oval,dot,arc,rose,ink,white},t)=>{
    at(95,39+15*s(2*t),.13*s(2*t),()=>{
      for(let i=-3;i<=3;i++)curve(i*6,13,i*14,53+15*s(3*t+i),i*15,27+15*s(3*t+i),rose,9)
      oval(0,0,32,30,rose);for(const k of [-1,1])dot(k*12,-2,4,ink)
      arc(0,6,7,0,PI,white,3)
    })
  })
  dive('turtle','陪海龟游','idle',5.6,.59,t=>[.48*h(t),3*s(2*t),3+h(2*t)],({at,oval,dot,poly,mint,ink,gold},t)=>{
    at(76*h(t),61+13*s(2*t),.1*h(2*t),()=>{
      for(const k of [-1,1])for(const j of [-1,1])oval(21*k,16*j,8,19,mint,k*j*.6+.51*s(3*t))
      dot(37,0,13,mint);dot(41,-4,2,ink);oval(0,0,31,24,'#61aa91')
      poly([-12,-13,7,-13,20,0,8,13,-12,13,-21,0],mint,gold)
    })
  })
  dive('angler','探灯笼鱼','ask',5,.42,t=>[-.58+.23*h(2*t),0,2*s(3*t)],({at,oval,dot,curve,poly,sky,ink,gold,white},t)=>{
    at(-94,8+26*h(t),.11*s(2*t),()=>{
      poly([-22,0,-44,-17,-44,17],sky);oval(0,0,31,24,ink)
      dot(13,-6,9,white);dot(16,-6,4,ink)
      curve(-6,-21,14,-75,35,-37,ink,3)
      dot(35,-37,15+4*s(3*t),'#fff5b17a',null);dot(35,-37,9,gold)
    })
  })
  dive('sonar','声呐探测','work',5,.41,t=>[.35*h(2*t),0,3+s(t)],({dot,line,ink,mint,sky,white},t)=>{
    const x=98,y=5
    dot(x,y,43,ink,white);for(let i=1;i<=3;i++)dot(x,y,13*i,null,sky,1.5)
    line(x,y,x+41*h(2*t),y+41*s(2*t),mint,4)
    dot(x+21,y-19,4+2*h(2*t),mint);dot(x-10,y+10,4,white)
  })
  dive('anchor','起锚','kick',5,.36,t=>[-.57*s(t),4*s(t)**2,3*h(2*t)],({at,line,arc,dot,poly,ink,sky},t)=>{
    at(-92,22+39*h(t),.19*s(2*t),()=>{
      line(0,-38,0,37,ink,8);line(-21,-15,21,-15,ink,7)
      dot(0,-41,10,null,ink,6);arc(0,3,34,0,PI,ink,7)
      for(const k of [-1,1])poly([k*21,12,k*41,9,k*37,-8],sky)
    })
  })
  dive('treasure','发现宝箱','clap',4.8,.53,t=>[.2*h(t),3*s(t),4*h(t)],({box,dot,spark,gem,gold,rose,sky,white},t)=>{
    box(0,50+24*h(t),98,34,'#ae754b',12)
    for(let i=-2;i<=2;i++)gem(i*17,61+11*h(2*t+i),16,i%2?rose:sky)
    box(0,83,103,43,'#b97d50');box(0,80,21,26,gold)
    spark(24,30,13,white,t)
  })
  dive('diver','戴潜水镜','idle',5,.39,t=>[.51*s(t),6*s(t)**2,2*h(3*t)],({joint,box,line,arc,sky,ink,gold,bubble,stream},t)=>{
    const [x,y]=joint(164,152)
    box(x,y,101,43,'#96ddff50',19,ink,5)
    line(x+49,y+2,x+64,y+2,sky,7);line(x+64,y+2,x+64,y-49,sky,9)
    box(x+64,y-50,17,10,gold)
    stream(5,2,(u,i)=>bubble(x+67+12*s(t+i),y-56-49*u,4+6*u))
  })
  dive('seaweed','海草摇摆','dance',5.4,.33,t=>[.8*s(2*t),0,2*h(4*t)],({curve,leaf,mint,sky},t)=>{
    for(const k of [-1,1])for(let i=-1;i<=1;i++){
      const x=97*k+19*i,y=41*i,shift=18*s(2*t+i)
      curve(x,107,x-21*s(2*t+i),50,x+shift,y,i?mint:sky,7)
      leaf(x+shift,y,24,-1.5+.35*s(2*t+i))
    }
  })
  dive('ray','看蝠鲼','think',5.4,.34,t=>[.41*h(2*t),0,-2+h(t)],({at,curve,poly,oval,dot,sky,ink,white},t)=>{
    at(81*s(t),-96+15*h(2*t),.21*h(t),()=>{
      const wing=-27*h(3*t)
      curve(0,11,14,30,34*s(2*t),45,ink,3)
      poly([-53,wing,-9,-18,9,-18,53,wing,0,24],sky)
      oval(0,4,15,9,white);for(const k of [-1,1])dot(9*k,1,2,ink)
    })
  })
  dive('current','测洋流','work',4.8,.41,t=>[-.37*h(3*t),0,2*s(2*t)],({poly,sky,white,mint},t)=>{
    for(let j=0;j<3;j++){
      const pts=[]
      for(let i=0;i<=40;i++)pts.push(-133+6*i,58+j*18+7*s(i*.3+t*2+j))
      const [x,y]=pts.slice(-2)
      poly(pts,null,white,8);poly(pts,null,j%2?mint:sky,4)
      poly([x,y-9,x+19,y,x,y+9],j%2?mint:sky)
    }
  })
  surf('surfboard','踩浪板','kick',4.4,.32,t=>[.84*s(2*t),7*s(2*t)**2,2*h(t)],({at,oval,poly,line,white,sky,gold},t)=>{
    at(15*s(2*t),95,.14*s(2*t),()=>{
      oval(0,0,105,15,gold);line(-71,0,71,0,white,5)
    })
    const wave=[]
    for(let j=0;j<=32;j++)wave.push(-137+j*8.5,113+8*s(3*t+j*.54))
    poly(wave,null,white,12);poly(wave,null,sky,7)
  })
  surf('beach-ball','颠沙滩球','kick',4,.33,t=>[-.7+.33*s(2*t),5*h(3*t),3*h(3*t)],({at,dot,poly,white,colors},t)=>{
    at(-93+16*h(3*t),69-122*abs(s(1.5*t)),3*t,()=>{
      dot(0,0,30,white)
      for(let i=0;i<5;i++)at(0,0,i*T/5,()=>poly([0,0,-9,-27,9,-27],colors[i],null))
      dot(0,0,6,white)
    })
  })
  surf('sandcastle','筑沙堡','pray',5.4,.56,t=>[.34*h(3*t),0,3+h(2*t)],({box,poly,line,ink,gold,rose},t)=>{
    box(0,88,118,38,gold);box(0,93,22,26,ink,9)
    for(const i of [-1,0,1]){
      const y=44+14*i*i+7*h(2*t+i)
      box(i*42,(y+75)/2,31,75-y,gold);box(i*42,y,38,12,gold)
    }
    line(0,37,0,2);poly([0,2,27,10+5*s(4*t),0,21],rose)
  })
  surf('shells','贝壳排队','ask',5,.42,t=>[.52*h(t),0,3+h(3*t)],({at,oval,line,colors,white},t)=>{
    for(let i=0;i<5;i++)at(i*48-96,76+12*s(t+i),.25*h(2*t+i),()=>{
      oval(0,0,21,19,colors[i])
      for(let j=-2;j<=2;j++)line(0,17,j*8,-11+2*j*j,white,2)
    })
  })
  surf('kite-fish','放风筝鱼','wave',5.4,.35,t=>[.58+.18*h(t),2*s(t),-3],({joint,at,curve,oval,poly,dot,sky,white,ink,rose},t)=>{
    const [x,y]=joint(229,181,'hand'),u=101+8*h(t),v=-89+18*s(2*t)
    curve(x,y,126,-23,u-23,v)
    at(u,v,.35*s(2*t),()=>{
      poly([14,0,42,-16,35,0,42,16],rose);oval(0,0,30,17,sky)
      dot(-16,-3,8,white);dot(-17,-3,3,ink)
      for(let i=0;i<3;i++)oval(i*8,0,3,11,white)
    })
  })
  surf('boat','扬帆','idle',5,.45,t=>[.62*s(2*t),2*h(2*t),2*s(t)],({at,poly,line,curve,rose,white,sky,ink},t)=>{
    at(56*s(t),82+6*h(3*t),.14*h(2*t),()=>{
      poly([-62,-8,60,-8,40,16,-41,16],sky)
      line(0,-74,0,-8,ink,4);poly([4,-70,48,-17,4,-17],white);poly([-4,-56,-4,-17,-39,-17],rose)
      curve(-62,18,0,29,62,17,white,4)
    })
  })
  surf('lighthouse','守灯塔','read',5.8,.32,t=>[.35*h(t),0,-3*s(t)],({poly,box,dot,gold,rose,white},t)=>{
    poly([102,-17,106-160*s(t)**2,-56,106-160*s(t)**2,-10], '#fff49a80',null)
    poly([85,91,91,-12,114,-12,124,91],white)
    for(const i of [8,46])box(102,i,31,17,rose)
    box(102,-17,39,25,gold);poly([76,-31,102,-57,128,-31],rose)
  })
  surf('buoy','抛救生圈','wave',4.6,.43,t=>[.57*s(t),4*h(2*t),3*s(t)],({at,dot,arc,rose,white,ink},t)=>{
    at(91*s(t),49+18*h(2*t),2*t,()=>{
      dot(0,0,39,null,ink,23);dot(0,0,39,null,white,19)
      for(let i=0;i<4;i++)arc(0,0,39,i*PI/2,i*PI/2+.68,rose,18)
    })
  })
  surf('bottle','捞漂流瓶','ask',5,.43,t=>[-.52*s(t),0,3*h(2*t)],({at,box,oval,line,white,sky,mint,gold},t)=>{
    at(-85*s(t),54+6*h(3*t),.46*h(2*t),()=>{
      box(0,-34,26,38,mint);box(0,-56,30,17,gold)
      box(0,12,53,71,'#92d9f9d6',17)
      box(0,9,32,43,white);for(let i=0;i<3;i++)line(-9,1+i*8,9,1+i*8,sky)
    })
  })
  surf('beach-umbrella','撑遮阳伞','idle',5.4,.46,t=>[.44*h(t),0,2*s(2*t),0,1],({at,line,arc,poly,gold,white,rose,ink},t)=>{
    at(89,92,.05*s(3*t),()=>{
      line(0,10,0,-140,ink,6)
      for(let j=0;j<5;j++){
        const a=-56+j*22
        poly([0,-157,a,-109,a+11,-103,a+22,-109],j%2?rose:white)
      }
    })
  })
  surf('crab','学螃蟹走','dance',4.2,.31,t=>[s(3*t),4*h(6*t),3*s(3*t),1,1],({at,oval,dot,line,rose,white,ink},t)=>{
    at(90*s(2*t),82,0,()=>{
      for(const k of [-1,1]){
        for(let j=0;j<3;j++)line(14*k,4,k*(22+11*j),22+5*s(6*t+j),rose,6)
        line(k*20,0,k*34,-21,ink,5);dot(k*36,-22+4*s(6*t),11,rose)
      }
      oval(0,0,28,18,rose)
      for(const k of [-1,1]){dot(10*k,-8,8,white);dot(10*k,-8,3,ink)}
    })
  })
  surf('skipping','打水漂','wave',4.4,.47,t=>[.5*s(2*t),0,3*h(4*t)],({oval,sky,ink,white},t,n)=>{
    for(let i=0;i<5;i++){
      const f=(5*n-i)/2
      if(f>0&&f<1)oval(97-47*i,89,9+25*f,6*f,null,0,sky,4*s(PI*f))
    }
    oval(97-235*n,83-69*abs(s(5*PI*n)),12,6,ink,t*4,white)
  })
  surf('waterwheel','推水车','work',5,.48,t=>[.38+.2*s(3*t),0,3+h(3*t)],({at,dot,line,box,stream,bubble,sky,gold,ink},t)=>{
    at(96,45,t*2,()=>{
      dot(0,0,36,null,ink,6)
      for(let i=0;i<8;i++)at(0,0,PI*i/4,()=>{line(0,0,38,0,ink,4);box(40,0,12,21,sky)})
      dot(0,0,11,gold)
    })
    stream(4,2,u=>bubble(82+35*u,90+18*u,7))
  })
  surf('bubble-rings','吐泡泡圈','special',5.2,.43,t=>[.23*s(2*t),0,-3+2*s(t)],({stream,oval,sky,white,bubble},t)=>{
    stream(4,1,(u,i)=>{
      const x=11+96*u,y=-11-96*u+4*h(3*t+i),d=9+22*u
      oval(x,y,d,d*.65,null,-.33,sky,6);oval(x,y,d,d*.65,null,-.33,white,2)
      bubble(x-d,y,5)
    })
  })
  surf('whirlpool','卷小漩涡','kick',4.4,.55,t=>[.66*h(3*t),6*s(2*t)**2,4*h(t)],({poly,sky,white,mint,bubble},t)=>{
    for(let j=0;j<3;j++){
      const pts=[]
      for(let i=0;i<90;i++){
        const a=t*3+i*.11+T*j/3
        pts.push((5+1.29*i)*h(a),81+.33*i*s(a))
      }
      poly(pts,null,[white,sky,mint][j],5);bubble(...pts.slice(-2),7)
    }
  })
}
if(typeof module!=='undefined')module.exports=WhaleActions
