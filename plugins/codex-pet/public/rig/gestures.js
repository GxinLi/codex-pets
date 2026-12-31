'use strict'
// Limb accents are timed against the action, not a common oscillation.
// Targets are measured from the collar, in the same units as the arm solver.
const PetGestures=(()=>{
  const {PI,sin,cos,min,max}=Math
  function direct(key,p,{id,n,r,bell,ease,active,tool}){
    const hold=(a,b,c,d)=>bell(n,a,b,c,d)
    const beat=(t,w)=>hold(t-w,t,t,t+w)
    const glide=(a,b)=>ease((n-a)/(b-a))
    const left='left',right='right'
    function set(side,field,value,k){
      const name=side+field
      p[name]+=(value-p[name])*k
    }
    function hand(side,k,x,y,open=0,elbow=0,depth=11,roll=0){
      set(side,'X',x,k);set(side,'Y',y,k);set(side,'Z',depth,k)
      set(side,'Open',open,k);set(side,'Elbow',elbow,k);set(side,'Hand',roll,k)
    }
    const L=(...a)=>hand(left,...a),R=(...a)=>hand(right,...a)
    const both=(k,x,y,o=0,e=0,z=11,a=0)=>{
      L(k,-x,y,o,e,z,-a);R(k,x,y,o,e,z,a)
    }
    // A raised foot can point, curl or extend from under the hem. Its
    // opposite leg carries the weight until this shoe touches down again.
    function kick(side,k,reach,height,angle){
      const sign=side===left?-1:1
      p[side+'Leg']+=sign*reach*k
      p[side+'Lift']+=height*k
      p[side+'Toe']+=angle*sign*k
      p.dx-=sign*5*k
      p.lean-=sign*.041*k
      p.skirt-=sign*.067*k
    }
    function lean(k,side,angle=.115){
      p.lean+=side*angle*k
      p.dx+=side*8*k
    }
    function tuck(k,which){
      hand(which,k,which===left?15:-15,30,0,.46,14)
    }
    if(!tool){
      // Carry relaxed hands round the ribcage. Held tools use their own
      // paired contact frame instead, so a turn cannot stretch a grip.
      for(const [side,s] of [[left,-1],[right,1]]){
        const x=side+'X',y=side+'Y'
        const depth=15+15*ease((19-p[y])/22)
        p[x]=p[x]*cos(p.twist)+depth*sin(p.twist)
        p[side+'Elbow']=.35*sin(p.twist)*s
      }
    }
    switch(key){
      // Dragon
      case 'come-look':{
        const k=hold(.13,.26,.72,.84),curl=beat(.39,.1)+beat(.61,.11)
        R(k,78-33*curl,6-29*curl,1,.21,8,.6*curl)
        L(hold(.14,.27,.59,.76),-32,36,0,.45)
        lean(k,1,.082);kick(left,beat(.69,.12),28,15,.44);break
      }
      case 'bravo':case 'quiet-clap':case 'slow-clap':{
        const early=key==='bravo',soft=key==='quiet-clap'
        const [a,b]=early?[.35,.59]:soft?[.39,.57]:[.55,.72]
        const k=hold(a-.22,a-.105,b+.06,b+.2)
        const clap=beat(a,soft?.07:.092)+beat(b,soft?.07:.092)
        const span=7+(soft?20:early?57:41)*(1-clap)
        const h=soft?33:early?14-21*clap:24+5*clap
        const x=soft?-9:early?0:5
        L(k,x-span,h,1,clap*.46,16,-.17);R(k,x+span,h+2,1,.4*clap,16,.17)
        if(early)kick(right,beat(.57,.12),22,14,.58)
        if(!soft&&!early)p.tilt+=.125*beat(.31,.19)
        break
      }
      case 'ready-go':case 'cheer-up':{
        const alt=key==='cheer-up'
        const k=hold(.11,.23,.76,.87)
        const l=alt?beat(.39,.11)+beat(.62,.1):beat(.48,.12)
        const rightUp=alt?beat(.5,.11):beat(.48,.12)
        const high=beat(.75,.1)
        L(k,-31-18*l-31*high,34-64*l-55*high,high,.45,9)
        R(k,32+16*rightUp+7*high,34-62*rightUp-68*high,high,.52,9)
        kick(alt?left:right,high,alt?29:34,15,.67);break
      }
      case 'giggle':case 'hid-smile':{
        const k=key==='giggle'?hold(.18,.31,.67,.8):beat(.36,.13)+beat(.71,.12)
        R(k,6+48*sin(p.yaw),-7+2*sin(10*r),0,.32,16)
        p.crouch+=4*k*sin(9*r);p.tilt-=.12*k
        if(key==='giggle')L(k,-5,26,0,-.4)
        else tuck(k,left)
        break
      }
      case 'shy-praise':
        both(hold(.29,.48,.61,.75),32,-6,0,-.53)
        kick(left,hold(.32,.44,.57,.73),-9,8,.3);p.tilt+=.14*beat(.36,.23);break
      case 'high-five':{
        const k=hold(.24,.37,.63,.78),hit=hold(.396,.50,.535,.65)
        R(k,49+6*hit,25-50*hit,hit,.52,8+17*hit,-.45)
        L(k,-13-64*hit,25-16*hit,hit,-.22)
        lean(hit,1);kick(left,hit,35,17,.66);break
      }
      case 'notice':lean(hold(.13,.34,.59,.73),-1,.135);R(hold(.17,.3,.61,.72),15,35,0,.8);break
      case 'aha':R(hold(.51,.63,.77,.88),55,-30,0,.51);kick(right,beat(.64,.099),30,14,.6);break
      case 'double-take':{
        const k=hold(.24,.34,.48,.6)
        both(k,75,4,1,.68);lean(k,1,.13);kick(left,k,18,12,.36);break
      }
      case 'ask-away':{
        const k=hold(.18,.33,.64,.79)
        L(k,-37+12*sin(5*r),-33,1,.13,8,.26*sin(5*r));R(k,10,23)
        kick(right,beat(.63,.11),20,14,.51);break
      }
      case 'guess':{
        const a=beat(.4,.135),b=beat(.55,.135),k=hold(.2,.33,.67,.79)
        const show=glide(.62,.7)
        L(k,-35-12*a,30-27*a,show,.17,20+19*a)
        R(k,35+12*b,30-27*b,show,.17,20+19*b);break
      }
      case 'ponder':case 'doze-head':{
        const k=hold(.14,.3,.61,.76)
        L(k,-34+38*sin(p.yaw),-2,0,-.41);R(k,-12,34,0,.27)
        p.tilt-=k*(key==='ponder'?.12:.235)
        lean(k,-1,.073);break
      }
      case 'point-out':{
        const spread=hold(.28,.42,.59,.69)
        both(hold(.13,.24,.7,.8),9+70*spread,32-15*spread,1,.14,9)
        break
      }
      case 'lost-thought':R(hold(.24,.38,.49,.58),62,-11+6*cos(10*r),0,.64);both(beat(.68,.13),56,19,1,.1);break
      case 'count-in':case 'count-dots':{
        const k=hold(.12,.23,.67,.76),count=key==='count-in'?4:3
        const u=glide(.23,.65)*count
        L(k,-27,22,1,.09,15);R(k,-17+u*1.9,23-14*sin(PI*u)**2,0,.73,9)
        if(key==='count-dots')both(beat(.8,.12),66,14,1)
        break
      }
      case 'trace-square':{
        const x=55-78*glide(.25,.39)+78*glide(.52,.65)
        const y=-3+56*glide(.39,.52)-56*glide(.65,.77)
        R(hold(.12,.25,.77,.89),x,y,0,.52,12)
        L(hold(.1,.26,.73,.85),-37,38,0,.57);break
      }
      case 'step-by-step':
        L(beat(.27,.14),-52,36,1);R(beat(.5,.16),42,11,1);R(beat(.73,.15),56,-25,1)
        kick(left,beat(.28,.1),23,12,.24);kick(right,beat(.51,.1),24,13,.27);break
      case 'wing-check':
        p.fin+=.63*(beat(.31,.16)+beat(.67,.15));L(beat(.31,.2),-74,33,1);R(beat(.67,.2),74,33,1);break
      case 'wing-warm':p.fin+=.57*active*sin(7*r);both(hold(.24,.38,.79,.91),66,46+14*cos(5*r),1);break
      case 'horn-touch':case 'rose-fix':case 'ribbon-fix':{
        const horn=key==='horn-touch',s=horn?-1:1,k=hold(.15,.32,.61,.79)
        hand(horn?left:right,k,s*(47+3*sin(8*r)),(horn?-31:-24)+5*cos(7*r),0,.6,8)
        p.tilt-=s*.105*k;break
      }
      case 'cool-cheek':{
        const fan=hold(.15,.26,.68,.8)
        L(fan,-52+17*cos(6*r),-7+11*sin(6*r),1,.2,14,.32*sin(6*r));break
      }
      case 'sleeve-dust':{
        const dust=9*sin(10*r)
        L(hold(.07,.22,.42,.53),-47,42,1);R(hold(.09,.25,.42,.53),-26,28+dust,0,.65,8)
        R(hold(.44,.57,.74,.86),47,42,1);L(hold(.45,.58,.74,.85),26,28+dust,0,.65,8);break
      }
      case 'sleeve-hide':both(hold(.18,.35,.59,.71),11,-14,0,-.67);both(beat(.735,.105),73,7,1);break
      case 'blow-hair':p.tilt+=.1*beat(.49,.12);R(beat(.27,.16),32,-33,1,.25);break
      case 'shake-drops':L(hold(.14,.2,.32,.43),-68,23+15*sin(9*r),1);R(hold(.37,.47,.6,.71),68,23-15*sin(9*r),1);break
      case 'look-sky':L(hold(.15,.31,.54,.68),-38,-32,1,.47,9,.45);R(hold(.56,.72,.8,.9),72,-10,1);break
      case 'tiny-stage':{
        const k=hold(.09,.24,.68,.84)
        L(k,-55,-4,1,.1);R(k,19+39*sin(3*r),18-22*sin(3*r),0,.67);break
      }
      case 'compose':R(hold(.08,.22,.68,.82),45+18*cos(4*r),12+14*sin(4*r),1,.32);kick(left,beat(.51,.11),17,9,.24);break
      case 'air-piano':p.leftElbow=p.rightElbow=.41*active;kick(right,beat(.59,.11),9,9,.26);break
      // Orange
      case 'listen':{
        const k=hold(.13,.26,.49,.68)
        R(k,72,2,1,.67,9,-.28);tuck(k,left);p.tilt+=.145*k;break
      }
      case 'counterexample':tuck(active,left);R(hold(.41,.54,.64,.77),49,-27,0,.54);break
      case 'proof':{
        const k=hold(.27,.41,.56,.71)
        L(k,-29+14*sin(3*r),15+15*cos(3*r));R(k,29-14*sin(3*r),15-15*cos(3*r));break
      }
      case 'deduce':R(hold(.12,.21,.59,.74),67-22*glide(.27,.44),32-60*glide(.22,.45),0,.37);break
      case 'cross-check':L(beat(.4,.14),-66,18,1);R(beat(.51,.14),66,18,1);both(beat(.7,.11),7,21);break
      case 'isolate':L(beat(.37,.13),-78,14,1);R(beat(.65,.13),78,14,1);break
      case 'verdict':tuck(active,left);R(hold(.4,.52,.7,.83),29,-16+64*glide(.55,.62),0,.55);break
      case 'nod-along':both(hold(.14,.28,.71,.88),8,44,0,-.18);p.tilt=0;break
      case 'look-ahead':{
        const k=hold(.08,.16,.39,.54)
        R(k,-17+64*glide(.13,.38),40-18*sin(3*PI*glide(.13,.38))**2,0,.65);break
      }
      case 'stalemate':tuck(hold(.14,.26,.71,.85),left);R(hold(.18,.35,.6,.71),4,1,0,-.37);break
      case 'tempo':R(hold(.11,.2,.44,.53),35,22+27*(beat(.25,.078)+beat(.41,.079)),0,.41);break
      case 'arms-crossed':case 'arch-brow':{
        const k=hold(.13,.31,.68,.83)
        L(k,18,34,0,.34,6);R(k,-16,19,0,.4,5)
        if(key==='arch-brow'){R(beat(.55,.175),51,-18,0,.61);p.tilt-=k*.075}
        else kick(right,hold(.24,.33,.64,.75),15,4,-.14)
        break
      }
      case 'hush':R(hold(.21,.38,.64,.77),1,-11,0,-.37,19);tuck(active,left);break
      case 'dismiss':R(hold(.22,.32,.7,.83),55-23*cos(5*r),-2+12*sin(5*r),1,.32,12,-.34*cos(5*r));tuck(active,left);break
      case 'wait-up':R(hold(.16,.32,.58,.74),33,3,1,.56,43,-.51);L(hold(.26,.39,.56,.7),-23,21);break
      case 'invite':{
        const k=hold(.18,.37,.59,.76)
        L(k,-74,29-11*glide(.37,.55),1,.01,14,.65);R(k,10,19);lean(k,-1,.067);break
      }
      case 'curtsy':{
        const k=hold(.14,.34,.7,.86)
        both(k,54,61-23*hold(.34,.53,.65,.79),0,.26)
        p.tilt=0;p.skirt*=.2;break
      }
      case 'read-air':p.mouth*=.6+.39*cos(13*r);R(hold(.23,.39,.72,.84),36+19*sin(3*r),29+7*cos(6*r),1);break
      case 'recall':R(hold(.16,.32,.55,.69),41,-23+3*sin(6*r),0,.65);tuck(active,left);break
      case 'smooth-skirt':{
        const out=hold(.17,.31,.32,.46),back=hold(.45,.64,.67,.79)
        L(active,-14-47*out,33+29*out);R(active,10+47*back,33+29*back);p.skirt+=.08*(back-out);break
      }
      case 'brush-hair':L(hold(.06,.16,.27,.44),-64,-12,1,.64);R(hold(.4,.56,.65,.79),64,-12,1,.64);break
      case 'collar':both(hold(.13,.24,.59,.76),19-12*beat(.51,.11),17+3*cos(7*r),0,.38);break
      case 'slow-breath':{
        const inhale=hold(.13,.45,.53,.79)
        both(active,10+48*inhale,55-51*inhale,inhale,-.39)
        p.fin-=.32*inhale;break
      }
      case 'conduct-duet':L(beat(.39,.16),-72,-4,1);R(beat(.25,.16)+beat(.66,.16),54,-27,1);both(beat(.53,.094),13,34);break
      case 'braid':{
        const k=hold(.09,.22,.68,.78),h=37*glide(.21,.67)
        L(k,-54+7*sin(6*r),5+h-6*cos(6*r),0,.38)
        R(k,-20-5*sin(6*r),10+h+5*cos(6*r),0,.53,8);break
      }
      case 'savour':L(hold(.14,.29,.57,.72),-46,29+9*sin(5*r),1,.17,14,.45);p.pitch-=.043*beat(.4,.12);break
      case 'violin-rest':R(hold(.15,.29,.46,.59),62,-22+43*glide(.27,.48),1,.19);both(hold(.53,.64,.72,.88),7,25,0,-.5);break
      // Whale
      case 'smell-rice':lean(hold(.13,.31,.49,.71),-1,.081);both(beat(.68,.16),34,-4);kick(right,beat(.67,.145),29,14,.38);break
      case 'cheek-grain':L(hold(.26,.44,.59,.71),-36+29*glide(.5,.58),-5,0,.18);p.tilt*=.24;break
      case 'empty-bowl':both(hold(.09,.24,.61,.69),27,14+30*glide(.32,.61),1,-.21,19);both(beat(.75,.11),62,3,1);break
      case 'full-belly':{
        const k=hold(.11,.22,.69,.8)
        L(k,-7,43+8*sin(6*r),0,.41);R(k,12,46-9*sin(6*r),0,.41)
        p.crouch+=k*3*sin(6*r);break
      }
      case 'tap-code':p.leftElbow=p.rightElbow=.8*active;p.tail+=.44*beat(.73,.12);R(beat(.76,.09),63,-16,1);break
      case 'air-dots':R(hold(.13,.26,.68,.8),39+38*(beat(.3,.09)+beat(.43,.08)+beat(.61,.096)),17-10*glide(.4,.6),0,.32);break
      case 'polite':both(hold(.08,.24,.58,.72),6,43,0,-.37);both(beat(.72,.14),69,18,1);p.tilt=0;p.tail+=.6*beat(.48,.21);break
      case 'scan':{
        const a=hold(.1,.22,.34,.44),b=hold(.45,.57,.69,.83)
        L(a,-35,-35,1,.57,7,.52);R(b,36,-35,1,.57,7,-.52)
        R(beat(.44,.105),4,-1);lean(a,-1,.079);lean(b,1,.079);break
      }
      case 'daze':both(hold(.15,.3,.53,.65),53,64);p.tilt+=.19*beat(.48,.26);p.tail-=.18*active;break
      case 'sleepy':{
        const jerk=beat(.493,.074)
        both(hold(.08,.22,.69,.85),10,48,0,-.32);both(jerk,72,3,1)
        p.tilt+=.17*(beat(.38,.18)-beat(.74,.13));break
      }
      case 'yawn':L(hold(.12,.36,.47,.63),-56,-27,1);R(hold(.2,.33,.74,.85),8,-7+4*cos(4*r),0,-.4);kick(right,beat(.43,.16),22,13,.6);break
      case 'wake':both(beat(.45,.093),74,2,1);L(beat(.6,.116),-24,-24+5*sin(9*r));R(beat(.72,.104),23,-24+5*cos(9*r));break
      case 'pat-cheeks':{
        const tap=beat(.36,.101)+beat(.57,.1)
        both(hold(.13,.25,.66,.79),68-33*tap,8-17*tap,1,.39,11)
        p.flush=max(p.flush,tap);break
      }
      case 'lost-spoon':R(hold(.34,.46,.58,.73),31,-34+5*sin(8*r),0,.54,8);L(beat(.3,.15),-71,18,1);break
      case 'tail-tap':{
        const tap=beat(.25,.117)+beat(.44,.09)+beat(.68,.132)
        p.tail+=1.02*tap;p.crouch+=3*active*cos(5*r);L(active,-55,43+16*tap,1);break
      }
      case 'tail-hide':p.tail+=1.32*hold(.2,.45,.69,.85);both(hold(.32,.49,.65,.79),11,49,0,-.26);break
      case 'fin-check':L(hold(.44,.58,.69,.82),-67,-17,1,.56);R(hold(.09,.21,.29,.41),67,-17,1,.56);break
      case 'apron':both(hold(.12,.19,.57,.68),15+16*glide(.24,.6),21+41*glide(.19,.5)+6*sin(9*r),1,.43);break
      case 'splash':L(active,-46-25*sin(2*r),28+25*cos(2*r),1);R(active,47+24*cos(2*r),24-24*sin(2*r),1);kick(left,beat(.66,.15),27,18,.39);break
      case 'bubbles-practice':both(hold(.13,.24,.33,.46)+hold(.47,.59,.67,.8),35,-6,0,-.45);p.tail+=.63*beat(.76,.14);break
      case 'shiver':{
        const k=hold(.13,.24,.61,.78)
        both(k,-15,29,0,.28,6);p.leftY+=3*k*sin(18*r);p.rightY-=3*k*sin(18*r)
        p.tilt+=.043*k*sin(18*r);break
      }
      case 'detective':lean(hold(.14,.31,.57,.72),1,.152);R(beat(.37,.23),56,-16,1);R(beat(.67,.13),74,7);break
      case 'rethink':R(hold(.15,.27,.51,.66),22+6*sin(6*r),-3);L(beat(.76,.12),-55,0,1);break
      case 'nope':R(hold(.24,.31,.56,.65),37+15*sin(5*r),1,1,.29,14,.54*sin(5*r));both(beat(.69,.115),16,-7);break
      case 'eureka':{
        const k=hold(.495,.575,.62,.725)
        both(hold(.24,.35,.45,.55),8,24,0,-.36)
        L(k,-72,-5,1,.06,8);R(k,46,-32,1,.19,7)
        kick(right,k,36,14,.66);p.tail+=.63*k;break
      }
      case 'follow':L(hold(.11,.23,.36,.5),-65,32-49*glide(.19,.39),1);R(hold(.46,.59,.74,.86),62,-17+58*glide(.62,.78),1);break
      case 'choice':L(beat(.27,.14)+beat(.69,.15),-64,-12,1);R(beat(.4,.14),64,-12,1);kick(right,beat(.69,.13),22,12,.42);break
      case 'reverse':both(hold(.27,.41,.48,.61),-18,20,1,.13,7);L(beat(.18,.129),-74,18,1);R(beat(.68,.14),74,18,1);break
      // Handheld props. Move a pair of constrained contacts together.
      case 'gamepad':{
        const brace=hold(.23,.38,.55,.67)
        p.leftElbow=p.rightElbow=.62*brace
        const hit=beat(.26,.092)+beat(.46,.09)+beat(.73,.104)
        p.leftY-=8*hit;p.rightY-=8*hit;kick(left,beat(.75,.101),32,17,.56);break
      }
      case 'mirror':{
        const k=hold(.19,.35,.6,.75)
        L(k,-73,8-12*glide(.34,.53),0,.27,8)
        R(beat(.39,.17),5,-6,0,.37);R(beat(.57,.13),12,18,0,.65)
        p.tilt+=.11*beat(.48,.15);break
      }
      case 'rice':p.tilt*=.15;p.pitch*=1-.95*p.stick;p.mouth*=1-.8*glide(.425,.46)*(1-glide(.56,.69));break
      case 'hot-rice':R(hold(.21,.32,.62,.76),40+13*cos(5*r),27-14*sin(5*r),0,.52);break
      case 'magnify':p.tilt*=.25;L(beat(.46,.196),-58,39,1);lean(beat(.46,.202),1,.086);break
      case 'coin':L(beat(.46,.166),-61,12,1);R(beat(.52,.158),55,4,1);break
      case 'tea-timer':L(hold(.25,.36,.57,.68),9,38+4*sin(6*r),0,.58);break
      case 'windmill':R(hold(.16,.28,.72,.82),52,-1+9*cos(3*r),0,.23);break
      case 'bell':R(hold(.21,.36,.66,.76),47+12*sin(5*r),-2+10*cos(5*r),0,.54);break
      case 'comb':R(hold(.15,.24,.74,.84),56,14-32*cos(2*PI*glide(.24,.63))+32*glide(.64,.76),0,.28);break
      case 'fold-plane':R(hold(.59,.72,.8,.87),69,-14+8*glide(.72,.81),0,.43);L(beat(.74,.09),-62,43,1);p.rightOpen=hold(.72,.76,.83,.94);break
      case 'camera':case 'kaleido':case 'spectacles':p.tilt*=.24;p.pitch*=.45;break
      case 'stamp':p.leftElbow=-.31*active;break
      case 'gold-star':L(beat(.49,.14),-57,9,1);kick(left,beat(.48,.15),20,12,.48);break
      case 'maraca':kick(left,beat(.27,.102),27,15,.47);kick(right,beat(.43,.098),26,18,.45);break
      case 'more-rice':kick(left,beat(.54,.12),25,14,.36);break
      case 'open-source':case 'options':case 'star-rain':{
        const show=beat(key==='open-source'?.65:key==='options'?.57:.46,.135)
        p.leftElbow=p.rightElbow=.72*show
        p.leftY-=8*show;p.rightY-=8*show
        break
      }
    }
    // The painted thinking hand has its own thumb and index-finger pose.
    if(['hush','counterexample','trace-square','deduce','verdict','air-dots','aha','look-ahead','rethink','think','count-in','count-dots'].includes(key)){
      p.chinHand=hold(.1,.21,.66,.84)*(1-p.rightOpen)
    }
    if(!tool&&shared[key])shared[key]({p,id,n,r,L,R,both,beat,hold,glide,kick,lean})
  }
  const shared={
    wave({p,id,r,L,R,hold,kick}){
      const waving=id==='deepseek'?R:L,other=id==='deepseek'?L:R,s=id==='deepseek'?1:-1
      const k=hold(0,.21,.75,1)
      waving(k,s*(51+15*sin(3*r)),-24+6*sin(3*r),1,.43,8,-s*.55)
      other(k,-s*32,42,0,.52);kick(s>0?'left':'right',hold(.18,.33,.45,.64),24,12,.4)
    },
    think({p,L,R,hold,beat}){
      L(hold(0,.23,.72,.96),13,33,0,.38)
      R(hold(.01,.18,.5,.64),4+42*sin(p.yaw),0,0,-.32);R(beat(.68,.16),56,-26,1,.37)
    },
    ask({p,id,L,R,hold,beat,kick}){
      const wait=hold(.12,.28,.72,.93),offer=hold(.38,.51,.68,.84)
      if(id==='claude'){
        L(wait,-17,45,0,.35)
        R(offer,56,22,1,.32,18,-.16)
        p.tilt-=.115*beat(.43,.24)
      }else{
        L(offer,-65,16,1,.35,18,.24)
        R(wait,32,-4,0,-.22,10)
        kick('left',beat(.57,.24),15,9,.33)
        p.tilt+=.145*beat(.57,.23)
      }
    },
    done({both,p,kick,hold}){
      const a=p.bounce
      both(hold(.01,.13,.75,.95),22+32*a,31-58*a,a,.51,9,-.43)
      kick('left',a,23,13,.56);kick('right',a,19,6,.27)
    },
    dance({p,L,R,kick,r,hold}){
      const k=hold(0,.17,.79,1)
      L(k,-59+13*sin(2*r),11-35*sin(2*r),1,.31)
      R(k,59+13*sin(2*r),11+35*sin(2*r),1,.31)
      kick('left',max(0,sin(2*r))*k,41,22,.73)
      kick('right',max(0,-sin(2*r))*k,41,22,.73)
      p.skirt=.18*sin(2*r-.54)*k
    },
    stretch({both,hold,p}){
      const k=hold(.07,.36,.64,.93)
      both(k,40,-34,1,.37,7,-.52);p.lean+=.09*(hold(.34,.46,.47,.57)-hold(.52,.62,.64,.76))
    },
    peek({p,L,R,hold,lean}){
      const a=hold(.03,.18,.32,.45),b=hold(.46,.6,.76,.94)
      L(a,-52,-17,1,.35);R(b,51,-25,1,.48)
      lean(a,-1,.134);lean(b,1,.124);p.tilt*=.51
    },
    bow({both,hold,p}){both(hold(.04,.26,.63,.89),7,47,0,-.4);p.tail+=.45*hold(.18,.41,.52,.8)},
    butterfly({L,R,hold,kick}){
      R(hold(.06,.22,.36,.52),68,-17,1);L(hold(.45,.62,.78,.93),-69,-12,1)
      kick('left',hold(.1,.22,.3,.43),23,12,.35);kick('right',hold(.5,.63,.74,.87),19,15,.41)
    },
    fireflies({L,R,both,hold}){
      L(hold(.07,.25,.34,.48),-48,-19,1);R(hold(.29,.46,.5,.65),48,4,1)
      both(hold(.49,.63,.69,.81),10,27,1);both(hold(.71,.81,.85,.95),37,-18,1)
    },
    breeze({L,R,hold,lean}){const k=hold(.09,.26,.66,.9);R(k,45,-23,1,.64);L(k,-60,42,0);lean(k,-1,.085)},
    music({both,kick,hold,beat}){both(hold(.04,.19,.68,.91),59,-15,1,.6);kick('left',beat(.32,.1)+beat(.65,.12),13,11,.48)},
    drowsy({L,R,both,hold,beat}){
      L(hold(.11,.27,.43,.55),-11,5,0,-.54);both(beat(.56,.114),66,8,1);R(beat(.75,.16),28,-24)
    },
    sneeze({both,hold,beat}){both(hold(.1,.39,.62,.84),11,-4,0,-.45);both(beat(.72,.092),43,33,1)},
    wish({both,hold}){both(hold(.07,.25,.63,.78),7,9,0,-.19);both(hold(.65,.77,.8,.96),53,-18,1)},
    petals({L,R,hold,beat,kick}){R(hold(.13,.32,.55,.7),65,-8,1);L(beat(.6,.17),-13,8,1);kick('left',beat(.34,.15),22,16,.41)},
    balance({p,both,kick,hold,lean,r}){
      const k=hold(.03,.2,.77,.96)
      both(k,79,13+6*cos(3*r),1,.13,7)
      kick('left',hold(.05,.2,.34,.47),45,24,.85);kick('right',hold(.53,.69,.76,.91),42,26,.87)
      lean(k,-sin(r),.065);p.tilt*=.5
    },
    snow({R,both,hold,glide,r}){
      R(hold(.11,.28,.56,.68),53,-13+43*glide(.29,.56),1)
      both(hold(.58,.7,.79,.92),-11,27+3*sin(15*r),0,.55)
    },
    plane({both,hold,lean}){const k=hold(.23,.41,.59,.75);both(k,50,-27,1,.48);lean(k,-1,.068)}
  }
  return {direct}
})()
if(typeof module!=='undefined')module.exports=PetGestures
