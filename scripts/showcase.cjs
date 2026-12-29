'use strict'
// Replay the desktop gesture timeline. Optional comparison uses only decoded
// exported WebP frames, including their original timing and antialiasing.
const {createCanvas,ImageData}=require('@napi-rs/canvas')
const sharp=require('sharp')
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {encode,motion,character}=require('./export.cjs')
const {animator,seconds}=require('./clips.cjs')
const ids=Object.keys(motion.models)
const film=file=>['-an','-c:v','libx264','-preset','fast','-threads','4','-crf','15',
  '-pix_fmt','yuv420p','-movflags','+faststart',file]
function stage(rows,compare=false){
  const bg=createCanvas(1024,rows*328+16),c=bg.getContext('2d')
  const g=c.createLinearGradient(0,0,960,rows*324)
  g.addColorStop(0,'#292734');g.addColorStop(.54,'#393441');g.addColorStop(1,'#202637')
  c.fillStyle=g;c.fillRect(0,0,bg.width,bg.height)
  for(let j=0;j<rows;j++){
    const y=328*j
    c.save();c.translate(0,y)
    if(j){c.fillStyle='#fff9ee24';c.fillRect(26,6,972,1)}
    if(compare){
      c.fillStyle=j?'#b0ead4':'#decfbd';c.font='bold 21px sans-serif'
      c.fillText(j?'v'+require('../package.json').version:'Before',20,38)
    }
    for(let i=0;i<3;i++){
      c.save();c.translate(192+320*i,311);c.scale(119,12)
      const shade=c.createRadialGradient(0,0,0,0,0,1)
      shade.addColorStop(0,'#100e1c96');shade.addColorStop(1,'#120d2000')
      c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore()
    }
    c.restore()
  }
  return bg
}
async function showcase(){
  const draw=await Promise.all(ids.map(character)),bg=stage(1)
  function render(c,i,key,n,y=0){
    const {pose,name,amount}=animator(ids[i],key)(n)
    c.save();c.translate(32+320*i,8+y);draw[i](c,pose,name,amount);c.restore()
  }
  const poster=stage(2),c=poster.getContext('2d')
  const strip=stage(1)
  for(let i=0;i<3;i++){
    const n=[.212,.302,.108][i]
    render(c,i,'paint',n)
    render(strip.getContext('2d'),i,'paint',n)
  }
  fs.writeFileSync('preview/paint.png',strip.toBuffer('image/png'))
  for(let i=0;i<3;i++)render(c,i,['read','work','kitten'][i],[.429,.28,.63][i],328)
  fs.writeFileSync('preview/studio.png',poster.toBuffer('image/png'))
  // A continuous loop for the art guide. Each painter works at her own phase.
  const frames=Math.round(motion.lengths.paint*30)
  await encode(768,258,30,frames,(c,j)=>{
    c.save();c.scale(.75,.75);c.drawImage(bg,0,0)
    for(let i=0;i<3;i++){
      const n=motion.loop(j/frames+[.212,.302,.108][i])
      c.save();c.translate(32+320*i,8)
      draw[i](c,motion.sample(ids[i],'paint',n*motion.lengths.paint,5*n),'paint')
      c.restore()
    }
    c.restore()
  },['-an','-c:v','libwebp_anim','-quality','84','-compression_level','2','-loop','0',
    '-pix_fmt','yuv420p','preview/paint.webp'])
  const shots=['paint','read','work','bake','kitten','garden']
  let count=0
  const cuts=shots.map(key=>{
    const start=count
    count+=Math.round(seconds(key)*60)
    return {key,start,end:count}
  })
  await encode(bg.width,bg.height,60,count,(c,frame)=>{
    const {key,start,end}=cuts.find(shot=>frame<shot.end)
    c.drawImage(bg,0,0)
    for(let i=0;i<3;i++)render(c,i,key,(frame-start)/(end-start))
  },film('preview/studio.mp4'))
}
// Decode the published WebPs for the magnified view, so any problems in
// the final export stay visible. Preserve 30 fps and the source timing.
async function details(){
  const crops={
    tea:[[93,123,128],[85,119,128],[100,133,128]],
    read:[[74,154,170],[67,146,170],[82,163,170]],
    special:[[90,114,190],[41,89,190],[78,112,178]]
  }
  const bg=stage(2),tile=createCanvas(320,320),ctx=tile.getContext('2d')
  const poster=createCanvas(1024,626),art=poster.getContext('2d')
  art.drawImage(bg,0,0,1024,626)
  const clips=[]
  let total=0
  for(const key in crops){
    const count=Math.round(30*motion.lengths[key]),data=[]
    for(const id of ids){
      const pixels=await sharp('art/exports/webp/'+id+'/'+key+'.webp',{animated:true}).ensureAlpha().raw().toBuffer()
      if(pixels.length!==320*320*4*count)throw Error('Frame count '+key)
      data.push(pixels)
    }
    clips.push({key,count,data,start:total})
    total+=count
  }
  function crop(c,dy,i,coords){
    const [x,y,w]=coords
    c.save()
    c.fillStyle='#242431';c.beginPath();c.roundRect(35+320*i,dy,314,198,14);c.fill();c.clip()
    c.imageSmoothingQuality='high'
    c.drawImage(tile,x,y,w,w*198/314,35+320*i,dy,314,198)
    c.restore()
  }
  await encode(1024,556,30,total,(c,n)=>{
    const clip=clips.findLast(e=>n>=e.start)
    const {key,count,data,start}=clip,j=n-start,row=clips.indexOf(clip)
    c.drawImage(bg,0,0)
    for(const [i,b] of data.entries()){
      const frame=new Uint8ClampedArray(b.buffer,b.byteOffset+j*320*320*4,320*320*4)
      ctx.putImageData(new ImageData(frame,320,320),0,0)
      c.drawImage(tile,32+320*i,8)
      crop(c,346,i,crops[key][i])
      if(j===Math.round([.44,.429,.242][row]*count))crop(art,10+204*row,i,crops[key][i])
    }
  },film('preview/details.mp4'))
  fs.writeFileSync('preview/details.png',poster.toBuffer('image/png'))
}
async function compare(before){
  const bg=stage(2,true),tile=createCanvas(320,320),ctx=tile.getContext('2d')
  fs.mkdirSync('.work',{recursive:true})
  const dir=fs.mkdtempSync('.work/compare-')
  const order=[]
  try{
    for(const key of ['special','read','wave','work','bake','garden','tea','paint']){
      const sources=[]
      for(const folder of [before,'art/exports/webp'])for(const id of ids){
        const image=sharp(path.join(folder,id,key+'.webp'),{animated:true})
        const {width,pageHeight,delay}=await image.metadata()
        if(width!==320||pageHeight!==320||!delay.every(t=>Math.abs(t-1000/30)<2))
          throw Error('Expected 320px and 30 fps for '+key)
        sources.push({pixels:await image.ensureAlpha().raw().toBuffer(),count:delay.length})
      }
      const count=Math.min(...sources.map(x=>x.count))
      const file=key+'.mp4',bytes=320*320*4
      await encode(bg.width,bg.height,30,count,(c,n,canvas)=>{
        c.drawImage(bg,0,0)
        for(const [i,s] of sources.entries()){
          const data=new Uint8ClampedArray(s.pixels.buffer,s.pixels.byteOffset+bytes*n,bytes)
          ctx.putImageData(new ImageData(data,320,320),0,0)
          c.drawImage(tile,32+320*(i%3),8+(i>=3?328:0))
        }
        if(key==='read'&&n===77)fs.writeFileSync('preview/compare.png',canvas.toBuffer('image/png'))
      },film(path.join(dir,file)))
      order.push('file '+file)
    }
    fs.writeFileSync(path.join(dir,'list.txt'),order.join('\n')+'\n')
    execFileSync(process.env.FFMPEG_BIN||'ffmpeg',['-loglevel','error','-y','-f','concat','-i',
      path.join(dir,'list.txt'),'-c','copy','-movflags','+faststart','preview/compare.mp4'])
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
fs.mkdirSync('preview',{recursive:true})
const job=process.argv[2]?compare(process.argv[2]):details().then(showcase)
job.catch(e=>{console.error(e);process.exitCode=1})
