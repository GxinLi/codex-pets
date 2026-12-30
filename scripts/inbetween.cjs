'use strict'
// Build-time temporal interpolation for whole transparent animation frames.
// Runtime playback never loads a model or applies displacement to a body part.
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads')
// Estimate motion and sample the original alpha at the drawing resolution.
// Contact and release boundaries bypass this pass.
const size=320,N=size*size
const model=process.env.PET_RGBA_MODEL||'.work/cel/rgba.onnx'
const folder=path.resolve(process.env.PET_FRAME_CACHE||'.work/cel/intermediate')
const version='rgba426.2'
const hash=data=>createHash('sha256').update(data).digest('hex').slice(0,20)
const cachePath=(a,b,count)=>path.join(folder,version+'-'+a+'-'+b+'-'+count)
async function worker(){
  const ort=require('onnxruntime-node')
  const session=await ort.InferenceSession.create(model,{intraOpNumThreads:1,interOpNumThreads:1})
  const input=new ort.Tensor('float32',new Float32Array(7*N),[1,7,size,size])
  const plates=new ort.Tensor('float32',new Float32Array(8*N),[2,4,size,size])
  const pixels=Buffer.alloc(N*4)
  function fill(data,j){
    for(let i=0;i<N;i++){
      const alpha=data[i*4+3]/255
      plates.data[(4*j+3)*N+i]=alpha
      for(let k=0;k<3;k++){
        const v=data[i*4+k]*alpha/255
        plates.data[(4*j+k)*N+i]=v
        input.data[(3*j+k)*N+i]=v+(1-alpha)*.87
      }
    }
  }
  async function build({a,b,count}){
    fill(fs.readFileSync(path.join(folder,a)),0)
    fill(fs.readFileSync(path.join(folder,b)),1)
    const frames=[]
    for(let j=1;j<=count;j++){
      input.data.fill(j/(count+1),6*N)
      const {output}=await session.run({input,plates})
      if(output.data.length!==N*4)throw Error('Expected four channels from the RGBA model')
      const frame=output.data
      for(let i=0;i<N;i++){
        const alpha=frame[i+3*N]
        if(alpha<.025){pixels.writeUInt32LE(0,i*4);continue}
        for(let k=0;k<3;k++)pixels[4*i+k]=Math.max(0,Math.min(255,Math.round(255*frame[i+k*N]/alpha)))
        pixels[4*i+3]=Math.min(255,Math.round(255*alpha))
      }
      frames.push(Buffer.from(pixels))
    }
    const dest=cachePath(a,b,count),tmp=dest+'.'+process.pid+'.'+workerData+'.tmp'
    fs.writeFileSync(tmp,Buffer.concat(frames))
    fs.renameSync(tmp,dest)
  }
  parentPort.on('message',async task=>{
    if(!task){await session.release();parentPort.close();return}
    await build(task);parentPort.postMessage(1)
  })
}
if(!isMainThread)worker().catch(error=>{throw error})

async function generate(rgba,pairs){
  fs.mkdirSync(folder,{recursive:true})
  pairs=pairs.filter(([, ,count])=>count>0)
  const keys={},queue=[]
  for(const key of new Set(pairs.flatMap(([a,b])=>[a,b]))){
    if(!rgba[key])throw Error('Unknown drawing '+key)
    const frame=rgba[key]
    if(frame.length!==N*4)throw Error('Expected a 320px whole drawing for '+key)
    keys[key]=hash(frame)
    const file=path.join(folder,keys[key])
    if(!fs.existsSync(file))fs.writeFileSync(file,frame)
  }
  for(const [from,to,count] of pairs){
    const a=keys[from],b=keys[to]
    if(!fs.existsSync(cachePath(a,b,count)))queue.push({a,b,count})
  }
  const jobs=Number(process.env.PET_CEL_JOBS||4)
  const total=queue.length
  if(total)console.log('Rendering',total,'whole-frame transitions')
  await Promise.all(Array.from({length:Math.min(jobs,total)},(_,i)=>new Promise((resolve,reject)=>{
    const worker=new Worker(__filename,{workerData:i})
    const next=()=>worker.postMessage(queue.pop()||null)
    worker.on('message',next)
    worker.once('error',reject)
    worker.once('exit',code=>code?reject(Error('Interpolation worker '+code)):resolve())
    next()
  })))
  return ([a,b,count])=>fs.readFileSync(cachePath(keys[a],keys[b],count))
}
module.exports={generate,size}
