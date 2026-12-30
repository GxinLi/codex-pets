'use strict'
// Daily routines. A cue specifies where the pet looks, what each hand does,
// the expression and how long the movement takes, including quiet pauses.
const PetSequence=(()=>{
  const {sin,cos,PI,min,max}=Math
  // Distance from centre, height below chin and depth in front of the body.
  // A negative first coordinate lets one hand reach the opposite sleeve.
  const hands={
    rest:[50,67,5],loose:[61,57,6],side:[78,31,8],out:[84,10,7],up:[64,-22,9],
    ear:[56,-15,11],hair:[62,12,11],cheek:[39,-1,14],eye:[26,-18,14],
    overhead:[35,-36,7],fling:[75,-10,8],skirt:[57,51,8],drawBack:[53,7,8],
    chin:[10,1,15],lip:[6,-8,15],mouth:[16,-5,13],brow:[40,-17,11],
    collar:[24,15,14],heart:[13,25,17],join:[7,18,15],chest:[25,31,18],
    palm:[42,21,18],wait:[46,37,13],waist:[34,49,12],hem:[42,61,7],
    lap:[17,55,10],fold:[6,44,14],pat:[-8,36,14],hug:[-20,27,15],sleeve:[-24,44,14],
    hold:[31,37,13],lift:[31,7,13],raise:[47,-25,8],low:[30,60,8],
    pinch:[10,33,17],edge:[46,43,12],turn:[17,17,13],offer:[31,22,23],
    reach:[77,23,10],press:[17,45,19],top:[15,3,14],pull:[54,25,14]
  }
  // Lean, nod, head tilt (degrees), horizontal and vertical gaze.
  const looks={
    front:[0,0,0,0,0],lift:[0,-3,0,0,-1.6],down:[0,5,0,0,1.8],
    dip:[0,8,1,0,2],peek:[0,-1,4,0,-.5],nod:[0,4,1,0,1],
    left:[-2,0,-3,-2.5,0],right:[2,0,3,2.5,0],
    nearL:[-2,4,-3,-1.7,1.6],nearR:[2,4,3,1.7,1.6],
    farL:[-3,-1,-5,-2.8,-.7],farR:[3,-1,5,2.8,-.7],
    highL:[-1,-3,-3,-2,-1.5],highR:[1,-3,3,2,-1.5],
    tiltL:[-1,1,-6,0,0],tiltR:[1,1,6,0,0],
    shyL:[-2,5,4,-1.5,1.2],shyR:[2,5,-4,1.5,1.2]
  }
  // Eyelid closure, smile and open mouth.
  const faces={calm:[0,0,0],smile:[0,1,.12],happy:[0,1,.84],oh:[0,0,.7],
    hush:[0,0,.24],closed:[1,0,0],cozy:[1,1,.24],laugh:[1,1,.94],yawn:[1,0,1]}
  const neutral=['front','rest','rest','calm',1]
  function frame([look,left,right,face='calm',time=1]){
    const [lean,nod,angle,gaze,lookY]=looks[look]
    const [lx,ly,lz]=hands[left],[rx,ry,rz]=hands[right]
    const [lid,smile,mouth]=faces[face]
    const opened=key=>['up','out','side','palm','offer','raise','reach','ear','fling','overhead'].includes(key)?1:0
    return {time,dx:lean,dy:nod*.51,lean:lean*.008,tilt:angle*PI/180,
      turn:gaze*.078,gaze,look:lookY,nod:nod*.48,lid,smile,mouth,
      leftOpen:opened(left),rightOpen:opened(right),leftX:-lx,leftY:ly,leftZ:lz,rightX:rx,rightY:ry,rightZ:rz}
  }
  // Stop on a pause or reversal. Match velocity through intermediate targets.
  const slope=(a,b)=>a*b<=0?0:2*a*b/(a+b)
  // Pick each sheet up from the back of the folder, check its tab,
  // then file it in front. The fingers and paper share the release time.
  function fileMotion(n){
    const t=min(3,max(0,(n-.15)/.22)),index=min(2,Math.floor(t)),phase=t-index
    const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
    const lift=ease(phase/.32)-ease((phase-.5)/.31)
    const reach=ease(phase/.38)-ease((phase-.42)/.3)
    return {index,release:ease((phase-.79)/.15),grip:phase<.81,
      point:[55+[21,14,25][index]*reach,-11-[26,33,23][index]*lift]}
  }
  // Positions on the work surface are measured from the supporting hand.
  // Positive paper X is the reader's right (our left). The upper edge of
  // the page is nearer the viewer, the lower edge is against the chest.
  function contact(tool,n){
    const step=(a,b)=>{
      const t=min(1,max(0,(n-a)/(b-a)))
      return t*t*(3-2*t)
    }
    const pen=(x,y,lift=0)=>[31-x+10+lift,1-.52*y-11-1.5*lift]
    const trace=(points,t)=>{
      const j=min(points.length-2,Math.floor(t)),k=t-j
      return points[j].map((v,i)=>v+k*(points[j+1][i]-v))
    }
    switch(tool){
      case 'letter':{
        const t=3*step(.22,.72),j=min(2,Math.floor(t)),f=t-j
        const finish=min(1,f/.72),back=j<2?max(0,(f-.72)/.28):0
        return pen(-18+36*(finish-back),-11+11*(j+back),3*sin(PI*back))
      }
      case 'checklist':{
        const t=3*step(.21,.71),j=min(2,Math.floor(t)),f=t-j
        const [x,y]=trace([[-22,0],[-19,4],[-13,-5],[-22,11]],min(j===2?2:3,f*3))
        return pen(x,y-11+j*11,2*max(0,sin(PI*(3*f-2)))*(f>2/3&&j<2))
      }
      case 'roadmap':return pen(...trace([[-19,10],[-9,-9],[5,5],[18,-10]],3*step(.23,.67)))
      case 'proofread':{
        const a=PI*2*step(.25,.48)
        return pen(4+11*cos(a),8*sin(a)+9*step(.5,.64))
      }
      case 'sketch':{
        const a=2*PI*step(.23,.67)
        return pen(14*cos(a),14*sin(a))
      }
      case 'stamp':return [31,-28+18*(step(.31,.46)-step(.54,.69))]
      case 'compassBoard':{
        const a=2*PI*step(.27,.68)
        return [31-9*cos(a),-17-4.6*sin(a)]
      }
      case 'chess':{
        const move=step(.33,.57)
        // Lift clear of the pieces before crossing the board.
        return [23+31*step(.64,.76),-15+18*move-8*sin(PI*move)-23*step(.58,.68)-10*(1-step(.18,.31))]
      }
      case 'puzzle':return [54-7*step(.3,.52)+11*step(.56,.69),-21+17*step(.32,.53)-16*step(.56,.69)]
      case 'abacus':{
        const t=5*step(.2,.72),j=min(4,Math.floor(t)),f=t-j
        const reset=j===4?0:max(0,(f-.55)/.45)
        return [53-11*(j+reset),-15+8*(min(1,f/.55)-reset)-3*sin(PI*reset)]
      }
      case 'files':return fileMotion(n).point
      case 'envelope':return [55+6*(1-step(.23,.48))+7*step(.58,.74),-28+18*step(.25,.51)-11*step(.58,.74)]
      case 'blocks':return [54-21*step(.24,.45)+21*step(.56,.75),-8-15*(step(.18,.28)-step(.36,.48))-16*step(.56,.72)]
      case 'branch':return [17+33*step(.24,.55),-16-12*sin(PI*step(.24,.55))]
      case 'bug':return [47-15*step(.22,.42)+21*step(.47,.7),-22-12*(step(.41,.58)-step(.7,.81))]
      case 'drum':return [53+3*sin(n*6*PI),-10-16*(.5+.5*cos(8*PI*(n-.24)))]
    }
  }
  function score(add,group){
    return (key,label,seconds,still,beats,tool)=>{
      const track=[neutral,...beats,neutral].map(frame)
      const fields=Object.keys(track[0]).filter(k=>k!=='time')
      let duration=0
      track.forEach((f,i)=>{if(i)duration+=f.time;f.at=duration})
      const tangents=track.map((f,i)=>Object.fromEntries(fields.map(k=>[k,
        i&&i<track.length-1?slope((f[k]-track[i-1][k])/f.time,(track[i+1][k]-f[k])/track[i+1].time):0])))
      function pose(p,{id,n,r,ease,bell}){
        const t=n*duration,blink=p.lid
        let j=1
        while(j<track.length-1&&track[j].at<t)j++
        const a=track[j-1],b=track[j]
        const progress=(t-a.at)/b.time
        for(const field of fields){
          const eye=field==='gaze'||field==='look'
          // Lead the reach with the eyes, then the upper body. The timing
          // offset and its first derivative vanish at either end of a beat.
          const lag=eye ? -1.9 : !tool&&field.startsWith('right') ? .92 :
            !tool&&field.startsWith('left') ? .44 : 0
          const u=progress-lag*(progress*(1-progress))**2,v=u*(1-u)*b.time
          p[field]=a[field]+(b[field]-a[field])*ease(u)+v*((1-u)*tangents[j-1][field]-u*tangents[j][field])
        }
        const active=bell(n,0,.16,.84,1)
        if(!tool){
          // A relaxed reach travels around the chest, not through it.
          for(const [side,sign] of [['left',-1],['right',1]]){
            const height=Math.abs(b[side+'Y']-a[side+'Y'])
            p[side+'X']+=sign*min(7,height*.11)*sin(PI*progress)**2
          }
          if(key==='tap-code'||key==='air-piano'){
            // Cross the keyboard in two runs. The second wrist follows the first.
            const play=bell(n,.15,.24,.72,.83),speed=key==='tap-code'?14:9
            for(const [side,sign] of [['left',-1],['right',1]]){
              const beat=.5+.5*sin(speed*r+sign*1.3)
              p[side+'X']+=play*11*sin(2*r+sign*.44)
              p[side+'Y']+=play*(53-15*beat-p[side+'Y'])
            }
          }
          if(key==='shiver'){
            const shake=2.7*bell(n,.18,.28,.58,.76)*sin(19*r)
            p.leftY+=shake;p.rightY-=shake
          }
        }
        p.lid=max(blink,min(1,max(0,p.lid)))
        p.solo=1;p.held=1
        p.nod+=active*.54*sin(2*r+.1)
        // Small secondary movements belong to the character, not the entire scene.
        p.fin+=active*(.043*sin(2*r-.8)+.004*(p.leftY+p.rightY-85))
        p.tail+=active*(.093*sin(2*r-.7)-.02*p.dx)
        if(key==='wing-check')p.fin+=.44*bell(n,.18,.31,.71,.84)*sin(3*r)
        if(key==='wing-warm')p.fin+=.37*active*(.5-.5*cos(3*r))
        if(key==='tail-tap')p.tail+=.39*active*(.5-.5*cos(4*r))
        if(key==='tail-hide')p.tail+=.43*bell(n,.17,.43,.65,.83)
        if(id==='claude'){
          p.tilt*=.65;p.smile*=.35;p.mouth*=.45
          p.nod*=.72
        }else if(id==='deepseek'){
          p.tail+=.14*active*p.smile*sin(3*r-.4)
          p.nod+=1.4*active*p.smile*sin(3*r)
        }else{
          p.fin+=.16*active*p.smile*sin(4*r)
          p.nod+=1.2*active*p.smile*sin(4*r+.6)
        }
        if(key==='giggle'||key==='hid-smile')p.nod+=1.52*bell(n,.27,.4,.67,.78)*sin(9*r)
        if(key==='smell-rice'||key==='savour')p.nod+=1.34*bell(n,.28,.4,.63,.72)*sin(6*r)
        const point=contact(tool,n)
        if(point){
          // Land before the prop is fully visible and lift away only
          // after releasing it. No independent animation of the pen tip.
          const take=bell(n,.015,.14,.86,.985)
          p.leftX+=(-31-p.leftX)*take
          // Hold the tray below the working arm. Tilt the elbow out
          // before reaching over its far edge, then relax on the way down.
          p.over=take
          p.leftY+=(48+.39*(p.leftY-37)-p.leftY)*take
          p.rightX+=(p.leftX+point[0]-p.rightX)*take
          p.rightY+=(p.leftY+point[1]-p.rightY)*take
          p.rightZ+=(18-p.rightZ)*take
          p.look+=(2.3-p.look)*active*.78
          p.gaze+=(p.rightX*.058-p.gaze)*active*.58
          p.nod+=1.8*active
        }
        if(tool==='plane'){
          const fold=bell(n,.12,.39,.55,.68),carry=bell(n,.14,.27,.62,.78)
          const span=29-14*fold
          p.leftX+=(-span-p.leftX)*carry
          p.rightX+=(span-p.rightX)*carry
          p.look+=active*(1.9-p.look)*.67
        }
        if(tool==='glass'||tool==='kaleido'){
          const look=tool==='glass'?bell(n,.31,.46,.51,.67):bell(n,.27,.39,.61,.76)
          p.rightY+=(-13-p.rightY)*look
          p.rightX+=((tool==='glass'?34:19)-p.rightX)*look
        }
        if(tool==='mirror'||tool==='watch'){
          p.gaze+=((tool==='mirror'?-2.5:2.4)-p.gaze)*active
          p.look+=((tool==='mirror'?0:2)-p.look)*active
        }
        if(tool==='rice'||tool==='hotRice'){
          const hold=bell(n,.08,.2,.8,.91)
          p.leftX+=(-30-p.leftX)*hold
          p.leftY+=(41-p.leftY)*hold
          if(tool==='rice'){
            // Scoop twice. The bowl stays level while the spoon reaches
            // the lips and the second helping disappears.
            p.stick=bell(n,.29,.41,.49,.6)+bell(n,.60,.71,.745,.83)
            p.leftY-=14*p.stick
            p.rightX+=(28-7*p.stick+13*sin(PI*p.stick)-p.rightX)*hold
            p.rightY+=(17-23*p.stick-p.rightY)*hold
            p.nod+=2.8*p.stick*sin(10*r)
          }
        }
        if(tool==='cookie'){
          const apart=1-bell(n,0,.11,.32,.43)
          p.leftX=apart*p.leftX-9*(1-apart)
          p.rightX=apart*p.rightX+9*(1-apart)
        }
        if(tool==='ukulele'){
          const strum=bell(n,.1,.24,.76,.9),beat=sin(8*PI*ease((n-.21)/.56))
          p.leftX+=(-18+4*beat-p.leftX)*strum
          p.leftY+=(40+8*beat-p.leftY)*strum
        }
        if(tool==='hourglass'){
          // The two side pins form a horizontal axle. The wrists tip the
          // frame forward together with a slight side-to-side rock.
          const a=.41*sin(2*PI*ease((n-.23)/.27))
          p.leftX=-22*cos(a);p.rightX=22*cos(a)
          const y=32+22*(1-bell(n,.04,.24,.79,.96))-6*bell(n,.2,.3,.42,.53)
          p.leftY=y-22*sin(a);p.rightY=y+22*sin(a)
          p.leftZ=p.rightZ=9
        }
        if(tool){
          const span={camera:36,harp:33,block:23,pad:35,mug:24,cards:36,
            scales:33,specs:42,refill:26,repo:36,stars:34}[tool]
          if(span){
            const y=(p.leftY+p.rightY)/2
            const level=tool==='refill'?max(12,y+5):tool==='camera'?9+.67*(y+18):tool==='repo'?max(18,y):y
            // Turn the object about its midpoint, maintaining a rigid grip.
            const tilt=tool==='pad'?.26*sin(4*r):tool==='block'?.35*sin(3*r):
              tool==='cards'?.17*sin(2*r):tool==='repo'?.12*sin(2*r):0
            const angle=active*tilt,slide=active*(tool==='cards'?10:tool==='block'?8:tool==='pad'?6:0)*sin(2*r)
            p.leftX=slide-span*cos(angle);p.rightX=slide+span*cos(angle)
            p.leftY=level-span*sin(angle);p.rightY=level+span*sin(angle)
            if(['repo','pad','cards','block','camera'].includes(tool)){
              p.look+=(2.2-p.look)*active*.85
              p.nod+=1.95*active
            }
          }
        }
      }
      add(group,key,label,seconds,still,pose,tool,beats.length)
    }
  }
  return {score,contact,fileMotion}
})()
if(typeof module!=='undefined')module.exports=PetSequence
