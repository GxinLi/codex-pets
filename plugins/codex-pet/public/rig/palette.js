'use strict'
const PetPalette=(()=>{
  // Calibrated against the hair, navy seams and apron in the mirrored
  // breathing take. Apply the drawing's correction before adding effects.
  const targets=[[52,74,91],[62,92,109],[107,151,171]]
  function curve(bins,count,channel){
    const points=[[0,0],[30,channel===2?33:22]]
    const target=targets[channel]
    let sum=0,x=0
    for(const [i,p] of [.15,.5,.85].entries()){
      while(sum<count*p)sum+=bins[x++]
      const input=x-1
      if(input>points.at(-1)[0]+5&&input<173)points.push([input,target[i]])
    }
    // Roll off to near-neutral values on the face, apron and lace.
    points.push([179,channel===2?186:179],[222,channel===0?231:228],[255,255])
    const lut=new Uint8ClampedArray(256)
    for(let i=1;i<points.length;i++){
      const [a,lo]=points[i-1],[b,hi]=points[i]
      for(let j=a;j<=b;j++)lut[j]=lo+(hi-lo)*(j-a)/(b-a)
    }
    return lut
  }
  function matchBlue(data){
    const bins=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)]
    let count=0
    for(let i=0;i<data.length;i+=4){
      const r=data[i],g=data[i+1],b=data[i+2]
      if(data[i+3]<200||b<=r+16||b<=g+12||b<=68||b>=214)continue
      bins[0][r]++;bins[1][g]++;bins[2][b]++;count++
    }
    if(count<data.length/64)return
    const [red,green,blue]=bins.map((b,i)=>curve(b,count,i))
    for(let i=0;i<data.length;i+=4){
      if(!data[i+3])continue
      data[i]=red[data[i]]
      data[i+1]=green[data[i+1]]
      data[i+2]=blue[data[i+2]]
    }
  }
  // Both the exporter and offline Canvas player see the exact same
  // correction. Limit memory to 32 decoded tiles, including in-betweens.
  function painter(id,base){
    if(id!=='deepseek'||!base.width)return (c,...args)=>c.drawImage(...args)
    const cache=new Map()
    return (c,src,x,y,w,h,dx,dy,dw,dh)=>{
      const key=(src===base?'b':'f')+x+'/'+y
      let tile=cache.get(key)
      if(!tile){
        tile=typeof module==='undefined'?document.createElement('canvas'):require('@napi-rs/canvas').createCanvas(w,h)
        tile.width=w;tile.height=h
        const brush=tile.getContext('2d',{willReadFrequently:true})
        brush.drawImage(src,x,y,w,h,0,0,w,h)
        const frame=brush.getImageData(0,0,w,h)
        matchBlue(frame.data)
        brush.putImageData(frame,0,0)
        if(cache.size>=32)cache.delete(cache.keys().next().value)
        cache.set(key,tile)
      }
      c.drawImage(tile,0,0,w,h,dx,dy,dw,dh)
    }
  }
  return {painter,matchBlue}
})()
if(typeof module!=='undefined')module.exports=PetPalette
