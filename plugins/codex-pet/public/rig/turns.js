'use strict'
// Degrees are unwrapped so a pirouette can pass through 180 without
// restarting, or come back over the same shoulder. Timings are percentages.
// A repeated angle is a deliberate hold. The intervening drawings have
// their own foot contacts and sleeve, hem, hair and tail silhouettes.
const PetTurns=(()=>{
  const {lengths,ease,bell,walkTurn,walkSeconds}=typeof module==='undefined'?PetMotion:require('./motion.js')
  const {sin,cos,PI,abs,min,max,round,floor}=Math
  const profile=.186,turnStep=1000/24,napStep=1000/24
  const paths={
    'cloud-spin':[[20,0],[34,-123],[40,-180],[49,-270],[58,-360]],
    'leaf-waltz':[[15,0],[31,90],[40,135],[45,135],[68,0]],
    // The original starts its first circle near 1.25s and its second near
    // 3.5s. Both turn before the celebratory settle, with no pause at the back.
    dance:[[16.4,0],[22.4,57],[29,181],[36,268],[44.3,360],[46,360],[53.7,540],[63.7,720]],
    peek:[[12,0],[22,-90],[31,-90],[41,0],[58,0],[68,90],[77,90],[87,0]],
    butterfly:[[11,0],[22,90],[32,90],[45,190],[55,270],[69,270],[82,360]],
    fireflies:[[15,0],[25,-90],[35,-180],[56,-180],[63,-135],[76,0]],
    breeze:[[16,0],[26,90],[49,90],[55,135],[72,135],[85,0]],
    paint:[[.5,0],[profile*100,90],[(1-profile)*100,90],[99.5,0]],
    petals:[[22,0],[31,-90],[40,-180],[49,-270],[61,-360]],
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
    scan:[[25,0],[32,-90],[39,-180],[54,-180],[61,-270],[69,-360]],
    'tail-tap':[[5,0],[21,-135],[25,-135],[41,0]],
    'tail-hide':[[5,0],[27,-180],[33,-180],[55,0]],
    'smell-rice':[[16,0],[30,-90],[35,-90],[46,0]],
    'hid-smile':[[29,0],[44,135],[50,135],[67,0]],
    'fin-check':[[35,0],[46,-90],[50,-90],[61,0]],
    detective:[[27,0],[35,90],[49,90],[58,0]],
    follow:[[17,0],[25,-90],[37,-90],[45,-180],[54,-270],[67,-270],[77,-360]]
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
  const referenceActions=new Set(['peek','breeze','fireflies','petals','scan','follow','detective'])
  const referenceFor=(id,key)=>id==='deepseek'&&referenceActions.has(key)
  // Bearings observed in the supplied first turn in its original direction.
  // Keep the spacing of the separate frames through profile and rear view.
  const referenceMarks=[[0,29],[44,36],[90,41],[139,46],[180,51],[209,56],
    [244,61],[274,66],[307,71],[342,77],[360,81]]
  const referenceFrames=82,referenceColumns=10
  function reference(angle){
    const yaw=(angle%360+360)%360
    let i=1
    while(referenceMarks[i][0]<yaw)i++
    const [a,x]=referenceMarks[i-1],[b,y]=referenceMarks[i]
    return x+(y-x)*(yaw-a)/(b-a)
  }
  // Drawings on a closed ring. Always use the same back at the wrap,
  // including when the pet pauses or reverses with its back to us.
  const bearings=Array.from({length:16},(_,i)=>i===0?'idle':i===8?'back':
    (i>8?'left':'right')+angles[min(i,16-i)])
  const painted=bearings.flatMap((name,i)=>[name,'lead'+i,'pivot'+i,'follow'+i])
  const angleStep=360/painted.length
  const steps=side=>[0,1,2,3].flatMap(i=>['step'+side+i,'pass'+side+i])
  const strides={L:steps('L'),R:steps('R')}
  const reach={butterfly:[[.22,.32],[.55,.69]],breeze:[[.26,.49]],invite:[[.24,.30]],
    'smell-rice':[[.30,.35]],snow:[[.23,.29]],follow:[[.64,.73]]}
  const between=(a,b,k)=>({a,b,k,key:k<.5?a:b})
  function ring(keys,u){
    const j=floor(u),i=(j%keys.length+keys.length)%keys.length
    return between(keys[i],keys[(i+1)%keys.length],u-j)
  }
  function stride(n,angle){
    const index=abs(angle)/22.5,cycle=strides[angle<0?'L':'R']
    if(index<3)return ring(painted,angle/angleStep)
    // The turn ends 80% into a stride, not at the planted pose (50%).
    // Pick up the gait over the last few degrees instead of cutting
    // directly from the planted foot to the opposite arm swing.
    const plant=3.65
    if(index<plant)return between(angle<0?'left67':'right67',cycle[4],(index-3)/(plant-3))
    const step=8*(n+.083*sin(2*PI*n))
    return ring(cycle,4+(step-4)*ease((index-plant)/(4-plant)))
  }
  // The whale's follow4 shows a full eye again after it disappears behind
  // the fringe. Space the remaining drawings evenly across the same arc.
  const whaleProfile=['right90','lead4','pivot4','right112']
  function exposure(name,n,angle,id){
    if(name==='walk')return stride(n,angle)
    if(abs(abs(angle)-90)<.0001){
      for(const [l,r] of reach[name]||[]){
        if(n>l&&n<r){
          const w=(r-l)*.42,left=angle<0
          return between(left?'left90':'right90',left?'reachLeft':'reachRight',bell(n,l,l+w,r-w,r))
        }
      }
    }
    if(id==='deepseek'&&angle>=90&&angle<112.5)return ring(whaleProfile,(angle-90)/7.5)
    return ring(painted,angle/angleStep)
  }
  function frame(id,name,p,amount=1){
    const walk=name==='walk'
    if(!walk&&!paths[name])return null
    const n=p.phase
    // First turn to face the easel. The seated drawings take over only
    // once the standing figure is in profile, and reverse on the way up.
    if(name==='paint'&&n>=profile&&n<=1-profile)return null
    const yaw=heading(id,name,n)
    const angle=walk?90*p.stride:rotate(yaw)*(name==='paint'||name==='dance'?1:ease(amount))
    if(abs(angle)<.0001)return walk?{rest:true}:null
    const phase=2*PI*n,spin=name==='dance'||name==='petals'||name==='cloud-spin'||name==='leaf-waltz'
    const speed=walk?0:(heading(id,name,n+.01)-heading(id,name,n-.01))/(.02*lengths[name])
    const push=Math.tanh(speed/198),weight=walk?abs(p.stride):abs(push)
    const step=walk?phase:yaw*PI/90
    const rise=walk?2.6*sin(step)**2:weight*(spin?5.1:2.4)*sin(step)**2+
      (name==='cloud-spin'?21*bell(n,.15,.36,.52,.75):0)
    // Transfer weight just ahead of the next pivot and let the body catch up
    // after the feet slow down. Use the unwrapped angle at the rear seam.
    const previous=heading(id,name,n-.027)
    const lag=walk?0:Math.tanh((yaw-previous)/29)
    const lean=walk?.009*sin(phase-.5)*weight:lag*(spin?.049:.028)
    const balance=walk?0:weight*.01*sin(step-.52)
    const bow=name==='peek'?-Math.sign(angle)*.049*bell(abs(angle),28,78,100,140):0
    const x=walk?2*weight*sin(phase):4*lag+weight*2*(1-cos(step))
    return {...exposure(name,n,angle,id),angle,x,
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
  function pairs(id){
    const list=[]
    // Consecutive cells on the same sheet are already individual drawings.
    // Only the joins between sheets need a half step at slow speeds.
    for(const [i,key] of painted.entries())
      list.push([key,painted[(i+1)%painted.length],i%16===15||!i?1:0])
    if(id==='deepseek')list.push(['pivot4','right112',0])
    for(const ring of Object.values(strides))
      for(const [i,key] of ring.entries())list.push([key,ring[(i+1)%ring.length],2])
    for(const s of ['left','right']){
      list.push([s+'67','step'+s[0].toUpperCase()+'2',3])
      list.push([s+'90',s==='left'?'reachLeft':'reachRight',3])
    }
    return list
  }
  return {profile,turnStep,napStep,angleStep,paths,frame,bearings,painted,heading,departure,exposure,pairs,
    referenceFor,reference,referenceFrames,referenceColumns}
})()
if(typeof module!=='undefined')module.exports=PetTurns
