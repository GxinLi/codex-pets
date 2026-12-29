'use strict'
const sharp=require('sharp')
const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const {ids,actions}=require('../plugins/codex-pet/public/room.js')
const {lengths}=require('../plugins/codex-pet/public/rig/motion.js')
const pixels=320*320
function decode(args,limit){
  const p=spawnSync(process.env.FFMPEG_BIN||'ffmpeg',
    ['-loglevel','error','-threads','2','-filter_threads','1',...args,'pipe:1'],{maxBuffer:limit})
  if(p.error)throw p.error
  assert.equal(p.status,0,p.stderr.toString())
  return p.stdout
}
// Compare colour too. Internal motion (e.g. a hand or blinking eyes) need
// not change the outer contour of a fully opaque area.
function checkAlpha(buf,frames,file,rgba=false){
  const stride=pixels*(rgba?4:2.5)
  assert.equal(buf.length,frames*stride,file)
  const alpha=Buffer.allocUnsafe(frames*pixels)
  let previous
  for(let i=0;i<frames;i++){
    const packet=buf.subarray(stride*i,stride*(i+1))
    if(previous)assert(!packet.equals(previous),file+' duplicate frame at '+i)
    previous=packet
    const data=alpha.subarray(i*pixels,(i+1)*pixels)
    if(rgba)for(let j=0;j<pixels;j++)data[j]=packet[j*4+3]
    else data.set(packet.subarray(stride-pixels))
    let body=0,edge=0
    for(let n=0;n<pixels;n+=17)if(data[n]>128)body++
    for(let k=0;k<320;k++){
      edge=Math.max(edge,data[k],data[pixels-k-1],data[k*320],data[k*320+319])
    }
    assert(body>750&&body<4700,file+' empty or opaque at '+i)
    assert(edge<12,file+' cropped at '+i+', opacity='+edge)
  }
  return alpha
}
async function check(){
  let frames=0,total=0
  for(const id of ids){
    for(const name of Object.keys(actions)){
      const key=id+'/'+name,count=Math.round(lengths[name]*30)
      const file='art/exports/webp/'+key+'.webp'
      const video='art/webm/'+key+'.webm'
      const meta=await sharp(file,{animated:true}).metadata()
      assert.deepEqual([meta.width,meta.pageHeight,meta.pages,meta.hasAlpha,meta.loop],[320,320,count,true,0],key)
      assert(meta.delay.every(x=>x>=32&&x<=35),key)
      const alpha=checkAlpha(await sharp(file,{animated:true}).ensureAlpha().raw().toBuffer(),count,file,true)
      const raw=decode(['-c:v','libvpx-vp9','-i',video,'-pix_fmt','yuva420p','-f','rawvideo'],pixels*2.5*(count+1))
      const masks=checkAlpha(raw,count,video)
      let difference=0
      for(let k=0;k<masks.length;k+=23)difference+=Math.abs(masks[k]-alpha[k])
      assert(difference*23/masks.length<2,video+' alpha differs from the WebP')
      total++
      frames+=count
    }
    console.log(id+' verified')
  }
  console.log(total+' pairs of transparent animations, '+frames+' frames per format')
  const gif=await sharp('preview/trio.gif',{animated:true}).metadata()
  assert.equal(gif.pages,100)
  assert.equal(gif.loop,0)
  const hashes=decode(['-i','preview/trio.mp4','-f','framemd5'],512*1024)
    .toString().split('\n').filter(s=>s.startsWith('0,')).map(s=>s.split(',').at(-1).trim())
  assert.equal(hashes.length,1500)
  assert.equal(new Set(hashes).size,1500)
  console.log('movie verified · '+hashes.length+' distinct frames')
  const demo=decode(['-i','preview/bubbles.mp4','-f','framemd5'],256*1024)
    .toString().split('\n').filter(s=>s.startsWith('0,')).map(s=>s.split(',').at(-1).trim())
  assert.equal(demo.length,750)
  assert.equal(new Set(demo).size,750)
  console.log('bubble demo verified · '+demo.length+' distinct frames')
}
check().catch(e=>{console.error(e);process.exitCode=1})
