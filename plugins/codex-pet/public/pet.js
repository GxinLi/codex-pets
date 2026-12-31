'use strict'
const sprite=document.querySelector('canvas')
const bubble=document.querySelector('p')
const spring=kind=>PetPhysics.spring(sprite.parentElement,kind)
window.pet.impact(()=>spring('impact'))
window.pet.watch(({id,action,size,phase,bubble:line,flip,paused,restMs,asleep,dragging})=>{
  if(paused){PetStage.pause(sprite);return}
  PetStage.play(sprite,id,action,false,restMs,asleep,phase)
  sprite.style.width=sprite.style.height=size+'px'
  sprite.parentElement.style.setProperty('--size',size+'px')
  if(action==='walk')PetStage.face(sprite,flip?-1:1)
  PetStage.drag(sprite,!!dragging)
  bubble.style.fontSize=line.length>54?'11px':'14px'
  const message=phase==='ask'||phase==='done'?line.replace(' · ','\n'):line
  if(bubble.textContent!==message)bubble.textContent=message
  bubble.dataset.phase=phase
})
sprite.onpointerdown=e=>{
  if(e.button!==0) return
  sprite.setPointerCapture(e.pointerId)
  spring('press')
  window.pet.gesture('down')
}
sprite.onpointerup=e=>{
  if(e.button!==0)return
  spring('release')
  window.pet.gesture(matchMedia('(prefers-reduced-motion: reduce)').matches?'place':'up')
}
sprite.onpointercancel=()=>{spring('release');window.pet.gesture('cancel')}
sprite.oncontextmenu=e=>{e.preventDefault(); window.pet.gesture('menu')}
