'use strict'
// Orange — unhurried hands, a garden through four seasons and tea for two.
function OrangeActions(add,score){
  const {sin:s,cos:h,PI}=Math,T=2*PI
  const craft=score(add,'studio'),grow=score(add,'world'),tea=score(add,'stage')
  craft('embroider','绣小雏菊','pray',6,.65,t=>[.36*s(2*t),0,4+2*h(4*t)],({dot,flower,line,curve,white,rose,ink},t)=>{
    dot(0,59,44,'#c38b62');dot(0,59,37,white);flower(0,59,25,rose)
    const x=24+9*h(3*t),y=49+12*s(3*t)
    line(x,y,x+24,y-26,ink,3);curve(x+24,y-26,99,42,37,80,rose,3)
  })
  craft('bookbind','装订书页','ask',6.2,.47,t=>[-.45+.22*h(4*t),0,4+2*s(3*t)],({box,line,curve,white,mint,rose,ink},t,n)=>{
    box(0,56,86,75,white);box(0,51,86,74,mint);box(7,44,46,26,white)
    for(let j=0;j<4;j++)line(-50,28+j*14,-32,28+j*14,ink,4)
    const y=25+43*n
    curve(-32,y,-72,51,-79+7*s(4*t),y-13,rose,3)
    line(-16,66,29,66,white,3)
  })
  craft('knit','织围巾','idle',5.8,.52,t=>[.29*h(3*t),0,2+3*s(3*t),.85,.85],({box,line,dot,rose,white,ink},t)=>{
    for(const k of [-1,1]){
      line(-k*29,62,k*(49+9*h(4*t)),13+7*k*s(4*t),ink,4)
      dot(k*(49+9*h(4*t)),13+7*k*s(4*t),5,rose)
    }
    box(0,76,67,58,rose)
    for(let i=-2;i<3;i++)for(let j=0;j<4;j++){
      const x=i*13,y=53+j*13+2*h(4*t+i)
      for(const k of [-1,1])line(x,y+6,x+4*k,y,white,3)
    }
  })
  craft('patchwork','拼布被','pray',6,.44,t=>[.36*s(t),0,3*s(2*t)],({at,box,heart,white,colors},t)=>{
    for(let j=0;j<3;j++)for(let i=-2;i<=2;i++)at(i*28,35+28*j+4*s(2*t+i),.06*s(t+i),()=>{
      box(0,0,28,28,colors[(i+j+2)%5],3,white)
      if((j+i)%2===0)heart(0,0,9,white)
    })
  })
  craft('yarn','绕毛线团','kitten',5.4,.45,t=>[-.55*s(2*t),0,3*h(3*t)],({at,curve,dot,oval,rose,white,ink},t)=>{
    const x=87+23*s(2*t)
    curve(25,64,67,109,x,77,rose,4)
    at(x,82,1.5*s(2*t),()=>{
      dot(0,0,26,rose)
      for(const k of [-1,0,1])oval(0,0,22,7,null,.58*k,white,2.5)
    })
  })
  craft('loom','穿梭织带','think',6,.4,t=>[.5*h(3*t),0,3+h(6*t)],({line,box,poly,white,rose,gold,ink},t)=>{
    box(0,62,97,72,'#bc8361')
    for(let j=-4;j<5;j++)line(9*j,32,9*j,92,white,3)
    for(let i=0;i<4;i++)line(-40,68+i*7,40,68+i*7,i%2?rose:gold,5)
    const x=42*h(3*t)
    poly([x-24,51,x,42,x+24,51,x,60],gold);line(x-6,51,x+6,51,ink,4)
  })
  craft('bookmark','夹银杏书签','read',6.2,.5,t=>[.36*h(t),0,3-3*h(t)],({at,box,leaf,rose,gold,line},t)=>{
    at(35,26+17*h(t),.23*s(2*t),()=>{
      box(0,0,22,56,gold);leaf(0,-7,10,-1.1,rose)
      line(0,27,6*s(3*t),51,rose,5)
    })
  })
  craft('pressed','压花相框','ask',5.8,.4,t=>[.34*s(t),0,2*h(2*t)],({at,box,flower,line,leaf,white,rose,gold,mint},t)=>{
    at(0,54,.13*s(t),()=>{
      box(0,0,86,79,gold);box(0,0,72,65,white)
      for(const k of [-1,1]){line(0,26,k*15,-9,mint,4);flower(k*15,-9,15,k>0?rose:gold,t)}
      leaf(12,17,12,-.48)
    })
  })
  craft('wax-seal','火漆封信','idle',5.4,.56,t=>[.3*s(2*t),0,5*h(t),0,1],({box,poly,dot,heart,white,rose,gold},t)=>{
    box(0,70,109,60,white);poly([-54,42,0,78,54,42],null)
    dot(0,77,14,'#c05051');heart(0,77,8,gold)
    const y=45-24*h(t)
    box(0,y,38,13,gold);dot(0,y-17,15,rose)
  })
  craft('ribbon-knot','系蝴蝶结','pray',5.6,.43,t=>[.2*h(t),0,3*s(2*t)],({at,oval,poly,dot,rose,white},t)=>{
    for(const k of [-1,1])at(0,51,k*(.22+.23*h(2*t)),()=>{
      poly([0,4,20*k,48,27*k,38,42*k,41,16*k,-3],rose)
      oval(k*(24-6*h(t)),-12,28,17,rose,-k*.22);oval(28*k,-10,13,6,white,-k*.4)
    })
    dot(0,51,14,rose)
  })
  craft('fold-letter','折信笺','think',6,.42,t=>[-.3*s(2*t),0,4+2*s(t)],({box,poly,line,heart,white,rose,gold},t)=>{
    box(0,58,100,71,white)
    for(let i=0;i<3;i++)line(-34,38+10*i,30,38+10*i,gold,3)
    poly([-50,94,-50,67+31*h(t),50,67+31*h(t),50,94],'#f5dec0')
    heart(0,67+21*h(t),11,rose)
  })
  craft('quill','羽笔写信','read',6.4,.45,t=>[.35*s(2*t),0,3+2*h(5*t)],({at,oval,line,curve,mint,ink,white},t)=>{
    const x=23+22*s(2*t),y=64+6*h(7*t)
    curve(-12,65,1,54,x,y,ink,2.5)
    at(x,y,.55+.15*h(3*t),()=>{
      oval(0,-47,13,33,mint);line(0,0,0,-74,ink,3)
      for(let j=0;j<4;j++)line(0,-27-j*10,10,-35-j*10,white)
    })
  })
  craft('chimes','串风铃','wave',5.8,.47,t=>[-.45+.21*s(2*t),0,2*h(t)],({at,line,arc,box,dot,rose,mint,gold,ink},t)=>{
    at(-98,-49,.2*s(2*t),()=>{
      arc(0,0,31,PI,T,ink,4);line(-31,0,31,0,ink,4)
      for(let j=-1;j<=1;j++){
        const y=63-16*j*j,x=22*j+7*s(2*t+j)
        line(21*j,0,x,y);box(x,y,12,31,[mint,gold,rose][1+j]);dot(x,y+23,5,gold)
      }
    })
  })
  craft('spectacles','扶圆眼镜','idle',5,.38,t=>[-.3*s(2*t),0,3*h(t),.5,0],({joint,dot,line,ink,white},t)=>{
    const [x,y]=joint(152,132),v=y+3+4*h(2*t)
    line(x-8,v,x+8,v,ink,3)
    for(const k of [-1,1]){
      dot(x+24*k,v,19,'#ffeac325',ink,3)
      line(x+24*k-11,v-7,x+24*k-6,v-12,white,2.6)
    }
  })
  craft('lantern','糊纸灯笼','wave',5.6,.4,t=>[-.47+.34*s(t),0,-2*h(2*t)],({at,oval,box,line,gold,rose,ink,white},t)=>{
    at(-98,-27,.19*s(2*t),()=>{
      oval(0,54,36,41,'#ffac6c');line(0,0,0,16)
      for(const k of [-1,1])box(0,54+k*39,36,9,rose)
      oval(0,54,19,34,gold);line(0,93,0,119,rose,6)
      for(let j=-1;j<=1;j++)line(-31,54+13*j,31,54+13*j,white,1.8)
    })
  })
  craft('teddy','缝布熊','pray',5.8,.47,t=>[.47*s(t),0,4*h(2*t)],({at,dot,oval,heart,ink,white,rose},t)=>{
    const fur='#dea673'
    at(0,55,.22*s(2*t),()=>{
      for(const k of [-1,1]){
        dot(k*22,-34,12,fur);oval(k*23,17,13,23,fur,-.6*k);dot(k*17,40,14,fur)
      }
      oval(0,21,24,28,fur);dot(0,-14,29,fur)
      for(const k of [-1,1])dot(11*k,-16,3,ink)
      oval(0,-5,10,7,white);dot(0,-8,3,ink);heart(0,24,13,rose)
    })
  })

  grow('daisy-chain','编雏菊花环','pray',5.6,.5,t=>[.24*s(2*t),0,3+h(3*t)],({dot,flower,mint,white,gold},t,n)=>{
    dot(0,57,42,null,mint,5)
    for(let j=0;j<10;j++){
      const a=j*T/10+.18*s(t)
      flower(42*h(a),57+42*s(a),7+6*h(PI*n-j*.36)**2,j%2?white:gold,a)
    }
  })
  grow('seedling','移栽幼苗','garden',6,.47,t=>[.68*s(t),0,4-2*h(2*t)],({box,poly,line,leaf,mint},t)=>{
    poly([-130,65,-71,65,-81,108,-120,108],'#ce8351');box(-101,65,66,13,'#eead6b')
    const y=2+25*h(t)
    line(-101,58,-101,y,mint,5);leaf(-87,y,18,-.5);leaf(-115,y+11,17,.6)
  })
  grow('sunflower','向日葵点头','idle',5.2,.4,t=>[.52*s(2*t),0,3*h(2*t)],({curve,flower,dot,leaf,gold,ink,mint},t)=>{
    const x=96+13*s(2*t)
    curve(96,104,75,35,x,-11,mint,6)
    leaf(106,53,23,-.53);leaf(71,70,19,.7)
    flower(x,-11,37,gold,t/5);flower(x,-11,32,gold,t/5+.61);dot(x,-11,15,ink)
  })
  grow('honeybee','引小蜜蜂','think',5,.37,t=>[.54*h(t),0,-2*s(2*t)],({at,oval,line,dot,flower,gold,white,ink},t)=>{
    flower(104,56,26)
    at(104+14*h(3*t),-17+42*s(2*t),.26*h(t),()=>{
      for(const k of [-1,1])oval(k*8,-10,8,13+4*h(9*t),white,k*.48)
      oval(0,0,18,13,gold);line(-4,-11,-4,11,ink,5);line(6,-11,6,11,ink,4);dot(-12,-3,2,ink)
    })
  })
  grow('orange-pick','摘橘子','wave',5.6,.31,t=>[-.48+.23*h(3*t),2*h(t),s(3*t)*3],({box,arc,leaf,dot,ink},t)=>{
    arc(85,74,37,PI,T,ink,5);box(85,87,87,43,'#d5a05e',14)
    for(let i=-1;i<=1;i++)dot(85+24*i,71,14,'#ff9b36')
    const x=85+19*h(t),y=32-93*s(t)**2
    dot(x,y,21,'#ffa437');leaf(x+11,y-20,12,-.48)
  })
  grow('berry','巡草莓田','kick',5.4,.35,t=>[.62*h(t),4*s(2*t)**2,3+h(t)],({at,heart,leaf,dot,white,rose},t)=>{
    for(let j=-1;j<=1;j++)at(96*j,89+8*h(2*t+j),.19*s(t+j),()=>{
      heart(0,0,25,rose)
      for(const k of [-1,1]){leaf(9*k,-17,11,-.4*k);dot(k*7,-1,2,white,null)}
      dot(0,9,2,white,null)
    })
  })
  grow('rain-window','听窗雨','read',6.4,.39,t=>[.22*s(t),0,2*h(2*t)],({line,stream,sky,white},t)=>{
    stream(18,2,(u,i,k)=>{
      const x=k*(76+i%6*12)+6*s(t)
      line(x,-122+204*u,x-4,-104+204*u,sky,4);line(x,-122+204*u,x-2,-114+204*u,white)
    })
  })
  grow('snail','等小蜗牛','ask',6,.36,t=>[.65*s(t),0,5+h(2*t)],({at,oval,dot,line,poly,ink,gold,mint},t)=>{
    at(89*s(t),94,0,()=>{
      oval(0,0,40,11,mint);dot(-7,-17,23,gold)
      const pts=[]
      for(let j=0;j<=30;j++)pts.push(-7+j*.57*h(.4*j),-17+j*.57*s(.4*j))
      poly(pts,null,ink,2.4)
      for(const k of [-1,1]){line(27,0,27+9*k,-21+3*s(3*t));dot(27+9*k,-21+3*s(3*t),4,ink)}
    })
  })
  grow('leaf-sweep','扫秋叶','idle',5.4,.5,t=>[.6*s(2*t),0,3+2*h(2*t),1,0],({at,line,poly,leaf,stream,ink,gold,rose},t)=>{
    at(-58,17,.44*s(2*t),()=>{
      line(0,-18,-18,57,ink,6);poly([-24,48,-9,53,2,89,-49,78],gold)
      for(let i=0;i<4;i++)line(-20+i*3,57,-39+i*11,79+i*2)
    })
    stream(7,1,(u,i)=>leaf(-118+234*u,94-21*s(i+3*t)**2,11,3*t+i,i%2?rose:gold))
  })
  grow('acorns','收松果','kitten',5.6,.53,t=>[.25*h(3*t),0,3*h(2*t)],({at,oval,line,box,ink,gold},t)=>{
    box(97,86,76,42,'#db9860',16)
    for(let i=-1;i<=1;i++)at(97+i*21,67-30*(1+h(2*t+2*i)),.27*i+.23*h(t),()=>{
      oval(0,0,12,18,gold);oval(0,-12,14,8,'#b47446');line(0,-17,4,-26,ink,3)
    })
  })
  grow('mushroom','找蘑菇','think',5.2,.42,t=>[.5*h(2*t),0,4+2*s(t)],({at,oval,box,dot,white,rose},t)=>{
    for(let j=0;j<3;j++)at(j===1?107:-116+j*23,99,0,()=>{
      const y=31+12*s(2*t+j)
      box(0,-y/2,19,y,white);oval(0,-y,25,16,rose)
      for(const k of [-1,1])dot(k*10,-y-4,5,white,null)
    })
  })
  grow('birdhouse','挂小鸟屋','wave',5.4,.44,t=>[-.4+.35*s(t),0,2*s(2*t)],({at,box,poly,dot,line,oval,gold,rose,ink},t)=>{
    at(96,-91,.15*s(2*t),()=>{
      line(0,0,0,58);box(0,88,56,57,'#f1c38d')
      poly([-38,68,0,34,38,68],rose);dot(0,86,17,ink)
      const x=8*s(2*t)
      dot(x,85,13,gold);dot(x-4,82,2,ink);oval(x-12,88,7,3,rose)
    })
  })
  grow('dew','接晨露','garden',5.2,.48,t=>[-.42*s(2*t),0,3+h(t)],({leaf,bubble,stream,oval,sky},t)=>{
    leaf(-100,-30,36,.34+.16*h(2*t));oval(-87,85,41,15,sky)
    stream(3,1,(u,i)=>{bubble(-82+4*s(t+i),-22+101*u*u,9);oval(-84,83,6+24*u,6,null,0,'#edfcff')})
  })
  grow('dandelion','吹蒲公英','ask',5.6,.47,t=>[-.42*h(t),0,3*s(t)],({line,dot,stream,arc,mint,white,gold},t)=>{
    line(-52,77,-88,-8,mint,5);dot(-88,-8,17,white);dot(-88,-8,7,gold)
    stream(10,1,(u,i)=>{
      const x=-91+(102+i*13)*u,y=-12-117*s(u*PI*.73)-6*h(t+i)
      line(x,y,x-4,y+16,white,2);arc(x,y,8,PI,T,white,3)
    })
  })
  grow('snowman','堆小雪人','pray',6,.45,t=>[.4+.18*h(t),0,3*s(2*t)],({at,dot,line,poly,box,white,ink,rose,gold},t)=>{
    at(95,73,0,()=>{
      dot(0,0,34,white);dot(0,-45,24,white)
      for(const k of [-1,1]){dot(k*8,-49,3,ink);line(k*29,0,k*47,-17+7*s(3*t))}
      poly([-4,-44,-4,-35,-24,-39],gold);box(0,-22,50,12,rose);box(0,-70+7*s(2*t),41,17,rose)
    })
  })

  tea('pour','沏红茶','pray',5.8,.42,t=>[-.24*h(t),0,3+2*s(t)],({at,dot,box,oval,poly,curve,white,rose,gold},t)=>{
    oval(28,95,48,9,white);box(25,77,55,32,white,12)
    const k=.5-.5*h(t)
    curve(-6,31,18,34,22,66,'#bd773b',4*k+.01)
    at(-43,37,.6*k,()=>{
      dot(-24,1,15,null,rose,6);poly([8,-2,34,-19,40,-15,21,11],white)
      oval(0,0,25,23,white);oval(0,-21,19,5,rose);dot(0,-27,5,gold)
    })
  })
  tea('citrus','切橙片','bake',5.6,.4,t=>[.28*h(3*t),0,3+h(4*t)],({at,dot,line,box,white,gold},t)=>{
    box(88,83,92,26,'#c89057')
    for(let i=-1;i<2;i++)at(88+i*25,50-22*s(2*t+i)**2,t+i,()=>{
      dot(0,0,22,'#ff9238');dot(0,0,18,gold,white)
      for(let j=0;j<6;j++)line(0,0,17*s(j*PI/3),17*h(j*PI/3),white,2)
    })
  })
  tea('cookie','烤曲奇','bake',5.8,.6,t=>[.48*s(t),0,2+3*h(2*t)],({at,box,dot,ink,white},t)=>{
    at(90,64,.1*s(t),()=>{
      box(0,0,79,83,'#d6beb0',9,white)
      for(const k of [-1,1])for(const j of [-1,1]){
        const x=18*k,y=19*j
        dot(x,y,15+2*s(2*t+k+j),'#eab872')
        for(let i=0;i<4;i++)dot(x+7*h(4*i),y+8*s(4*i),2,ink)
      }
    })
  })
  tea('frosting','裱蛋糕','ask',5.8,.5,t=>[.43*s(2*t),0,3+s(4*t),.9,.7],({box,oval,poly,dot,rose,white,gold},t)=>{
    box(0,77,112,50,gold);box(0,77,112,14,rose)
    for(let i=-3;i<4;i++)oval(15*i,53,10,13+3*h(2*t+i),white)
    const x=45*h(2*t)
    poly([x,48,x-12,9,x+15,9],rose);dot(x,48,7,rose)
  })
  tea('pancakes','翻松饼','idle',5,.39,t=>[.5*s(t),2*h(2*t),4*s(2*t),1,0],({line,oval,box,gold,ink},t)=>{
    oval(-14,83,57,14,ink);line(25,78,84,50,ink,10)
    for(let i=0;i<3;i++)oval(-14,73-9*i,46,12,gold)
    oval(-14,42-40*s(t)**2,41,11,gold,t)
  })
  tea('jam','熬莓果酱','bake',5.6,.43,t=>[.32*s(3*t),0,3+2*h(3*t)],({box,oval,leaf,dot,white,rose,mint},t)=>{
    box(-98,68,64,68,'#c54861',14);box(-98,35,71,15,white)
    oval(-98,70,24,17,white);dot(-98,71,9,rose)
    leaf(-92,60,8,-.5,mint);dot(-105+21*h(t),9+12*s(4*t),12,rose)
  })
  tea('honey','淋蜂蜜','think',5.4,.53,t=>[-.31*h(2*t),0,3+h(2*t)],({box,line,oval,dot,gold,white,ink},t)=>{
    box(0,77,76,58,gold,19);oval(0,50,31,9,white);oval(0,50,23,5,gold)
    const x=11*s(t),y=17+12*h(t)
    line(x,y,x+54,y-16,ink,6);line(x,y,x,50,gold,5)
    for(let j=-2;j<=2;j++)oval(x+7*j,y,5,13,'#dfa156')
  })
  tea('toast','烤吐司','clap',5,.39,t=>[.24*s(2*t),4*s(t)**6,3*h(2*t)],({box,heart,rose,white,mint},t)=>{
    for(const k of [-1,1]){
      const y=59-36*s(t+k*.33)**6
      box(k*23,y,41,49,white,10,'#b46532',4);heart(k*23,y,10,rose)
    }
    box(0,84,109,45,mint,12);box(31,84,27,8,white)
  })
  tea('dumplings','包饺子','ask',6.2,.51,t=>[.34*s(2*t),0,4+2*s(4*t)],({at,oval,arc,line,white,ink},t)=>{
    oval(0,83,73,19,'#f1ca9b')
    for(let j=-1;j<=1;j++)at(j*42,69-21*s(2*t+j)**2,.09*s(3*t),()=>{
      oval(0,0,23,13,white)
      for(let i=-2;i<=2;i++)line(i*7,-8,i*6,1,'#c19a73')
    })
  })
  tea('candle','点蜡烛','read',5.4,.39,t=>[.26*h(2*t),0,3*s(t)],({box,line,oval,white,gold,rose},t)=>{
    oval(99,86,38,12,gold);box(99,52,32,64,white);line(99,21,99,6)
    oval(99+3*s(5*t),-4,11,21+4*s(4*t),gold,.16*s(4*t));oval(99,1,5,10,rose)
    oval(99,-6,38+5*h(3*t),45,'#ffe38b42',0,null)
  })
  tea('pop-up','翻立体书','read',6,.48,t=>[.32*s(2*t),0,4*h(t)],({at,box,poly,white,rose,mint,gold},t)=>{
    at(0,66,0,()=>{
      for(const k of [-1,1]){box(k*23,-18,21,36,white);poly([k*23-15,-34,k*23,-52,k*23+15,-34],rose)}
      box(0,-15,36,33,gold);box(0,-9,15,18,mint,6)
    },.69-.31*h(t))
  })
  tea('shadow','手影小兔','pray',5,.46,t=>[.46*h(t),0,2*s(t)],({at,dot,oval,gold,ink},t)=>{
    dot(-99,27,43,'#ffefb5')
    at(-99,36,.24*s(3*t),()=>{
      for(const k of [-1,1])oval(9*k,-22,7,16,ink,k*(.21+.19*s(3*t)))
      dot(0,0,19,ink);dot(-8,0,3,gold)
    })
  })
  tea('story-train','故事小火车','read',6.4,.58,t=>[.6*s(t),0,4*h(t)],({at,box,dot,line,stream,rose,gold,white,ink},t)=>{
    line(-120,112,120,112,ink,4)
    at(58*s(t),91,0,()=>{
      box(0,0,106,23,rose);box(-11,-18,31,27,gold);box(30,-17,14,24,ink)
      for(let i=-2;i<=2;i++){dot(i*20,11,9,gold);line(i*20,11,i*20+7*h(8*t),11+7*s(8*t))}
      stream(4,2,(u,i)=>dot(30-29*u,-31-33*u,6+4*u,white))
    })
  })
  tea('cat-nap','哄猫入梦','kitten',6.2,.44,t=>[.34*s(2*t),0,4*h(2*t)],({stream,heart,arc,rose,gold},t)=>{
    arc(-93,-65,22,.63,4.11,gold,11)
    stream(6,1,(u,i,k)=>heart(-45-72*u,30-98*u,6+7*u,rose,h(2*t+i)*.3))
  })
  tea('nightlight','守夜灯','sleep',6,.47,t=>[.13*s(t),0,2+h(2*t)],({at,arc,box,oval,poly,stream,spark,gold,white,ink},t)=>{
    at(100,46,0,()=>{
      box(0,17,9,59,ink);oval(0,49,29,8,gold);oval(0,-9,38+6*s(2*t),48,'#ffdb694d',0,null)
      poly([-36,-1,-20,-43,20,-43,36,-1],gold);oval(0,-1,35,7,white)
    })
    stream(6,1,(u,i)=>spark(75+43*s(i+t),9-105*u,7,gold,t))
  })
}
if(typeof module!=='undefined')module.exports=OrangeActions
