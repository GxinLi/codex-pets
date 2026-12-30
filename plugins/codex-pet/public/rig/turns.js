'use strict'
// Degrees are unwrapped so a pirouette can pass through 180 without
// restarting, or come back over the same shoulder. Timings are percentages.
// A repeated angle is a deliberate hold. The intervening drawings have
// their own foot contacts and sleeve, hem, hair and tail silhouettes.
const PetTurns=(()=>{
  const {lengths,ease,bell,walkTurn,walkSeconds}=typeof module==='undefined'?PetMotion:require('./motion.js')
  const {sin,PI,abs,min,max,round,floor}=Math
  const profile=.186,turnStep=1000/30,napStep=1000/30
  const paths={
    dance:[[10.65,0],[49,180],[52,180],[90,360]],
    peek:[[6,0],[24,-90],[30,-90],[44,0],[51,0],[69,90],[75,90],[93,0]],
    butterfly:[[5,0],[23,90],[30,90],[50,180],[70,270],[77,270],[95,360]],
    fireflies:[[11,0],[27,-90],[41,-180],[52,-180],[62,-135],[81,0]],
    breeze:[[10,0],[30,90],[49,90],[61,135],[71,135],[92,0]],
    paint:[[.5,0],[profile*100,90],[(1-profile)*100,90],[99.5,0]],
    petals:[[16,0],[36,-90],[54,-180],[69,-270],[86,-360]],
    snow:[[8,0],[23,-90],[29,-90],[46,0]],
    plane:[[5,0],[19,-90],[23,-90],[37,0],[63,0],[77,90],[81,90],[95,0]],
    // The dragon checks the two wings in order, then turns back smiling.
    'wing-check':[[11,0],[27,-135],[35,-135],[47,-180],[54,-180],[65,-225],[71,-225],[87,-360]],
    'wing-warm':[[10,0],[22,-90],[25,-90],[37,0]],
    'double-take':[[6,0],[14,-45],[22,0],[35,-90],[43,-90],[56,0]],
    'shy-praise':[[24,0],[42,-135],[47,-135],[65,0]],
    notice:[[15,0],[28,-90],[34,-90],[46,0]],
    // Let the eyebrow lift read before looking away.
    'arch-brow':[[56,0],[68,90],[74,90],[87,0]],
    listen:[[16,0],[31,90],[40,90],[54,0]],
    invite:[[11,0],[24,-90],[30,-90],[43,0]],
    'brush-hair':[[54,0],[71,135],[76,135],[94,0]],
    braid:[[51,0],[70,-180],[76,-180],[96,0]],
    // The whale follows a sound, overshoots, then looks back. Leave time
    // for the original hand-to-brow and finger-to-cheek beats.
    scan:[[20,0],[32,-90],[45,-180],[49,-180],[62,-270],[74,-360]],
    'tail-tap':[[5,0],[21,-135],[25,-135],[41,0]],
    'tail-hide':[[5,0],[27,-180],[33,-180],[55,0]],
    'smell-rice':[[16,0],[30,-90],[35,-90],[46,0]],
    'hid-smile':[[29,0],[44,135],[50,135],[67,0]],
    'fin-check':[[35,0],[46,-90],[50,-90],[61,0]],
    detective:[[23,0],[38,90],[46,90],[61,0]],
    follow:[[9,0],[26,-90],[34,-90],[48,-180],[64,-270],[73,-270],[86,-360]]
  }
  const angles=[0,22,45,67,90,112,135,157,180]
  const rotate=(angle)=>angle-360*Math.floor((angle+180)/360)
  // Cubic interpolation with zero speed at a reversal. At intermediate
  // marks preserve momentum instead of braking on each quarter-turn.
  const slope=(a,b)=>(b[1]-a[1])/(b[0]-a[0])
  function velocity(path,j){
    if(j<1||j>=path.length-1)return 0
    const a=slope(path[j-1],path[j]),b=slope(path[j],path[j+1])
    return a*b>0?2*a*b/(a+b):0
  }
  // Integrate a short acceleration ramp, a constant-speed pivot and
  // a short braking ramp. A long ease at both ends used to skip every
  // other drawing at the profile, then stall close to the back.
  function pivot(u,ramp){
    if(u<ramp)return u*u/(2*ramp*(1-ramp))
    if(u>1-ramp)return 1-pivot(1-u,ramp)
    return (u-ramp*.5)/(1-ramp)
  }
  function heading(id,name,n){
    const line=paths[name],t=n*100
    if(!line||t<=line[0][0])return 0
    const sign=(name==='dance'&&id==='claude'||name==='petals'&&id==='deepseek')?-1:1
    if(t>=line.at(-1)[0])return sign*line.at(-1)[1]
    let i=1
    while(line[i][0]<t)i++
    const a=line[i-1],b=line[i],span=b[0]-a[0],u=(t-a[0])/span
    if(!velocity(line,i-1)&&!velocity(line,i)){
      const ramp=name==='dance'?.105:name==='paint'?.16:.21
      return sign*(a[1]+(b[1]-a[1])*pivot(u,ramp))
    }
    const m=(1-u)*velocity(line,i-1)-u*velocity(line,i)
    return sign*(a[1]+(b[1]-a[1])*ease(u)+m*span*u*(1-u))
  }
  // Drawings on a closed ring. Always use the same back at the wrap,
  // including when the pet pauses or reverses with its back to us.
  const bearings=Array.from({length:16},(_,i)=>i===0?'idle':i===8?'back':
    (i>8?'left':'right')+angles[min(i,16-i)])
  const painted=bearings.flatMap((name,i)=>[name,'lead'+i,'pivot'+i,'follow'+i])
  const angleStep=360/painted.length
  const steps=side=>[0,1,2,3].flatMap(i=>['step'+side+i,'pass'+side+i])
  const strides={L:steps('L'),R:steps('R')}
  const reach={butterfly:[[.23,.30],[.70,.77]],breeze:[[.30,.48]],invite:[[.24,.30]],
    'smell-rice':[[.30,.35]],snow:[[.23,.29]],follow:[[.64,.73]]}
  const between=(a,b,k)=>({a,b,k,key:k<.5?a:b})
  function ring(keys,u){
    const j=floor(u),i=(j%keys.length+keys.length)%keys.length
    return between(keys[i],keys[(i+1)%keys.length],u-j)
  }
  function stride(n,angle){
    const index=abs(angle)/22.5,cycle=strides[angle<0?'L':'R']
    if(index<3)return ring(painted,angle/angleStep)
    // Both ends of the walking clip land on the same leading foot.
    if(index<3.999)return between(angle<0?'left67':'right67',cycle[4],index-3)
    return ring(cycle,8*(n+.083*sin(2*PI*n)))
  }
  function exposure(name,n,angle){
    if(name==='walk')return stride(n,angle)
    if(abs(abs(angle)-90)<.0001){
      for(const [l,r] of reach[name]||[]){
        if(n>l&&n<r){
          const w=(r-l)*.42,left=angle<0
          return between(left?'left90':'right90',left?'reachLeft':'reachRight',bell(n,l,l+w,r-w,r))
        }
      }
    }
    return ring(painted,angle/angleStep)
  }
  function frame(id,name,p,amount=1){
    const walk=name==='walk'
    if(!walk&&!paths[name])return null
    const n=p.phase
    // First turn to face the easel. The seated drawings take over only
    // once the standing figure is in profile, and reverse on the way up.
    if(name==='paint'&&n>=profile&&n<=1-profile)return null
    const angle=walk?90*p.stride:rotate(heading(id,name,n))*(name==='paint'||name==='dance'?1:ease(amount))
    if(abs(angle)<.0001)return walk?{rest:true}:null
    const phase=2*PI*n,spin=name==='dance'||name==='petals'
    const speed=walk?0:(heading(id,name,n+.01)-heading(id,name,n-.01))/(.02*lengths[name])
    const push=Math.tanh(speed/235),weight=walk?abs(p.stride):abs(push)
    const step=walk?phase:angle*PI/90
    const rise=walk?2.6*sin(step)**2:weight*(spin?6.5:3.1)*sin(step)**2
    const lean=walk?.009*sin(phase-.5)*weight:push*(spin?.025:.014)
    const balance=walk?0:.009*sin(3*phase)+.0045*p.breath
    const bow=name==='peek'?-Math.sign(angle)*.049*bell(abs(angle),28,78,100,140):0
    return {...exposure(name,n,angle),angle,x:walk?2*weight*sin(phase):0,
      y:-rise-.57*p.breath-1,roll:lean+balance+bow}
  }
  // The outgoing desktop clip starts its return at its actual bearing.
  function departure(id,key,t){
    const walk=key==='walk'||key==='walk-left'
    if(!walk&&!paths[key])return 0
    const duration=walk?walkSeconds:lengths[key]
    const k=walk?ease(min(t,duration-t)/walkTurn):ease(min(t/.58,(duration-t)/.62))
    const yaw=walk?(key==='walk'?90:-90)*k:rotate(heading(id,key,t/duration))*(key==='paint'||key==='dance'?1:ease(k))
    const start=round(yaw/angleStep)/4
    if(abs(start)===8)return heading(id,key,1)-heading(id,key,t/duration)>0?-8:8
    return start
  }
  function pairs(){
    const list=[]
    // Consecutive cells on the same sheet are already individual drawings.
    // Only the joins between sheets need a half step at slow speeds.
    for(const [i,key] of painted.entries())
      list.push([key,painted[(i+1)%painted.length],i%16===15||!i?1:0])
    for(const ring of Object.values(strides))
      for(const [i,key] of ring.entries())list.push([key,ring[(i+1)%ring.length],2])
    for(const s of ['left','right']){
      list.push([s+'67','step'+s[0].toUpperCase()+'2',3])
      list.push([s+'90',s==='left'?'reachLeft':'reachRight',3])
    }
    return list
  }
  return {profile,turnStep,napStep,angleStep,paths,frame,bearings,painted,heading,departure,exposure,pairs}
})()
if(typeof module!=='undefined')module.exports=PetTurns
