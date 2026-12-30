'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {encode,motion,character}=require('./export.cjs')
const fs=require('node:fs')
const sharp=require('sharp')
const ids=Object.keys(motion.models)
const width=1200,height=400,fps=60
const movie='preview/trio.mp4'
const {lengths}=motion
const workAt=.38+lengths.wave,doneAt=workAt+lengths.work
const teaAt=doneAt+lengths.done,walkAt=teaAt+lengths.ramen
const danceAt=walkAt+lengths.walk,specialAt=danceAt+lengths.dance
const restAt=specialAt+lengths.special,seconds=Math.ceil(restAt+1)
const cues=[
  [.38,'wave','wave','wave'],
  [workAt,'work','think','work'],
  [doneAt-lengths.ask,'work','think','ask'],
  [doneAt,'done','done','done'],
  [teaAt,'tea','ramen','sleep'],
  [walkAt,'walk','idle','wave'],
  [danceAt,'dance','dance','dance'],
  [specialAt,'special','special','special'],
  [restAt,'idle','idle','idle']
]
// Use the same clock at both ends of the cut, including the secondary motion.
function cueTime(row,index){return row[0]+[0,.09,.18][index]}
function shade(c,x,p){
  const d=(1-.24*p.bounce)
  c.save();c.translate(x,361);c.scale(115*d,15*d)
  const g=c.createRadialGradient(0,0,.05,0,0,1)
  g.addColorStop(0,'#3c482884');g.addColorStop(.54,'#51512d4e');g.addColorStop(1,'#4f502600')
  c.globalAlpha=1-.55*p.bounce
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
async function gallery(){
  fs.mkdirSync('preview',{recursive:true})
  const backdrop=await loadImage(await sharp('art/meadow.png').resize(width,height).png().toBuffer())
  const draws=await Promise.all(ids.map(character))
  const poster=createCanvas(960,640),ctx=poster.getContext('2d')
  ctx.fillStyle='#22242d';ctx.fillRect(0,0,960,640)
  const players=ids.map((id,index)=>{
    for(const [j,key] of ['idle','special'].entries()){
      const n=j===1?.455:.08
      ctx.save();ctx.translate(320*index,j*320)
      draws[index](ctx,motion.sample(id,key,n*motion.lengths[key],5*n),key)
      ctx.restore()
    }
    return motion.player(id,'idle',cueTime(cues.at(-1),index)-seconds)
  })
  fs.writeFileSync('preview/dark.png',poster.toBuffer('image/png'))
  const next=[0,0,0]
  await encode(width,height,fps,seconds*fps,(c,i,canvas)=>{
    const t=i/fps
    c.drawImage(backdrop,0,0)
    for(const [j,player] of players.entries()){
      const row=cues[next[j]]
      if(row&&t>=cueTime(row,j)){
        player.set(row[j+1],cueTime(row,j))
        next[j]++
      }
      const {pose,name,amount}=player.frame(t)
      // One step to join the dance, followed by a gentle return on the beat.
      const step=j?0:motion.bell(t,walkAt,danceAt,danceAt+.14,danceAt+1.52)
      const x=[238,600,962][j]+49*step
      shade(c,x+pose.dx*.7,pose)
      c.save();c.translate(x-176,27);c.scale(1.1,1.1)
      draws[j](c,pose,name,amount);c.restore()
    }
    if(!i)fs.writeFileSync('preview/trio.png',canvas.toBuffer('image/png'))
  },['-an','-c:v','libx264','-preset','fast','-threads','4','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',movie])
  // One seamless loop at the actual tempo of the signature actions.
  const frames=motion.lengths.special*25
  await encode(840,280,25,frames,(c,i)=>{
    const n=i/frames
    c.save();c.scale(.7,.7)
    c.drawImage(backdrop,0,0)
    for(const [j,id] of ids.entries()){
      const p=motion.sample(id,'special',n*motion.lengths.special,n*5)
      const x=[238,600,962][j]
      shade(c,x+p.dx*.7,p)
      c.save();c.translate(x-176,27);c.scale(1.1,1.1)
      draws[j](c,p,'special');c.restore()
    }
    c.restore()
  },['-filter_complex','[0:v]split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle',
    '-loop','0','preview/trio.gif'])
}
gallery().catch(e=>{console.error(e);process.exitCode=1})
