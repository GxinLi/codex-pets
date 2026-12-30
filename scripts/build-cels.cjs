'use strict'
// Optional art build, never invoked by the player. Save key drawings and
// adjacent in-betweens once. The same forward and reverse motions share cells.
const fs=require('node:fs')
const path=require('node:path')
const sharp=require('sharp')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {createHash}=require('node:crypto')
const sources=require('./cel-art.cjs')
const {generate,size}=require('./inbetween.cjs')
const cels=require('../plugins/codex-pet/public/rig/cels.js')
const atlas=require('../plugins/codex-pet/public/rig/atlas.js')
const root=path.resolve(__dirname,'../plugins/codex-pet/public/rig')
const packed=(id)=>path.join(root,id+'-film.webp')
process.chdir(path.join(__dirname,'..'))
async function drawings(id,pairs){
  const image=await loadImage(path.join(root,id+'.webp'))
  const rgba={},pad=createCanvas(320,320),c=pad.getContext('2d')
  const needed=new Set(pairs.flatMap(([a,b])=>[a,b]))
  for(const k of needed)if(atlas[id][k]){
    c.clearRect(0,0,320,320)
    c.drawImage(image,...atlas[id][k].slice(0,4),0,0,320,320)
    rgba[k]=Buffer.from(c.getImageData(0,0,320,320).data)
  }
  for(const group of Object.keys(sources.groups)){
    if(sources.contactSheets.includes(group))continue
    Object.assign(rgba,await sources.load(id,group))
  }
  for(const [key,file] of Object.entries(sources.original)){
    if(!needed.has(key))continue
    rgba[key]=await sharp('art/frames/'+id+'/'+file+'.png').ensureAlpha().raw().toBuffer()
  }
  return rgba
}
async function build(id){
  const pairs=cels.pairs(id),rgba=await drawings(id,pairs)
  const {tile,columns,key,links,count:n}=cels.layout(id,atlas[id])
  if(tile!==size)throw Error('The source and intermediate cels must use the same resolution')
  const hash=createHash('sha256').update(JSON.stringify({pairs,tile,columns,quality:97}))
  for(const k of new Set(pairs.flatMap(([a,b])=>[a,b]))){
    if(!rgba[k])throw Error(id+' missing cel '+k)
    hash.update(rgba[k])
  }
  const digest=hash.digest('hex')
  const meta={digest,tile,columns,key,links}
  const index=path.join(root,id+'-film.json')
  if(!process.env.PET_REBAKE&&fs.existsSync(index)&&fs.existsSync(packed(id))&&JSON.parse(fs.readFileSync(index)).digest===digest)return
  console.log(id,'packing',n,'exposures')
  const read=await generate(rgba,pairs)
  const width=columns*tile,height=Math.ceil(n/columns)*tile
  const sheet=Buffer.alloc(width*height*4)
  // Copy native RGBA rows directly. Never downsample the character for
  // packing and then enlarge it again for the output video.
  function place(frame,j){
    if(frame.length!==tile*tile*4)throw Error('Invalid cel '+j+' for '+id)
    const x=j%columns*tile,y=Math.floor(j/columns)*tile
    for(let v=0;v<tile;v++)frame.copy(sheet,4*((y+v)*width+x),4*v*tile,4*(v+1)*tile)
  }
  for(const [k,index] of Object.entries(key))place(rgba[k],index)
  for(const pair of pairs){
    const [a,b,length]=pair
    if(!length)continue
    const start=links[a+'~'+b][0],frames=read(pair),stride=size*size*4
    for(let i=0;i<length;i++)place(frames.subarray(i*stride,(i+1)*stride),start+i)
  }
  const dest=packed(id)
  await sharp(sheet,{raw:{width,height,channels:4}}).webp({quality:97,alphaQuality:100,effort:3,smartSubsample:true}).toFile(dest+'.tmp')
  fs.renameSync(dest+'.tmp',dest)
  fs.writeFileSync(index,JSON.stringify(meta,null,0)+'\n')
  console.log(id,width,height,fs.statSync(dest).size)
}
if(require.main===module){
  const id=process.argv[2]
  if(id)build(id).catch(e=>{console.error(e);process.exitCode=1})
  else{
    // An ONNX binding loaded by a worker may not register again after
    // that worker exits. Release each atlas and its runtime together.
    const {execFileSync}=require('node:child_process')
    for(const who of Object.keys(atlas))execFileSync(process.execPath,[__filename,who],{stdio:'inherit'})
  }
}
module.exports={build,drawings}
