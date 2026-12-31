'use strict'
// All choreography is expressed in seconds and in the character's local joint
// space. A change of action mixes joint targets, never finished pictures.
const PetMotion=(()=>{
  const tau=Math.PI*2, {sin,cos,max,min,hypot}=Math
  const clamp=x=>min(1,max(0,x))
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
  const ramp=(x,l,r)=>ease((x-l)/(r-l))
  const bell=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
  const loop=x=>x-Math.floor(x)
  const blink=(t,at)=>bell(t,at,at+.071,at+.115,at+.224)
  const {catalog,keysFor,walkSeconds,filmFor,sourceSeconds,playSeconds,clockRate,clipRate}=
    typeof module==='undefined'?PetActions:require('./actions.js')
  const {act}=typeof module==='undefined'?PetMovement:require('./movement.js')
  const values=field=>Object.fromEntries(Object.entries(catalog).map(([key,a])=>[key,a[field]]))
  const lengths=values('seconds'),stills=values('still')
  const walkTurn=.96
  // The desktop, the picker and rendered demos use one grade per pet.
  const grades=Object.freeze({
    gpt:'contrast(1.10) saturate(1.22) brightness(1.005)',
    claude:'contrast(1.09) saturate(1.12) brightness(1.025)',
    deepseek:'contrast(1.025) saturate(1.045) brightness(1.055)'
  })
  const models={
    gpt:{neck:169,waist:38,lips:-11,eyes:[-25,24,-29,17],step:0,sock:'#eee5ed',ink:'#654f67'},
    claude:{neck:162,waist:44,lips:-10,eyes:[-28,25,-31,17],step:.31,sock:'#ebd1b9',ink:'#673d30'},
    deepseek:{neck:180,waist:34,lips:-11,eyes:[-27,25,-28,18],step:.65,sock:'#e4dfdf',ink:'#28314e'}
  }
  function sample(id,name,elapsed,ambient=elapsed){
    const m=models[id], life=ambient/5*tau+m.step*tau
    const n=loop(elapsed/lengths[name]), t=n*lengths[name], r=n*tau, q=sin(r),h=cos(r)
    const breath=sin(life),sway=sin(life+.6)
    const baseBlink=blink(loop(ambient/5+m.step)*5,1.35)+blink(loop(ambient/5+m.step)*5,4.26)
    // Origin at the underside of the chin. Wrist depth z controls foreshortening.
    const p={
      reachL:0,reachR:0,held:0,swingL:.018*breath,swingR:.018*sin(life-.6),dx:.48*sway,dy:0,lean:.007*sway,breath:1.03*sin(life*2),
      tilt:.027*sin(life-.23),nod:1.05*sin(life*2-.6),turn:.035*sway,
      lid:baseBlink,smile:0,mouth:0,gaze:sin(life+.8),look:0,
      hair:.029*sin(life-.65),flare:.011*cos(life*2),skirt:.009*sin(life-.75),
      fin:.1*sin(life*2-.3),tail:.12*cos(life*2-.9),
      leftX:-45+1.8*breath,leftY:62+sin(life*2),leftZ:0,leftHand:0,leftOpen:0,
      rightX:45+1.8*sin(life-.62),rightY:62+sin(life*2-.46),rightZ:0,rightHand:0,rightOpen:0,
      yaw:0,pitch:0,twist:0,brow:0,arc:0,winkL:0,winkR:0,spark:0,flush:0,pout:0,squint:0,startle:0,
      leftElbow:0,rightElbow:0,chinHand:0,
      leftLeg:0,rightLeg:0,leftLift:0,rightLift:0,leftToe:0,rightToe:0,
      relaxL:1,relaxR:1,sit:0,propX:0,propY:0,propR:0,straw:0,stick:0,twinkle:0,
      walk:0,stride:0,bounce:0,beat:0,phase:n,solo:0,over:0,crouch:0,jump:0
    }
    const wrist=(side,x,y,z=0,angle=0,open=0)=>{
      p.held=1
      p[side+'X']=x;p[side+'Y']=y;p[side+'Z']=z;p[side+'Hand']=angle;p[side+'Open']=open;p[side==='left'?'relaxL':'relaxR']=0
    }
    const L=(...a)=>wrist('left',...a),R=(...a)=>wrist('right',...a)
    switch(name){
      case 'idle':
        // Ease out of the common stance on the breathing clock. The walk
        // has four strides per clip, each with its own, faster phase.
        p.lean+=.016*sin(r-.4)*bell(n,0,.15,.85,1)
        p.tilt+=.058*bell(n,.1,.24,.35,.55)-.052*bell(n,.6,.72,.78,.94)
        p.gaze+=1.9*bell(n,.12,.16,.34,.4)-1.9*bell(n,.5,.54,.8,.87)
        break
      case 'wave':{
        const lift=bell(n,0,.205,.76,1)
        const arc=sin(2*r),side=id==='deepseek'?1:-1
        // A low greeting. Keep hand, cuff and sleeve together below the collar.
        p[side>0?'swingR':'swingL']+=lift*(.135+.085*sin(3*r-.42+.4*q))
        p.tilt+=side*(.08*arc-.09)*lift;p.lean+=.046*arc
        p.dy=-3*lift*(1+cos(4*r));p.smile=lift;p.mouth=lift*(.63+.32*arc)
        p.lid=max(p.lid, bell(n,.24,.3,.52,.58))
        p.fin+=.13*arc;p.tail-=.17*arc;p.hair+=.045*sin(2*r-.85)
        p.twinkle=lift
        break
      }
      case 'work':{
        const a=sin(9*r+.3*sin(2*r)),b=cos(12*r)
        const pause=id==='claude'?.055:0
        const typing=bell(n,.015,.095,.375+pause,.445+pause)+bell(n,.59+pause,.655+pause,.89,.98)
        const reading=bell(n,.413+pause,.49+pause,.57+pause,.655+pause)
        p.sit=1;p.nod+=5.5*typing+1.3*sin(6*r)-8*reading;p.turn=-.09+.055*q
        p.lid=max(p.lid,bell(n,.55+pause,.568+pause,.58+pause,.605+pause))
        p.gaze=-2.2+1.6*sin(3*r)+3.5*reading;p.look=2*typing-2.3*reading
        p.tilt=-.042+.052*sin(r-.65)+(id==='claude'?.15:-.105)*reading
        p.lean=.024*sin(3*r)-.035*reading
        p.propX=-6;p.propY=73;p.propR=-.016
        L(-31+5*q,53-typing*(4+4*a),14,-.54)
        R(25+8*sin(2*r),63-typing*(4+4*b),15,.72)
        p.beat=typing;p.hair+=.015*sin(3*r-.7)
        break
      }
      case 'think':{
        const idea=bell(n,.53,.68,.85,.97)
        p.lean=-.07*q;p.tilt=.19*sin(r-.1);p.nod+=3-6*idea
        p.gaze=2.6*cos(r+.5);p.look=-2;p.mouth=.26+.12*q
        p.lid=max(p.lid,blink(t,1.95));p.twinkle=idea
        p.fin+=.2*idea
        break
      }
      case 'ask':{
        const bop=bell(n,.04,.19,.25,.47)+.55*bell(n,.46,.61,.64,.84)
        p.tilt=.092*sin(r-.2);p.lean=.035*q;p.nod+=4*bop-2
        p.mouth=.4+.55*bop;p.gaze=1.2*q;p.look=-1.35
        p.lid=max(p.lid,blink(t,1.37))
        p.tail+=.19*bop;p.twinkle=bell(n,.21,.34,.66,.86);p.beat=bop
        break
      }
      case 'done':{
        // Two ballistic hops. The knees compress before take-off and at landing.
        const t=n*2.4
        const hop=(start,duration)=>{const x=clamp((t-start)/duration);return 4*x*(1-x)}
        const air=hop(.31,.58)+.73*hop(1.18,.5)
        const squat=bell(t,.04,.19,.205,.31)+bell(t,.89,.97,1.055,1.18)+.8*bell(t,1.68,1.78,1.81,2.17)
        const raise=bell(t,.19,.42,.7,1.04)+bell(t,1.03,1.24,1.53,1.89)
        p.dy=9*squat-27*air;p.bounce=air;p.nod+=2.9*squat
        p.lean=.067*sin(2*r);p.tilt=.08*sin(2*r-.9)
        p.hair+=.068*sin(2*r-1.4);p.flare+=.12*air;p.skirt+=.054*sin(2*r-.68)
        p.tail+=.22*sin(2*r-1);p.fin+=.31*(squat-air)
        p.leftLeg=-10*air;p.rightLeg=9*air;p.leftLift=3*air;p.rightLift=8*air
        p.swingL+=.13*air;p.swingR+=.11*air
        p.lid=max(p.lid,raise);p.smile=raise;p.mouth=.48+.51*raise
        p.twinkle=raise
        break
      }
      case 'sleep':
        p.sit=1;p.nod=7+3*sin(r-.65);p.tilt=-.18+.07*q;p.lean=.02*q
        p.breath=3.5*sin(r);p.lid=1;p.tail=.04*sin(r-.7);p.fin=.08+.045*q
        p.hair=.018*sin(r-.55);p.mouth=.11+.09*sin(r-.28)
        p.propX=-4+2*q;p.propY=39+2*q;p.propR=-.09+.045*sin(r-.34)
        L(-37+2*q,44+1.5*q,10,-.5);R(27+2*q,43+2*q,10,.55)
        break
      case 'walk':{
        // Each foot travels backwards at constant contact speed, then returns
        // in an elevated swing. The arms oppose the legs.
        for(const [side,delta] of [['left',0],['right',.5]]){
          const u=loop(n+delta)
          p[side+'Leg']=u<.5?22-88*u:-22+44*ease((u-.5)*2)
          p[side+'Lift']=u<.5?0:12*sin((u-.5)*tau)**2
          p[side+'Toe']=u<.5?0:.35*sin((u-.5)*tau*2)
        }
        p.walk=1;p.stride=1;p.dy=-4.5+4.5*cos(2*r+.15);p.nod=1.4*sin(2*r-.8)
        p.lean=.052+.026*q;p.turn=.23+.036*q;p.gaze=2.45;p.tilt=.042*sin(r-.2)
        p.hair=.07+.05*sin(r-.8);p.skirt=.086*sin(r-.88);p.flare=.03*cos(2*r)
        p.fin=.15*sin(2*r-.45);p.tail=.15+.18*sin(2*r-1.55)
        p.swingL+=.066*h;p.swingR-=.066*h
        break
      }
      case 'tea':{
        const sip=bell(n,.12,.29,.67,.85),swallow=sin(8*r)*sip
        p.nod=2+1.1*swallow;p.tilt=.032*q
        p.lid=max(p.lid,bell(n,.3,.36,.65,.72));p.mouth=.26+.12*sip;p.look=1.5
        p.propX=2.5*q;p.propY=57-19*sip+.8*swallow;p.propR=-.04*q
        p.straw=sip
        L(p.propX-17,p.propY+5,12,-.8);R(p.propX+17,p.propY+7,12,.8)
        p.twinkle=bell(n,.7,.77,.85,.98)
        break
      }
      case 'ramen':{
        const scoop=bell(n,.08,.34,.62,.83),eat=bell(n,.28,.44,.62,.72)
        p.sit=1;p.nod=3+3*eat+1.5*cos(9*r)*eat;p.tilt=.04*cos(r+.8);p.look=2
        p.mouth=.08+.66*eat+.19*sin(8*r)*eat;p.lid=max(p.lid,eat)
        p.propX=3;p.propY=63-6*scoop;p.propR=.03*q
        L(-44+6*scoop,46-27*scoop,10,-.5);R(34,p.propY+3,11,.78)
        p.stick=scoop;p.beat=eat
        break
      }
      case 'dance':{
        const beat=sin(2*r),snap=cos(4*r),kick=sin(2*r-.6)
        p.dx+=12*beat;p.dy=-4.5+5*snap;p.lean=.122*beat;p.tilt=.136*sin(2*r-.55)
        p.turn=.13*beat;p.nod=2.2*sin(4*r-.3)
        p.skirt=.14*sin(2*r-.82);p.hair=.105*sin(2*r-1.2);p.flare=.075*sin(4*r-1.3)
        p.tail=.25*sin(2*r-1.7);p.fin=.23*sin(4*r-.7)
        p.leftLeg=-29*max(0,kick);p.rightLeg=29*max(0,-kick)
        p.leftLift=16*max(0,kick);p.rightLift=16*max(0,-kick)
        p.leftToe=.44*max(0,kick);p.rightToe=-.44*max(0,-kick)
        p.swingL+=.07+.08*beat;p.swingR+=.07-.08*beat
        p.lid=max(p.lid,bell(n,.105,.18,.32,.39),bell(n,.61,.66,.83,.9))
        p.smile=.95;p.mouth=.71+.24*snap;p.twinkle=1
        break
      }
      case 'stretch':{
        // Bend the knees, lift through the spine and relax them on the exhale.
        const reach=bell(n,.07,.36,.64,.92),squat=bell(n,.01,.09,.12,.24)
        p.dy=6*squat-3*reach;p.lean+=.066*sin(2*r)*reach
        p.nod+=4*squat-4*reach;p.tilt+=.09*sin(2*r-.6)*reach
        p.mouth=.83*bell(n,.21,.36,.5,.7);p.lid=max(p.lid,bell(n,.13,.23,.61,.76))
        p.hair+=.052*sin(2*r-.75)*reach;p.fin+=.43*reach;p.tail+=.24*reach
        p.swingL+=.095*reach;p.swingR+=.095*reach
        break
      }
      case 'peek':{
        const first=bell(n,.04,.19,.33,.46),second=bell(n,.47,.6,.78,.96)
        const side=(id==='claude'?-1:1)*(first-second),lift=first+second
        p.dx+=6*side;p.lean+=.105*side;p.tilt+=.173*side;p.turn=.19*side
        p.nod+=3*lift;p.gaze=3.1*side;p.look=-1.2*lift;p.mouth=.5*lift
        p.fin+=.21*lift;p.tail-=.22*side;p.hair+=.03*q
        p.swingL-=.04*lift;p.swingR-=.04*lift
        break
      }
      case 'bow':{
        const down=bell(n,.12,.41,.52,.82),hands=bell(n,.03,.26,.7,.97)
        p.dy=7*down;p.nod+=10*down;p.breath+=3*down;p.tilt+=.06*q
        p.lean+=.036*q;p.hair+=.055*sin(2*r-.8);p.skirt+=.068*q
        p.fin-=.26*down;p.tail+=.23*down;p.lid=max(p.lid,bell(n,.14,.28,.62,.74))
        p.smile=hands;p.mouth=.33*hands
        p.swingL-=.052*hands;p.swingR-=.052*hands
        break
      }
      case 'special':{
        if(id==='gpt'){
          const bow=sin(3*r+.24*sin(r)),hold=sin(r+.3)
          p.lean=.056*q;p.tilt=.097+.06*sin(r-.6);p.nod=1.5+1.3*sin(3*r-.9)
          p.lid=max(p.lid,bell(n,.045,.13,.72,.86));p.smile=.4
          p.hair+=.038*sin(r-.9);p.propX=15;p.propY=23+2*hold;p.propR=.08*hold
          p.stick=-.64+.13*sin(3*r-.45)
          // The bow passes through the bridge of the violin at every stroke.
          const reach=63+13*bow
          L(17-cos(p.stick)*reach,p.propY-5-sin(p.stick)*reach,14,-.2)
          R(71,p.propY+1+56*p.propR,8,.2)
        }else if(id==='claude'){
          const baton=sin(4*r-.15), beat=cos(4*r)
          p.lean=.073*sin(2*r);p.tilt=.092*sin(2*r-.6);p.hair+=.048*sin(2*r-.82)
          p.lid=max(p.lid,bell(n,.19,.24,.58,.67));p.smile=.5;p.mouth=.15+.26*beat**2
          p.nod=2.4*sin(4*r-1.2)
          L(-60+6*sin(2*r),36+7*baton,10,-.24+.19*beat)
          R(55+4*beat,44+6*sin(2*r-.7),8,.6-.2*sin(2*r),.88)
          p.stick=.42*sin(4*r-.96)+.32*sin(2*r)
        }else{
          const blow=bell(n,.07,.245,.52,.76)
          p.tilt=.08-.076*blow;p.nod=1.4+1.3*q;p.turn=.04+.04*q
          p.lid=max(p.lid,bell(n,.245,.31,.47,.54));p.mouth=.11+.25*blow
          p.look=-2.2*bell(n,.48,.6,.88,.98);p.gaze=2.4*sin(r+2)
          L(-31+14*blow,45-22*blow,9,-.36)
          R(30,46+3*q,9,.8);p.stick=blow;p.tail+=.14*q
        }
        break
      }
      default:catalog[name].pose?.(p,{id,n,t,r,q,h,bell,ease})
    }
    act(name,p,{id,n,r,bell,ease,blink:baseBlink,tool:catalog[name].tool})
    return p
  }
  // Solve the upper arm and elbow-to-grip link in 3D. The elbow points
  // out and down when the palm moves in front of the chest. Projection
  // naturally shortens the forearm without stretching the sleeve artwork.
  function arm(id,p,s){
    const side=s<0?'left':'right', fish=id==='deepseek'
    const tx=s*p[side+'X'], ty=p[side+'Y']
    // Keep the shoulder socket under the painted collar.
    // The clavicle lifts and rolls toward a raised or crossing hand.
    const lift=p.solo*ease((43-ty)/53)
    const sx=23*cos(p.twist)+s*(p.turn+10*sin(p.twist))+lift*(3*ease((tx-10)/50)-2.5)
    const sy=(fish?17:21)-lift*4.6-s*3.2*sin(p.twist)
    const dx=tx-sx,dy=ty-sy,flat=hypot(dx,dy)
    const dz=max(0,p[side+'Z'])+17*ease((51-flat)/34)
    const upper=fish?27:26, lower=fish?34:32, reach=upper+lower
    const raw=hypot(dx,dy,dz)||1
    // Ease into full extension before it would lock. Both links keep
    // constant lengths, including while blending between two poses.
    const d=raw<reach-5?raw:reach-5*Math.exp((reach-5-raw)/5)
    const x=dx/raw,y=dy/raw,z=dz/raw
    const along=(upper*upper-lower*lower+d*d)/(2*d)
    const height=Math.sqrt(max(0,upper*upper-along*along))
    const px=.69,py=.95,pz=-.48-.4*ease((flat-34)/18)
    const dot=px*x+py*y+pz*z
    let ox=px-dot*x,oy=py-dot*y,oz=pz-dot*z
    if(p.solo){
      // Transport the elbow pole from straight ahead to the reach vector
      // by its shortest arc. The wrist never goes behind the shoulder.
      // Unlike a projected fixed pole this has no singularity overhead.
      const reach=side==='right'?p.over:0
      const swivel=.48+p[side+'Elbow']+.98*reach
      const a=sin(swivel),b=cos(swivel)
      const d=(a*x+b*y)/(1+z)
      ox=a-d*x;oy=b-d*y;oz=-a*x-b*y
    }
    const k=height/(hypot(ox,oy,oz)||1)
    const ex=sx+along*x+k*ox,ey=sy+along*y+k*oy,ez=along*z+k*oz
    const gx=sx+d*x,gy=sy+d*y,gz=d*z
    const grip=7/lower
    return {sx:s*sx,sy,ex:s*ex,ey,ez,gx:s*gx,gy,gz,
      wx:s*(gx+(ex-gx)*grip),wy:gy+(ey-gy)*grip}
  }
  function mix(a,b,k){
    const out={}
    for(const key of Object.keys(a)) out[key]=a[key]+(b[key]-a[key])*k
    return out
  }
  // Keep one clock per actor. A repeated hook or a text change must not
  // rewind the gesture. A new cue can interrupt a transition at any point.
  function player(id,initial='idle',start=0,live=false){
    let current=initial, origin=start, from=null, span=0
    // Enter the walk from the front and ease through a change of direction.
    let facing=1,prior=initial==='walk'?0:1,changed=start
    function direction(now){
      return prior+(facing-prior)*ease((now-changed)*(live?clockRate(id,'walk'):1)/walkTurn)
    }
    function face(sign,now){
      if(sign===facing)return
      prior=direction(now);facing=sign;changed=now
    }
    function frame(now){
      const age=max(0,now-origin)
      // An end-of-action snapshot may arrive slightly late. Hold the last
      // position of a one-way path through its handover.
      const repeat=current==='idle'||current==='walk'||current==='sleep'
      const elapsed=age*(live?clockRate(id,current):1)
      const target=sample(id,current,repeat?elapsed:min(elapsed,lengths[current]-1e-5),now)
      if(current==='walk'){
        const d=direction(now)
        for(const k of ['stride','leftLeg','rightLeg','leftToe','rightToe','lean','turn','gaze','tilt','hair','skirt','leftHand','rightHand'])target[k]*=d
        target.swingL*=d;target.swingR*=d
        target.leftX=-45+(target.leftX+45)*d
        target.rightX=45+(target.rightX-45)*d
      }
      if(!from||age>=span) return {pose:target,name:current,amount:1}
      const k=ease(age/span)
      const pose=mix(from.pose,target,k)
      // Sweep a raised hand around the cheek as it moves to a new pose.
      // The arc vanishes at either endpoint, including mid-gesture cuts.
      for(const side of ['left','right']){
        const y=side+'Y',open=side+'Open'
        const lift=ease((Math.abs(from.pose[y]-target[y])-25)/48)
        const spread=max(from.pose[open],target[open])
        pose[side+'X']+=(side==='left'?-1:1)*11*lift*spread*4*k*(1-k)
      }
      const leaving=k<.5
      // Phase is cyclic. Interpolating the numeric phase would reverse the
      // previous particle effects when the next loop starts at zero.
      pose.phase=leaving?from.pose.phase:target.phase
      return {pose,name:leaving?from.name:current,
        amount:leaving?from.amount*(1-ease(2*age/span)):ease(2*age/span-1)}
    }
    function set(name,now){
      if(!Object.hasOwn(lengths,name)||catalog[name].owner&&catalog[name].owner!==id||name===current) return
      from=frame(now)
      span=(name==='sleep'||current==='sleep')?.84:name==='done'?.38:.62
      current=name
      origin=now
    }
    return {frame,set,face}
  }
  return {models,grades,lengths,stills,catalog,keysFor,sample,arm,mix,ease,bell,loop,player,walkTurn,walkSeconds,
    filmFor,sourceSeconds,playSeconds,clockRate,clipRate}
})()
if(typeof module!=='undefined') module.exports=PetMotion
