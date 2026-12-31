'use strict'
const PetGround=(()=>{
  // The support lies under the body, inside the wings, tail and particles.
  // Require a solid run two rows deep so a stray snowflake cannot lift it.
  function support(data,size){
    const left=Math.round(size*.31),right=Math.round(size*.69),span=Math.ceil(size*.029)
    for(let y=Math.floor(size*.976);y>size*.76;y--){
      let run=0
      for(let x=left;x<=right;x++){
        const i=4*(y*size+x)+3
        run=data[i]>=134&&data[i-4*size]>=164?run+1:0
        if(run>=span)return y
      }
    }
    return null
  }
  // The fixed foreground plates have their own registration. The swing
  // and drag are deliberately suspended. Only an authored jump lifts
  // both feet above the common ground line.
  const fixed=new Set(['work','paint','garden','swing','drag'])
  function pin(data,size,key,pose){
    if(fixed.has(key))return false
    const actual=support(data,size)
    if(actual===null)return false
    const target=Math.round((303-(pose.jump||0)*.911)*size/320)
    const shift=Math.max(-Math.round(size*.045),Math.min(Math.round(size*.045),target-actual))
    if(!shift)return false
    const bytes=4*size
    if(shift>0){
      data.copyWithin(shift*bytes,0,data.length-shift*bytes)
      data.fill(0,0,shift*bytes)
    }else{
      data.copyWithin(0,-shift*bytes)
      data.fill(0,data.length+shift*bytes)
    }
    return true
  }
  return {pin,support}
})()
if(typeof module!=='undefined')module.exports=PetGround
