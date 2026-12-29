'use strict'
const assert=require('node:assert/strict')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const {folder,clipsFor,rate,size,seconds}=require('./clips.cjs')
const {models}=require('../plugins/codex-pet/public/rig/motion.js')
const pixels=size*size,bytes=pixels*5/2
let files=0,total=0
for(const id in models){
  for(const action of clipsFor(id)){
    const file=path.join(folder,id,action+'.webm'),count=Math.round(rate(action)*seconds(action))
    const dec=spawnSync(process.env.FFMPEG_BIN||'ffmpeg',['-loglevel','error','-filter_threads','1',
      '-threads','2','-c:v','libvpx-vp9','-i',file,'-pix_fmt','yuva420p','-vsync','0','-f','rawvideo','pipe:1'],
      {maxBuffer:bytes*(count+2)})
    if(dec.error)throw dec.error
    assert.equal(dec.status,0,dec.stderr.toString())
    assert.equal(dec.stdout.length,count*bytes,id+'/'+action+' frame count')
    let prior
    for(let n=0;n<count;n++){
      // A cup or a page can move while the outer silhouette stays still.
      // Compare the entire decoded frame, then check the alpha plane alone.
      const packet=dec.stdout.subarray(n*bytes,(n+1)*bytes)
      const frame=packet.subarray(bytes-pixels)
      let coverage=0,edge=0
      for(let j=0;j<frame.length;j+=37)if(frame[j]>127)coverage++
      for(let j=0;j<size;j++)edge=Math.max(edge,frame[j],frame[pixels-1-j],frame[j*size],frame[(j+1)*size-1])
      const tag=id+'/'+action+' at '+n
      coverage*=(320/size)**2
      assert(edge<15&&coverage>400&&coverage<2000,tag+' alpha/cropping '+edge+' '+coverage)
      if(prior)assert(!packet.equals(prior),tag+' stalled')
      prior=packet
    }
    files++;total+=count
  }
  console.log(id+' verified')
}
console.log(files,'transparent WebM clips,',total,'frames')
