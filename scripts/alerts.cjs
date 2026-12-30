'use strict'
// Feed synthetic Desktop snapshots through the same read-only reducer as the app.
const {loadImage}=require('@napi-rs/canvas')
const sharp=require('sharp')
const fs=require('node:fs')
const {motion,character,encode}=require('./export.cjs')
const {Room,ids,cast,progress}=require('../plugins/codex-pet/public/room.js')
const {activity}=require('../plugins/codex-pet/app/activity.cjs')
const w=1120,h=504,rate=30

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
  const actors=await Promise.all(ids.map(async id=>({id,draw:await character(id),p:motion.player(id,'sleep')})))
  let t=0
  const room=new Room({},()=>{},()=>t*1000)
  const observer=activity(room),frames=[]
  const titles=['更新依赖','选择配色','导出动画']
  const cues=new Map([
    [45,[0,'reasoning']],[102,[1,'fileChange']],[150,[2,'commandExecution']],
    [171,[0,'fileChange']],[220,[1,'waitingOnUserInput']],[259,[0,'commandExecution']],
    [267,[2,'completed']],[313,[1,'reasoning']],[342,[0,'waitingOnApproval']],
    [409,[1,'commandExecution']],[465,[0,'agentMessage']],[479,[1,'completed']],
    [570,[0,'completed']]
  ])
  for(let i=0;i<750;i++){
    t=i/rate
    if(cues.has(i)){
      const [j,type]=cues.get(i),done=type==='completed'
      observer.stream(j===0?'local':'remote',ids[j],'fixture',{
        type:'snapshot',revision:i,conversationState:{
          title:titles[j],threadSource:'user',
          turns:[{turnId:ids[j],status:done?'completed':'inProgress',items:done?[]:[{type}]}],
          threadRuntimeStatus:{type:done?'idle':'active',activeFlags:type.startsWith('waiting')?[type]:[]}
        }
      })
    }
    room.tick()
    frames.push(room.snapshot().pets)
  }
  await encode(w,h,rate,frames.length,(c,i,canvas)=>{
    t=i/rate
    const pets=frames[i]
    c.drawImage(meadow,0,0)
    for(const [j,a] of actors.entries()){
      const {action,phase,bubble:line,asleep}=pets[a.id]
      if(a.last!==action){a.start=t;a.last=action}
      const once=!asleep&&(phase==='ask'||phase==='done')&&t-a.start>=motion.lengths[action]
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
      const label=cast[a.id].model+' · '+(asleep?'睡觉':progress[phase]||(phase==='ask'?'等你确认':'已完成'))
      c.font='bold 18px "Noto Sans CJK SC", sans-serif'
      c.textAlign='center';c.textBaseline='middle'
      const width=c.measureText(label).width+36
      c.beginPath();c.roundRect(-width/2,448,width,40,20);c.fillStyle='#fffffff0';c.fill()
      c.fillStyle=cast[a.id].color;c.fillText(label,0,467)
      c.restore()
    }
    if(i===369)fs.writeFileSync('preview/bubbles.png',canvas.toBuffer('image/png'))
  },['-an','-c:v','libx264','-preset','fast','-threads','4','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','preview/bubbles.mp4'])
}
demo().catch(err=>{console.error(err);process.exitCode=1})
