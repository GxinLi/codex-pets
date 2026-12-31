'use strict'
// A repeatable sampler of twelve idle gestures. Render the release timeline
// for each actor independently, including the breath between gestures.
const {loadImage}=require('@napi-rs/canvas')
const sharp=require('sharp')
const {encode,character,motion}=require('./export.cjs')
const {animator,seconds}=require('./clips.cjs')
const fps=60
async function main(){
  const ids=Object.keys(motion.models)
  const plan=[['butterfly','read','balance','petals'],['music','balloon','breeze','drowsy'],
    ['puddle','fireflies','sneeze','snow']]
  const bg=await loadImage(await sharp('art/meadow.png').resize(1120,418).png().toBuffer())
  const draw=await Promise.all(ids.map(character))
  const cuts=plan.map((list,j)=>{
    let start=[0,.8,1.6][j]
    return list.map((key,i)=>{
      const length=seconds(key,ids[j])
      const cut={at:animator(ids[j],key),start,length}
      start+=length+[4,4.6,4.3][(i+j)%3]
      return cut
    })
  })
  const idle=ids.map(id=>animator(id,'idle'))
  const duration=Math.max(...cuts.map(a=>a.at(-1).start+a.at(-1).length))+1
  await encode(1120,418,fps,Math.round(duration*fps),(c,i)=>{
    const t=i/fps
    c.drawImage(bg,0,0)
    for(let j=0;j<3;j++){
      const clip=cuts[j].findLast(e=>e.start<=t)
      const next=cuts[j].find(e=>e.start>t)
      const end=clip?clip.start+clip.length:0
      const {pose,name,amount}=clip&&t<end?clip.at((t-clip.start)/clip.length)
        :idle[j](clip?(t-end)/((next?.start??end+5)-end):t/5)
      c.save()
      c.translate(59+340*j,43)
      c.fillStyle='#48584132';c.beginPath();c.ellipse(160,302,76,9,0,0,Math.PI*2);c.fill()
      draw[j](c,pose,name,amount)
      c.restore()
    }
  },['-an','-c:v','libx264','-preset','fast','-threads','4','-crf','16','-pix_fmt','yuv420p',
    '-movflags','+faststart','preview/idle.mp4'])
}
main().catch(err=>{console.error(err);process.exitCode=1})
