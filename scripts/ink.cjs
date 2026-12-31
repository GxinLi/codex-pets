'use strict'
// Strengthen the painted linework before chroma subsampling. At the
// outside edge, preserve the original antialiasing and transparent RGB.
function sharpen(size){
  const row=size*4,source=new Uint8ClampedArray(size*row)
  return data=>{
    source.set(data)
    for(let y=1;y<size-1;y++)for(let x=1,i=y*row+4;x<size-1;x++,i+=4){
      if(source[i+3]<238||source[i-1]<238||source[i+7]<238||
         source[i-row+3]<238||source[i+row+3]<238)continue
      for(let j=i;j<i+3;j++){
        const mid=source[j]
        const detail=mid-(source[j-4]+source[j+4]+source[j-row]+source[j+row])*.25
        data[j]=mid+Math.max(-24,Math.min(20,detail*1.15))
      }
    }
  }
}
module.exports={sharpen}
