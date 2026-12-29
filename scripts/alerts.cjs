'use strict'
// Only the remote data is simulated. Use the same observer and room as Windows.
const {loadImage}=require('@napi-rs/canvas')
const sharp=require('sharp')
const fs=require('node:fs')
const {motion,character,encode}=require('./export.cjs')
const {Room,ids}=require('../plugins/codex-pet/public/room.js')
const {tracker}=require('../plugins/codex-pet/app/observer.cjs')
const w=1120,h=472,rate=60

function bubble(c,line,phase){
  const ask=phase==='ask'
  c.save();c.font='bold 21px "Noto Sans CJK SC", sans-serif'
  c.textBaseline='middle';c.textAlign='center'
  const width=c.measureText(line).width+38
  c.shadowColor='#323c5526';c.shadowBlur=13;c.shadowOffsetY=6
  c.fillStyle=ask?'#fff1c9':'#e4ffda'
  c.beginPath();c.roundRect(-width/2,29,width,54,21);c.fill()
  c.shadowColor='transparent'
  c.beginPath();c.moveTo(-9,82);c.lineTo(0,92);c.lineTo(9,82);c.fill()
  c.fillStyle=ask?'#774215':'#195a37'
  c.fillText(line,0,55);c.restore()
}

async function demo(){
  const meadow=await loadImage(await sharp('art/meadow.png').resize(w,h).png().toBuffer())
  const actors=await Promise.all(ids.map(async id=>({id,draw:await character(id),p:motion.player(id)})))
  let t=0
  const room=new Room({},()=>{},()=>t*1000)
  const observer=tracker(room),frames=[]
  const threads=['更新依赖','选择配色','导出动画'].map((name,i)=>({
    id:ids[i],name,status:{type:'active',activeFlags:[]},turn:{id:'demo-'+i,status:'inProgress'}
  }))
  async function fixture(method,params){
    if(method==='thread/loaded/list')return {data:ids}
    if(method==='thread/list')return {data:threads}
    if(method==='thread/turns/list')return {data:[threads.find(t=>t.id===params.threadId).turn]}
    throw Error(method)
  }
  function complete(index){
    threads[index].status={type:'idle'}
    threads[index].turn.status='completed'
  }
  const play=(id,value)=>room.command({type:'play',id,value})
  for(let i=0;i<750;i++){
    t=i/rate
    // Deterministic selections from the same gestures users can play.
    if(i===6)play('gpt','wave')
    if(i===9)play('claude','stretch')
    if(i===19)play('deepseek','dance')
    if(i===216)threads[0].status.activeFlags=['waitingOnApproval']
    if(i===224)play('deepseek','garden')
    if(i===231)play('claude','music')
    if(i===324)threads[1].status.activeFlags=['waitingOnUserInput']
    if(i===432)complete(2)
    if(i===540)complete(0)
    if(i===648)complete(1)
    if(i%108===0)await observer.scan(fixture,t*1000)
    frames.push(room.snapshot().pets)
  }
  await encode(w,h,rate,frames.length,(c,i,canvas)=>{
    t=i/rate
    const pets=frames[i]
    c.drawImage(meadow,0,0)
    for(const [j,a] of actors.entries()){
      const {action,phase,bubble:line}=pets[a.id]
      if(a.last!==action){a.start=t;a.last=action}
      const once=(phase==='ask'||phase==='done')&&t-a.start>=motion.lengths[action]
      a.p.set(once?'idle':action,t)
      const {pose,name,amount}=a.p.frame(t)
      c.save();c.translate(204+j*356,0)
      c.save();c.translate(pose.dx,431);c.scale(128,16)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,'#30421480');g.addColorStop(1,'#46531800')
      c.fillStyle=g;c.globalAlpha=1-.55*pose.bounce;c.fillRect(-1,-1,2,2)
      c.restore()
      c.save();c.translate(-180,90);c.scale(1.125,1.125)
      a.draw(c,pose,name,amount);c.restore()
      if(line)bubble(c,line,phase)
      c.restore()
    }
    if(i===466)fs.writeFileSync('preview/bubbles.png',canvas.toBuffer('image/png'))
  },['-an','-c:v','libx264','-preset','fast','-threads','4','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','preview/bubbles.mp4'])
}
demo().catch(err=>{console.error(err);process.exitCode=1})
