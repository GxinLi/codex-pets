'use strict'
// Pack complete, painted poses. The collar, both upper arms, hands and props
// are part of one connected surface. There are no detachable head or arm sprites.
const sharp=require('sharp')
const fs=require('node:fs')
const path=require('node:path')
const {ids}=require('./art.cjs')
const turnArt=require('./turn-art.cjs')
const celArt=require('./cel-art.cjs')
process.chdir(path.resolve(__dirname,'..'))
const destination='plugins/codex-pet/public/rig'
const tiles={
  idle:'idle-1',shut:'idle-2',wave:'wave-2',work:'work-1',think:'think-1',
  ask:'ask-1',pray:'ask-2',jump:'done-2',sleep:'sleep-2',walk:'walk-1',
  tea:'tea-1',ramen:'ramen-1',kick:'dance-1',dance:'dance-2',clap:'dance-4',
  special:'special-1',read:'read-1',bake:'bake-1',kitten:'kitten-1',paint:'paint-1',
  swing:'swing-1',balloon:'balloon-1',garden:'garden-1',puddle:'puddle-1'
}
// Small detached accents (Zzz, sparks, music notes) are animated separately.
// Flood fill over the opaque core, then preserve a two-pixel antialias fringe.
function connected(data,w,h){
  const tags=new Int32Array(w*h),queue=new Int32Array(w*h)
  let count=0,biggest=0
  const keep=new Set()
  for(let i=0;i<tags.length;i++){
    if(tags[i]||data[i*4+3]<96)continue
    tags[i]=++count;queue[0]=i
    let n=1
    for(let j=0;j<n;j++){
      const p=queue[j],x=p%w,y=Math.floor(p/w)
      for(let b=Math.max(0,y-1);b<=Math.min(h-1,y+1);b++)
        for(let a=Math.max(0,x-1);a<=Math.min(w-1,x+1);a++){
          const v=b*w+a
          if(!tags[v]&&data[4*v+3]>=96){tags[v]=count;queue[n++]=v}
        }
    }
    biggest=Math.max(n,biggest)
    if(n>w*h*.012)keep.add(count)
  }
  if(biggest<w*h*.1)throw Error('No solid pose found')
  let l=w,t=h,r=0,b=0
  for(let i=0;i<tags.length;i++){
    const x=i%w,y=Math.floor(i/w)
    if(!data[4*i+3])continue
    let visible=keep.has(tags[i])
    if(!visible&&data[4*i+3]>12){
      for(let j=-2;j<=2&&!visible;j++)for(let k=-2;k<=2;k++)if(keep.has(tags[i+j*w+k])){visible=true;break}
    }
    if(!visible){data.fill(0,i*4,i*4+4);continue}
    l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
  }
  return {left:l,top:t,width:r-l+1,height:b-t+1}
}
const size=320
async function sheet(id,group,names){
  const source='art/sheets/'+id+'-'+group+'.png'
  const {width,height}=await sharp(source).metadata()
  for(const [i,name] of names.entries()){
    const w=Math.floor(width/2),h=Math.floor(height/2)
    const data=await sharp(source).extract({left:(i%2)*w,top:(i>>1)*h,width:w,height:h}).ensureAlpha().raw().toBuffer()
    const rect=connected(data,w,h)
    const raw={width:w,height:h,channels:4}
    const buf=await sharp(data,{raw}).extract(rect).resize(300,280,{fit:'inside'}).png().toBuffer({resolveWithObject:true})
    const left=Math.round((size-buf.info.width)/2),top=305-buf.info.height
    await sharp(buf.data).extend({left,top,right:size-left-buf.info.width,bottom:15,background:'#0000'})
      .png().toFile('art/frames/'+id+'/'+name+'-1.png')
  }
}
async function bind(id){
  await sheet(id,'studio',['read','bake','kitten','paint'])
  await sheet(id,'garden',['swing','balloon','garden','puddle'])
  const spec={},layers=[]
  // The spare cell holds the actual instrument without a bow over its
  // bridge. It supplies the few pixels uncovered by a sliding bow.
  const artwork={...tiles}
  if(id==='gpt')artwork.violin='special-1'
  const turns={}
  for(const group of Object.keys(turnArt.views))Object.assign(turns,await turnArt.load(id,group))
  for(const group of celArt.contactSheets)Object.assign(turns,await celArt.load(id,group))
  for(const name of Object.keys(turns))artwork[name]=name
  const columns=Math.ceil(Math.sqrt(Object.keys(artwork).length))
  for(const [i,[name,frame]] of Object.entries(artwork).entries()){
    const key=name==='special'&&id==='gpt'?'special-2':frame
    const data=turns[name]||await sharp('art/frames/'+id+'/'+key+'.png').ensureAlpha().raw().toBuffer()
    const rect=connected(data,size,size)
    const x=(i%columns)*size,y=Math.floor(i/columns)*size
    const input=await sharp(data,{raw:{width:size,height:size,channels:4}}).png().toBuffer()
    layers.push({input,left:x,top:y})
    spec[name]=[x,y,size,size,rect.left,rect.top,rect.width,rect.height]
  }
  await sharp({create:{width:size*columns,height:size*Math.ceil(layers.length/columns),channels:4,background:'#0000'}})
    .composite(layers).webp({lossless:true,effort:3}).toFile(destination+'/'+id+'.webp')
  return spec
}
;(async()=>{
  fs.mkdirSync(destination,{recursive:true})
  const sheets=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await bind(id)])))
  fs.writeFileSync(destination+'/atlas.js',"'use strict'\nconst PetAtlas = "+JSON.stringify(sheets,null,1)+"\nif(typeof module!=='undefined') module.exports=PetAtlas\n")
})()
