'use strict'
// The camera is fixed. Each view contains the entire drawing, including
// the far arm, hair behind the shoulders and the underskirt. Preserve its
// aspect ratio and register it once, before the player ever sees it.
const sharp=require('sharp')
const {painted}=require('../plugins/codex-pet/public/rig/turns.js')
const size=320
const views={
  turn:['right45','right90','right135','right22','back','left22','left45','left90','left135'],
  flow:['right67','right112','right157','reachRight','sweep','reachLeft','left67','left112','left157'],
  stride:['stepR0','stepR1','stepR2','stepR3','stepL0','stepL1','stepL2','stepL3'],
  passing:['passR0','passR1','passR2','passR3','passL0','passL1','passL2','passL3']
}
// The three studies reach profile at different times. Order the overlapping
// drawings by the disappearing far eye, sleeve and trailing hair. Numbers
// are one-based cells on the incoming, profile and outgoing sheets.
const right={
  gpt:     'i1 i2 i3 i4 i5 i6 p1 p2 i7 i8 p3 p4 i9 i10 p5 p6 o2 p7 o4 p8',
  claude:  'i1 i2 i3 i4 i5 i6 p1 p2 i7 i8 p3 p4 p5 p6 i10 i11 i12 i13 p7 p8',
  deepseek:'i1 i2 i3 i4 i5 i6 p1 p2 i7 i8 p3 p4 i10 i11 p5 p6 p7 p8 o3 o4'
}
const studies={'turn-in':'i',profiles:'p','turn-away':'o'}
for(const [name,prefix] of Object.entries(studies))
  views[name]=Array.from({length:16},(_,i)=>prefix+(i+1))
views['turn-back']=painted.slice(32,47).concat(null)
views['turn-home']=Array(7).fill(null).concat(painted.slice(55))
function keys(id,group){
  const names=views[group]
  if(!studies[group])return names
  const order=right[id].split(' ')
  return names.map((label,i)=>{
    if(group==='profiles'&&i>=8)return painted[47+i-8]
    if(group==='turn-away'&&i>=4)return painted[16+i]
    const n=order.indexOf(label)
    return n<0?null:painted[n+1]
  })
}
const marks={
  gpt:{height:290,centre:160},
  claude:{height:278,centre:152},
  deepseek:{height:291,centre:164}
}
// The transparent margins vary, particularly next to a trailing tail.
// Keep the largest connected figures in reading order instead of assuming
// that a column boundary runs through an empty gutter.
function figures(data,w,h,count,columns){
  const ids=new Int32Array(w*h),queue=new Int32Array(w*h)
  const parts=[]
  let label=0
  for(let seed=0;seed<w*h;seed++){
    if(ids[seed]||data[4*seed+3]<72)continue
    let left=w,right=0,top=h,bottom=0,length=1
    ids[seed]=++label;queue[0]=seed
    for(let j=0;j<length;j++){
      const ix=queue[j],x=ix%w,y=Math.floor(ix/w)
      left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
      for(let v=Math.max(0,y-1);v<=Math.min(y+1,h-1);v++)for(let u=Math.max(0,x-1);u<=Math.min(x+1,w-1);u++){
        const k=v*w+u
        if(ids[k]||data[4*k+3]<72)continue
        ids[k]=label;queue[length++]=k
      }
    }
    if(length>w*h/(count*10))parts.push({left,right,top,bottom,label})
  }
  if(parts.length!==count)throw Error('Expected '+count+' separate drawings, found '+parts.length)
  parts.sort((a,b)=>a.top+a.bottom-b.top-b.bottom)
  const cells=[]
  for(let j=0;j<count;j+=columns)cells.push(...parts.slice(j,j+columns).sort((a,b)=>a.left-b.left))
  return cells.map(({left,right,top,bottom,label})=>{
    const width=right-left+5,height=bottom-top+5
    const rgba=Buffer.alloc(width*height*4)
    let crown=0,mass=0
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const u=left+x-2,v=top+y-2,i=v*w+u
      if(u<0||v<0||u>=w||v>=h||data[i*4+3]<8)continue
      if(ids[i]!==label){
        if(ids[i])continue
        let near=false
        for(let b=-2;b<=2&&!near;b++)for(let a=-2;a<=2;a++)if(ids[i+b*w+a]===label)near=true
        if(!near)continue
      }
      rgba.writeUInt32LE(data.readUInt32LE(i*4),4*(y*width+x))
      if(y>height*.15&&y<height*.43&&ids[i]===label){crown+=x;mass++}
    }
    return {rgba,width,height,head:crown/mass}
  })
}
async function load(id,group){
  const names=keys(id,group),columns=names.length===9?3:4
  const {data,info}=await sharp('art/sheets/'+id+'-'+group+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {height:target,centre}=marks[id]
  const cells=figures(data,info.width,info.height,names.length,columns)
  const result={}
  for(const [j,{rgba,width,height,head}] of cells.entries()){
    const key=names[j],raw={width,height,channels:4}
    if(!key)continue
    const {data,info}=await sharp(rgba,{raw}).resize(308,target+3,{fit:'inside'}).png().toBuffer({resolveWithObject:true})
    const left=Math.max(4,Math.min(size-info.width-4,Math.round(centre-head*info.width/width)))
    const top=307-info.height
    result[key]=await sharp(data).extend({left,top,right:size-info.width-left,bottom:13,background:'#0000'}).raw().toBuffer()
  }
  return result
}
module.exports={load,views,figures,marks}
