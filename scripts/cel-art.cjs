'use strict'
// Front-view keys. One cell always contains a complete costumed character,
// including whatever it is holding. Register a drawing once at the soles.
const sharp=require('sharp')
const {figures,marks}=require('./turn-art.cjs')
const groups={
  acting:'home raise hello waveOut lip cheek idea shrug dip open leap stretch folded bow deepBow prayer',
  expressions:'tired yawn sneeze nap palms clapped giggle cheeks cross hush stop fists step balanceR balanceL heart',
  personality:'p',holding:'h',using:'u',extras:'x',activities:'s',outdoors:'o',
  lift:'lift',carry:'carry',receive:'receive',focus:'f',settle:'z',intonation:'q'
}
// Preserve the contact frames losslessly alongside the angles and idle
// poses. Additional intermediate drawings are packed separately.
const contactSheets=['receive']
const names=group=>groups[group].includes(' ')?groups[group].split(' '):
  Array.from({length:16},(_,i)=>groups[group]+(i+1))
const original={
  keyDown:'work-2',dozing:'sleep-1',sip:'tea-2',drink:'tea-3',satisfied:'tea-4',
  noodles:'ramen-2',eat:'ramen-3',delicious:'ramen-4',ready:'special-1',
  play2:'special-2',play3:'special-3',play4:'special-4',kickOut:'dance-3'
}
const size=320
async function load(id,group){
  const file='art/sheets/'+id+'-'+group+'.png'
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  let cells
  try{cells=figures(data,info.width,info.height,16,4)}
  catch(error){throw Error(file+' '+error.message)}
  const {height:target,centre}=marks[id]
  const result={}
  const keys=names(group)
  for(const [i,{width,height,rgba,head}] of cells.entries()){
    const key=keys[i]
    const sitting=group==='activities'||group==='settle'||group==='carry'&&i>=9&&i<=13||
      group==='intonation'&&(i<4||i>=8&&i<12)
    // At the end of the last row the feet come forward, the skirt
    // settles and the character is seated at the book/laptop height.
    const factor=group==='receive'&&i>=12?[1,.98,.955,.94][i-12]:
      {dip:.90,leap:.94,bow:.96,deepBow:.86,sneeze:.952,nap:.97,
      r1:1,r2:.988,r3:.967,r4:.945,r5:1,r6:.982,r7:.95,r8:.967,
      r9:.988,r10:.963,r11:.94,r12:.94,r13:1,r14:.965,r15:.95,r16:.97,
      z1:1,z2:.982,z3:.958,z5:.967,z6:.967,z7:.967,z8:.967}[key]||
      (id==='claude'&&key==='p7'?.84:id==='gpt'&&group==='settle'&&i>=8?.969:
        sitting?.94:group==='lift'||group==='carry'?.98:1)
    // Keep the change of stature during a bow, kneel or jump. Normalize
    // small grid spacing variations without scaling the head separately.
    const h=Math.round((target+3)*factor)
    const raw={width,height,channels:4}
    const scaled=await sharp(rgba,{raw}).resize(306,h,{fit:'inside'}).raw().toBuffer({resolveWithObject:true})
    const {width:w,height:sh}=scaled.info
    // The brush extends well beyond the sleeve. Register these drawings
    // by the crown, so reaching forward cannot push the whole artist back.
    const artist=group==='outdoors'&&i<4||group==='settle'&&i<8
    const seat=group==='settle'?[0,.04,.16,.41,.65,.82,.92,1][i]:1
    const x=Math.round(artist?centre+(136-centre)*seat-w*head/width:
      centre-(.45*head/width+.55*.5)*w)
    const left=Math.max(6,Math.min(size-w-6,x))
    const frame=Buffer.alloc(size*size*4),ground=307
    for(let y=0;y<sh;y++)scaled.data.copy(frame,4*((ground-sh+y)*size+left),4*y*w,4*(y+1)*w)
    result[key]=frame
  }
  return result
}
module.exports={groups,names,original,load,contactSheets}
