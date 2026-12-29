'use strict'
// White dragon — colour experiments, flight and a tiny magic show.
function DragonActions(add,score){
  const {sin:s,cos:h,PI,abs}=Math,T=2*PI
  const make=score(add,'studio'),skyward=score(add,'world'),perform=score(add,'stage')

  make('palette','调色盘','ask',4.6,.32,t=>[.55*s(3*t),0,3+h(3*t),1,s(t)],({at,oval,dot,line,colors,white,ink},t)=>{
    at(0,54,-.21+.12*s(t),()=>{
      oval(0,0,47,30,'#f6d6a4');oval(25,7,9,6,white)
      colors.forEach((color,i)=>dot(-30+13*i,-5-12*s(i*.74),6,color,white))
      const x=-11+18*h(3*t),y=5+7*s(3*t)
      line(x,y,x+53,y-33,ink,7);line(x,y,x+53,y-33,white,4);oval(x,y,10,5,colors[4],-.5)
    })
  })
  make('ink-mix','调魔法墨水','pray',5,.58,t=>[.5*h(2*t),2*s(t),5*s(2*t)],({box,oval,dot,stream,spark,sky,rose,lilac,white},t)=>{
    box(0,55,65,56,lilac,20);oval(0,32,29,7,white);oval(0,32,20,4,lilac)
    stream(6,2,(u,i,k)=>dot(k*37*(1-u),4+30*u,5,i%2?sky:rose))
    stream(6,1,(u,i,k)=>spark(k*(46+42*u),39-125*u,7+3*h(t+i),lilac,t))
  })
  make('swatch','展开色卡','idle',4.4,.5,t=>[.45*s(t),0,4*h(2*t),1-h(t),1-h(t)],({at,box,dot,colors,white,gold},t)=>{
    colors.forEach((color,i)=>at(0,82,(i-2)*(.34-.26*h(t)),()=>{
      box(0,-33,26,74,white);box(0,-49,20,32,color,2,null);dot(0,-5,4,gold)
    }))
  })
  make('windmill','转彩风车','wave',4,.35,t=>[-.65+.3*s(t),3*s(3*t),-3,1,0],({joint,line,at,poly,dot,gold,colors},t)=>{
    const [x,y]=joint(80,160,'hand')
    line(x,y,x-28,y-49,'#8b604d',4)
    at(x-28,y-49,3*t+.6*s(t),()=>{
      for(let j=0;j<4;j++)at(0,0,j*PI/2,()=>poly([0,0,-27,-24,-4,-36,5,-14],colors[j]))
      dot(0,0,6,gold)
    })
  })
  make('crane','放纸鹤','clap',5.2,.45,t=>[s(t),4*s(t)**2,4*h(t),0,1],({at,poly,white,lilac,rose,stream,spark},t)=>{
    at(96*s(t),27-70*(1-h(t)),-.25*s(t),()=>{
      poly([-32,-18,4,2,17,-23,30,-15,19,-16,12,9,-6,14],white)
      poly([-10,8,-22,-9-21*s(6*t),11,4],lilac)
    })
    stream(6,1,(u,i,k)=>spark(k*(41+64*u),50-139*u,6,rose,t))
  })
  make('paper-cut','剪窗花','think',4.8,.42,t=>[.4*h(4*t),0,3+2*s(4*t)],({at,poly,box,dot,line,rose,white,sky,ink},t)=>{
    at(-12,53,.11*h(t),()=>{
      box(0,0,71,71,rose,6)
      for(let j=0;j<8;j++)at(0,0,j*PI/4,()=>poly([0,-6,6,-18,0,-32,-6,-18],white,null))
    })
    at(39,52+27*s(t),-.22,()=>{
      for(const k of [-1,1]){const v=k*(7+5*s(6*t));line(-17,-v,19,v,ink,5);dot(20,v,7,sky)}
    })
  })
  make('snapshot','拍立得','idle',4.2,.49,t=>[-.58*s(2*t),2*h(2*t),3*s(t),1,1],({box,dot,spark,line,lilac,sky,ink,white,gold},t)=>{
    const y=37+21*(1-h(t))
    box(0,y,48,54,white);box(0,y-5,40,34,sky);spark(0,y-4,12,gold,t)
    box(0,33,82,48,lilac,9);box(-22,7,20,8,gold);line(-27,51,27,51)
    dot(5,31,19,white);dot(5,31,14,ink);dot(0,26,6,sky,null)
    spark(48,9,16*s(2*t)**6,white,t)
  })
  make('potter','拉坯做花瓶','ask',5.4,.55,t=>[.65*s(2*t),0,4+3*h(t),s(2*t),-s(2*t)],({oval,box,line,rose,white,gold},t)=>{
    const y=43+21*h(t)
    oval(0,88,55,10,'#b88175');box(0,(75+y)/2,32,75-y,rose)
    oval(0,68,34,23,'#f4ae8b');oval(0,y,21,6,white);oval(0,y,13,3,'#b47068')
    for(let j=0;j<4;j++)line(-25+j*12+6*h(6*t),65,-20+j*12+6*h(6*t),73,gold,4)
  })
  make('light-pen','光笔画心','pray',4.6,.64,t=>[.7*s(t),1-h(t),2*s(2*t)],({at,poly,line,spark,rose,white,lilac},t,n)=>{
    const pts=[]
    for(let i=0;i<=42;i++){
      const a=T*n*i/42
      pts.push(4*16*s(a)**3,46-3.4*(13*h(a)-5*h(2*a)-2*h(3*a)-h(4*a)))
    }
    poly(pts,null,white,9);poly(pts,null,rose,5)
    at(...pts.slice(-2),.2*s(t),()=>{line(0,0,30,-24,lilac,7);spark(0,0,10)})
  })
  make('blocks','搭积木桥','think',5,.52,t=>[.84*s(t),0,3+2*h(3*t)],({box,colors,poly,gold},t)=>{
    for(const k of [-1,1])for(let i=0;i<2;i++)box(k*47,86-i*26,29,26,colors[2+i+k])
    box(0,28-16*h(t),124,17,gold)
    poly([-23,19-16*h(t),0,-5-16*h(t),23,19-16*h(t)],colors[0])
  })
  make('rainbow','涂彩虹','paint',5.2,.56,t=>[.35*s(3*t),0,h(4*t)*4],({arc,colors,oval,white},t)=>{
    const span=PI*(.56-.44*h(t))
    colors.forEach((v,i)=>arc(77,13,35-i*5,PI,PI+span,v,5))
    oval(49,13,14,7,white);oval(108,13,13,7,white)
  })
  make('stamp','盖星星印章','ask',3.8,.38,t=>[.42*h(t),0,6*s(2*t)**4,1,1],({box,oval,spark,lilac,gold,white},t)=>{
    box(0,79,105,41,white);spark(0,79,19,gold,0,5)
    const y=68-49*s(2*t)**2
    box(0,y-11,18,28,lilac);oval(0,y-25,16,11,gold);box(0,y,49,14,lilac)
  })
  make('clockwork','拧发条','work',4.2,.34,t=>[.42*s(4*t),0,-3*h(t)],({at,line,box,dot,ink,gold,white,sky},t)=>{
    at(96,52,0,()=>{
      line(0,-25,0,-45,ink,5)
      for(const k of [-1,1])dot(k*10*h(4*t),-47,9,gold)
      box(0,0,60,50,sky,13);dot(0,0,20,white)
      line(0,0,14*s(3*t),-14*h(3*t),ink,4);dot(0,0,4,gold)
    })
  })
  make('marionette','提线小木偶','wave',5,.37,t=>[-.4+.44*s(2*t),2*s(3*t),3*h(2*t)],({at,line,dot,box,white,rose,gold,ink},t)=>{
    at(-104,9+7*h(2*t),.13*s(t),()=>{
      line(-26,-9,26,-9,ink,5)
      for(const k of [-1,1]){
        const y=47+k*14*s(3*t)
        line(k*23,-9,k*25,y,white,1.8);line(0,48,k*25,y,ink,5)
        line(0,67,k*11,85+k*8*s(3*t),ink,5)
      }
      box(0,55,24,25,rose);dot(0,30,17,gold);for(const k of [-1,1])dot(6*k,29,2,ink)
    })
  })
  make('prism','三棱镜','pray',4.8,.55,t=>[-.62*h(t),3*s(t),3*s(3*t)],({line,poly,white,sky,colors},t)=>{
    line(-120,44+14*s(t),-14,53,white,6)
    poly([0,8,40,78,-40,78],'#c3eaffdc')
    poly([0,8,0,67,40,78],sky,white)
    colors.forEach((v,i)=>line(18,54,130,16+19*i+14*h(t),v,6))
  })
  make('robot','调试小机器人','work',5.4,.4,t=>[.52+.38*h(t),0,3*h(3*t)],({at,box,line,dot,arc,white,lilac,rose,ink,sky},t)=>{
    at(98,52+7*h(3*t),.12*s(3*t),()=>{
      line(0,-29,0,-46);dot(0,-47,6,rose);box(0,15,33,36,lilac)
      for(const k of [-1,1])line(k*15,14,k*30,11+k*12*s(4*t),ink,6)
      box(0,-11,60,42,white,11);box(0,-11,48,27,ink,9)
      for(const k of [-1,1])arc(k*10,-9,5,PI,T,sky,3)
      dot(0,21,5,rose)
    })
  })

  skyward('rocket','发射火箭','ask',4.6,.38,t=>[.7,4*s(t)**2,5*h(t)],({at,poly,dot,oval,rose,gold,white,sky,stream},t,n)=>{
    at(103+5*s(3*t),81-192*n,.1*s(2*t),()=>{
      poly([-27,30,-13,0,13,0,27,30,0,17],rose)
      poly([-9,16,0,40+7*s(14*t),9,16],gold)
      oval(0,-5,16,30,white);poly([-14,-20,0,-40,14,-20],rose);dot(0,-3,9,sky)
    })
    stream(6,2,(u,i,k)=>oval(103+21*k*u,66+36*u,8+9*u,7+8*u,white))
  })
  skyward('orbit','排布行星','think',5.6,.35,t=>[s(t),0,3*h(2*t)],({oval,dot,colors,gold,ink,white},t)=>{
    dot(0,56,21,gold);for(let i=0;i<3;i++){
      const a=t*(i+1)+2*i,d=47+30*i
      oval(0,56,d,d*.34,null,0,ink,1.3)
      dot(d*h(a),56+d*.34*s(a),11-2*i,colors[i+2],white)
    }
  })
  skyward('comet','追彗星','kick',4,.27,t=>[.8*s(2*t),7*s(t)**2,5*h(t)],({line,spark,stream,lilac,sky,white},t,n)=>{
    const x=232*n-116,y=-115+52*(2*n-1)**2
    for(let j=0;j<3;j++)line(x-27,y-11+j*10,x,y,[white,lilac,sky][j],6)
    spark(x,y,21,white,t,5)
    stream(8,1,(u,i,k)=>spark(k*(86+29*u),42-117*u,7,sky,t))
  })
  skyward('saturn','转土星环','pray',5,.34,t=>[-.45*h(t),2*s(t),4*h(2*t)],({at,dot,oval,arc,gold,lilac,white},t)=>{
    at(0,56+6*s(t),.46*s(t),()=>{
      dot(0,0,33,lilac);arc(0,0,24,3.6,4.7,white,4)
      oval(0,0,70,12,null,0,gold,7);dot(69*h(3*t),12*s(3*t),9,white)
    })
  })
  skyward('moon-boat','乘月亮船','swing',5.6,.47,t=>[.5*s(2*t),0,3*h(t)],({c,spark,stream,gold,ink,at},t)=>{
    at(13*s(2*t),63,.14*h(2*t),()=>{
      c.beginPath();c.moveTo(-99,-19);c.bezierCurveTo(-62,39,59,47,99,-19)
      c.bezierCurveTo(67,75,-74,75,-99,-19);c.fillStyle=gold;c.fill();c.strokeStyle=ink;c.lineWidth=3;c.stroke()
    })
    stream(9,1,(u,i,k)=>spark(k*(76+35*u),-114+158*u,9,gold,t))
  })
  skyward('constellation','连星成座','idle',5.4,.76,t=>[s(t),0,-3*h(t),1,0],({spark,line,sky,gold},t,n)=>{
    const a=[[-114,44],[-125,-16],[-94,-67],[-76,-126],[1,-136],[85,-122],[109,-65],[125,-18]]
    for(let i=0;i<a.length;i++){
      if(i){const k=Math.max(0,Math.min(1,n*10-i+1)),[x,y]=a[i-1]
        line(x,y,x+(a[i][0]-x)*k,y+(a[i][1]-y)*k,sky,3)}
      spark(...a[i],9+3*h(2*t-i),gold,t,5)
    }
  })
  skyward('telescope','架望远镜','think',5.2,.44,t=>[.62+.26*h(t),0,-3*s(2*t)],({at,box,line,oval,sky,gold,lilac,ink},t)=>{
    for(const k of [-1,1])line(86,3,86+k*32,104,ink,5)
    at(86,0,-.58+.2*s(2*t),()=>{
      box(0,0,75,24,lilac);box(26,0,43,35,gold);oval(47,0,7,18,sky)
    })
  })
  skyward('nebula','收集星云','clap',4.8,.47,t=>[.48*s(2*t),3*s(t),2*h(4*t)],({box,dot,stream,spark,lilac,sky,gold,white},t)=>{
    box(0,62,72,65,'#8463bbce',20);box(0,27,55,12,gold)
    stream(18,2,(u,i,k)=>{
      const x=k*(110-94*u)+12*h(2*t+i),y=-80+148*u
      dot(x,y,5+5*u,i%2?lilac:sky,white);spark(x,y,6,white,t)
    })
  })
  skyward('ufo','召唤飞碟','wave',4.4,.4,t=>[.78*s(t),5*s(2*t)**2,-3],({at,oval,dot,line,poly,sky,lilac,gold,rose},t)=>{
    at(102+10*s(2*t),-58+24*h(t),.12*h(3*t),()=>{
      poly([-9,4,-25,68,26,68,9,4],'#ffe6a381',null)
      oval(0,-6,18,18,sky);oval(0,3,34,12,lilac)
      for(let i=-1;i<2;i++)dot(18*i+3*s(3*t),5,4,i?rose:gold)
    })
  })
  skyward('satellite','卫星巡航','work',5,.4,t=>[.23*h(3*t),0,-2*s(2*t)],({at,box,line,dot,sky,ink,white,gold},t)=>{
    at(96+9*s(t),-56+26*h(t),.39*s(2*t),()=>{
      for(const k of [-1,1]){
        box(k*29,0,26,22,sky,1);line(16*k,0,42*k,0,white)
        for(let j=0;j<2;j++)line(k*(24+10*j),-11,k*(24+10*j),11,white)
      }
      box(0,0,28,35,white);line(0,-17,0,-31,ink,3);dot(0,-31,6,gold)
    })
  })
  skyward('cloud-hop','云朵跳格','jump',4,.32,t=>[s(2*t),14*s(2*t)**2,4*h(4*t)],({oval,dot,sky,white},t)=>{
    for(let i=-1;i<=1;i++){
      const x=i*85,y=94+9*h(2*t+i)
      oval(x,y,37,13,sky);dot(x,y-9,17,white);oval(x,y,33,10,white,0,null)
    }
  })
  skyward('meteor-net','网住流星','wave',4.4,.49,t=>[-.7+.36*s(t),3*h(2*t),3*s(2*t),1],({at,line,oval,spark,sky,white,gold},t)=>{
    at(-84,-21,.34*s(2*t),()=>{
      line(18,19,-15,-25,white,6);oval(-16,-45,29,30,'#aeedffbd')
      for(let j=-1;j<2;j++)line(-16+j*14,-68,-16+j*11,-22,sky)
      spark(-16,-64-24*h(t),19,gold,t,5)
    })
  })
  skyward('aurora','唤极光','dance',5.2,.43,t=>[.74*s(2*t),4*h(3*t),-2*h(t)],({poly,lilac,mint,sky},t)=>{
    for(let j=0;j<3;j++){
      const pts=[]
      for(let i=0;i<41;i++)pts.push(-137+i*6.8,-121+j*12+12*s(i*.22+t)+6*s(2*t+i*.57))
      poly(pts,null,[mint,sky,lilac][j],8)
    }
  })
  skyward('eclipse','模拟日食','ask',5.6,.39,t=>[.75*h(t),0,4*s(t)],({at,line,dot,ink,gold,white},t)=>{
    at(-91,-46,0,()=>{
      for(let i=0;i<10;i++)at(0,0,.1*t+i*T/10,()=>line(30,0,38,0,gold,4))
      dot(0,0,25,gold,white);dot(38*h(t),0,22,ink,white)
    })
  })
  skyward('dragon-egg','孵星龙蛋','pray',5,.42,t=>[.5*s(5*t),2*s(3*t),3+2*h(3*t)],({at,oval,poly,dot,spark,lilac,white,ink,gold},t)=>{
    at(0,61,.18*s(5*t),()=>{
      oval(0,0,34,42,lilac);dot(-12,17,9,white);dot(16,9,6,gold)
      poly([-26,-18,-7,-6,2,-21,12,-11,27,-22],null,ink,3)
      spark(0,-43,8+6*s(t),gold,t)
    })
  })

  perform('top-hat','礼帽变兔','clap',5,.49,t=>[.21*s(3*t),3*h(2*t),5*h(t)],({box,oval,dot,ink,white,rose,lilac},t)=>{
    const y=54+23*h(t)
    for(const k of [-1,1])oval(9*k,y-22,7,17,white,k*.16)
    dot(0,y,21,white);for(const k of [-1,1])dot(7*k,y,2,ink)
    dot(0,y+6,3,rose);box(0,84,68,46,ink);box(0,74,68,12,lilac);oval(0,61,47,7,ink)
  })
  perform('juggle','抛彩球','dance',4,.39,t=>[.63*s(3*t),4*s(3*t)**2,2*h(3*t),h(3*t),-h(3*t)],({dot,colors,white},t,n)=>{
    for(let j=0;j<3;j++){
      const a=(n+j/3)%1,x=113*h(T*a),y=23-139*s(T*a)**2
      dot(x,y,15,colors[j]);dot(x-5,y-6,5,white,null)
    }
  })
  perform('wand','挥星杖','wave',4,.48,t=>[-.33*h(3*t),5*s(t),3*h(t),1],({at,joint,line,spark,stream,white,gold,lilac},t)=>{
    at(...joint(80,160,'hand'),-.41+.32*s(2*t),()=>{
      line(0,0,0,-64,lilac,8);line(0,0,0,-64,white,3);spark(0,-67,22,gold,.45,5)
    })
    stream(7,2,(u,i)=>spark(-102+214*u,-103-26*s(PI*u)+10*h(i),9,lilac,t))
  })
  perform('ribbon','舞彩带','dance',4.8,.38,t=>[.75*h(2*t),4*s(t),2*s(3*t),s(t),h(t)],({poly,rose,lilac,white},t)=>{
    for(const k of [-1,1]){
      const a=[]
      for(let i=0;i<60;i++){
        const u=i/60
        a.push(k*(59+56*u+24*s(2*t+u*12)),7+86*u+13*h(2*t+u*12))
      }
      poly(a,null,white,10);poly(a,null,k<0?lilac:rose,6)
    }
  })
  perform('portal','开传送门','ask',4.6,.36,t=>[.78*s(t),3*h(2*t),h(2*t)*4],({at,oval,spark,lilac,white,sky},t)=>{
    at(103,10,0,()=>{
      oval(0,0,35,67,'#785699c2',0,lilac,7);oval(0,0,26,55,null,0,sky,4)
      for(let i=0;i<6;i++)spark(29*h(t+T*i/6),60*s(t+T*i/6),8,white,t)
    },.9-.1*h(t))
  })
  perform('royal','加冕','pray',4.8,.52,t=>[.2*h(t),0,6*s(t)**2],({at,poly,gem,gold,rose},t)=>{
    at(0,-125+10*h(t),.09*s(t),()=>{
      poly([-41,-16,-18,1,0,-25,18,1,41,-16,33,21,-33,21],gold)
      gem(0,6,10,rose)
    })
  })
  perform('fan-dance','折扇舞','dance',4.4,.48,t=>[.8*s(2*t),4*h(2*t),-2*h(t)],({at,poly,line,lilac,rose,gold},t)=>{
    at(57*s(t),73,.55*s(2*t),()=>{
      for(let i=-4;i<=4;i++)at(0,0,i*(.21-.1*h(t)),()=>{
        poly([-11,-68,11,-68,1,0,-1,0],i%2?lilac:rose);line(0,0,0,-46,gold,3)
      })
    })
  })
  perform('hoops','变连环','idle',4,.34,t=>[.53*h(2*t),0,2+h(t),1,-1],({dot,spark,white,gold,sky},t)=>{
    for(const k of [-1,1]){
      const x=k*(37+31*h(t)),y=49+11*k*s(t)
      dot(x,y,33,null,white,11);dot(x,y,33,null,k<0?gold:sky,6)
    }
    spark(0,23,12*s(t)**2,white,t)
  })
  perform('fireworks','绽烟花','jump',4.6,.63,t=>[.47*s(t),11*s(t)**4,-4],({stream,line,spark,colors},t)=>{
    stream(3,2,(u,i,k)=>{
      for(let j=0;j<8;j++){
        const a=j*PI/4,x=k*102,y=-74+23*i,d=36*u
        line(x+.56*d*h(a),y+.56*d*s(a),x+d*h(a),y+d*s(a),colors[(i+j)%5],3)
        spark(x+d*h(a),y+d*s(a),5,colors[i],a)
      }
    })
  })
  perform('lightning','引雷','kick',3.8,.44,t=>[-.8*s(t),6*s(2*t)**2,3*h(t)],({at,poly,oval,sky,gold,white},t)=>{
    at(-103,-43+6*h(2*t),.09*s(t),()=>{
      poly([-6,-10,16,-10,-1,25,15,25,-14,74+15*h(3*t),-7,36,-23,36],gold)
      oval(0,-21,38,19,sky);oval(4,-37,22,13,white)
    })
  })
  perform('confetti','彩纸礼炮','wave',4.2,.37,t=>[-.3*h(2*t),4*h(3*t),2*h(t)],({poly,stream,at,box,colors,lilac,rose},t)=>{
    poly([-130,90,-118,25,-73,57],lilac);poly([-116,73,-120,54,-102,66],rose)
    stream(16,2,(u,i)=>at(-96+(58+i*11)*u,37-(107+4*i)*4*u*(1-u),t*4+i,()=>box(0,0,10,15,colors[i%5],1)))
  })
  perform('yo-yo','星光悠悠球','wave',4,.62,t=>[-.4+.23*s(3*t),0,3*s(3*t),h(3*t)],({line,spark,joint,dot,lilac},t)=>{
    const [x,y]=joint(80,160,'hand'),v=39+40*h(3*t)
    line(x,y,-98,v);dot(-98,v,23,lilac);spark(-98,v,16,undefined,8*t,5)
  })
  perform('balloon-dog','扭气球狗','clap',5,.42,t=>[.38*h(2*t),2*s(3*t),4*h(t)],({at,oval,dot,rose,ink},t)=>{
    at(0,66+6*h(3*t),.1*s(t),()=>{
      oval(0,0,32,12,rose);oval(32,-12,9,20,rose,.35);oval(48,-29,18,10,rose)
      for(const k of [-1,1]){oval(21*k,16,10,17,rose,k*.22);oval(36+9*k,-43,7,16,rose,k*.25)}
      oval(-34,-11,8,21,rose,-.9+.43*s(5*t));dot(48,-31,2,ink)
    })
  })
  perform('light-show','聚光灯','special',5.6,.37,t=>[.32*s(t),0,2*h(3*t)],({at,box,poly,sky,white,lilac,stream,spark},t)=>{
    for(const k of [-1,1])at(k*116,-117,k*(.55+.18*s(2*t)),()=>{
      poly([-13,8,-48,222,48,222,13,8],'#fff9bb55',null);box(0,0,39,27,k>0?sky:lilac)
    })
    stream(8,1,(u,i,k)=>spark(k*(104+22*h(i+t)),56-157*u,8,white,t))
  })
  perform('souvenir','变出礼盒','pray',5,.5,t=>[.32*s(t),0,5*h(2*t)],({box,oval,stream,spark,lilac,rose,gold},t)=>{
    box(0,74,83,57,lilac);box(0,74,14,57,gold)
    const y=26+17*h(t)
    box(0,y,91,17,rose);for(const k of [-1,1])oval(k*12,y-12,14,7,gold,-k*.38)
    stream(9,1,(u,i,k)=>spark(k*(16+98*u),51-132*u,9,gold,t,5))
  })
}
if(typeof module!=='undefined')module.exports=DragonActions
