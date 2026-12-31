'use strict'
// Adapted from PC2005-cloud/dsh-pet 0.4.1, runtime/electron-helper/
// sprite/playback.js and index.html. Copyright (c) 2026 PC2005-cloud.
// https://github.com/PC2005-cloud/dsh-pet — MIT, see dsh-pet-LICENSE.txt.
// The host supplies local Codex cues. Never accept an arbitrary video URL.
class PetPlayback {
  constructor(canvas,actor,onFailure){
    this.canvas=canvas
    this.actor=actor
    this.fail=onFailure
    this.front=0
    this.dragging=false
    this.gen=0
    this.layers=[0,1].map(()=>{
      const el=document.createElement('video')
      el.classList.add('pet-video')
      el.setAttribute('aria-hidden','true')
      el.disablePictureInPicture=true
      el.muted=true
      el.playsInline=true
      el.preload='auto'
      el.style.setProperty('--tone',PetMotion.grades[actor.id])
      canvas.after(el)
      return el
    })
    this.visibility=()=>{
      if(document.hidden)this.reset()
      else this.request()
    }
    document.addEventListener('visibilitychange',this.visibility)
  }
  get current(){return this.layers[this.front]}
  switchTo(next,nextOnce){
    if(this.closed||document.hidden||!next)return
    if(this.pending?.anim===next&&this.pending.once===nextOnce)return
    const old=this.current
    if(!this.pending&&old.clipKey===next&&old.loop===!nextOnce&&!old.ended&&!old.paused)return
    const gen=++this.gen
    this.pending={anim:next,once:nextOnce,gen}
    const el=this.layers[1-this.front]
    const valid=()=>this.pending?.gen===gen
    const failed=()=>{
      if(this.closed||gen!==this.gen)return
      this.close()
      this.fail()
    }
    clearTimeout(this.guard)
    this.guard=setTimeout(failed,10000)
    el.onended=null
    el.onerror=failed
    el.clipKey=next
    const wide=!!PetMotion.filmFor(this.actor.id,next)
    // The wide class sizes the native take at its original orientation.
    el.classList.toggle('wide',wide)
    el.loop=!nextOnce
    // Keep the first frame paused during the synchronous alpha check.
    // Later swaps can start decoding and playing immediately.
    el.autoplay=!!this.checked
    const onReady=()=>{
      if(!valid())return
      el.onloadeddata=null
      clearTimeout(this.guard)
      if(!this.checked){
        // A WebM decoder without alpha support would produce a black box.
        const probe=document.createElement('canvas')
        probe.width=probe.height=1
        try{
          const c=probe.getContext('2d',{willReadFrequently:true})
          c.drawImage(el,0,0,1,1,0,0,1,1)
          if(c.getImageData(0,0,1,1).data[3]>16)return failed()
        }catch{return failed()}
        this.checked=true
      }
      el.autoplay=true
      el.classList.add('is-front')
      old.classList.remove('is-front')
      old.onended=old.onerror=null
      old.pause()
      this.front=1-this.front
      this.pending=null
      this.canvas.style.opacity='0'
      this.canvas.dataset.playback='webm'
      this.canvas.dataset.clip=next
      el.onended=nextOnce?()=>{
        if(this.current===el&&!this.pending&&!this.closed)this.handleEnded(next)
      }:null
      el.play().catch(failed)
    }
    el.onloadeddata=onReady
    el.src='clips/'+this.actor.id+'/'+next+'.webm'
    el.load()
    if(el.readyState>=2)onReady()
  }
  playOnce(key){this.switchTo(key,true)}
  cueKey(){
    const a=this.actor
    return a.action==='walk'&&a.sign<0?'walk-left':a.action
  }
  continues(key){
    const {id,phase}=this.actor
    if(phase!==this.phase)return false
    const cast=PetRoom.cast[id]
    if(phase==='ask')return cast.waiting.includes(key)
    if(phase==='random')return Boolean(key)&&!['idle','drag','sleep-start','sleep-end','sleep-loop'].includes(key)
    return cast.focus[phase]?.includes(key)
  }
  setSleep(asleep){
    if(asleep){
      this.dragging=false
      if(!this.sleepPhase||this.sleepPhase==='end'){
        this.sleepPhase='start'
        this.playOnce('sleep-start')
      }
      return true
    }
    if(!this.sleepPhase)return false
    // A real task, manual selection or approval must never wait for a
    // full wake-up film. A normal wake uses the complete third take.
    if(this.sleepPhase==='start'||this.actor.phase&&!['talk','random'].includes(this.actor.phase)){
      this.sleepPhase=null
      return false
    }
    this.sleepPhase='end'
    this.playOnce('sleep-end')
    return true
  }
  request(){
    if(this.closed||document.hidden)return
    const a=this.actor
    if(this.setSleep(a.asleep))return
    if(this.dragging)return this.switchTo('drag',false)
    const key=this.cueKey(),old=this.current
    const turnWalk=a.action==='walk'&&old.clipKey!==key&&
      (old.clipKey==='walk'||old.clipKey==='walk-left')
    // The room chooses the next take. Its tick can run just before the
    // local video ends, so finish the current gesture first.
    if(!turnWalk&&!this.pending&&!old.ended&&!old.paused&&this.continues(old.clipKey))return
    this.phase=a.phase
    if(key==='idle'||performance.now()/1000>=a.settleAt)this.switchTo('idle',false)
    else this.playOnce(key)
  }
  handleEnded(key){
    if(this.sleepPhase==='start'){
      this.sleepPhase='loop'
      return this.switchTo('sleep-loop',false)
    }
    if(this.sleepPhase==='end'){
      this.sleepPhase=null
      return this.request()
    }
    if(this.continues(key)){
      const next=this.cueKey()
      if(next!==key)this.playOnce(next)
      return
    }
    this.switchTo('idle',false)
  }
  drag(active){
    if(this.dragging===active||this.actor.asleep)return
    this.dragging=active
    this.request()
  }
  reset(){
    ++this.gen
    clearTimeout(this.guard)
    this.pending=this.phase=this.sleepPhase=null
    this.dragging=false
    for(const v of this.layers){
      v.onended=v.onerror=v.onloadeddata=null
      v.autoplay=false
      v.pause()
      v.clipKey=''
      v.classList.remove('is-front')
      if(v.hasAttribute('src')){v.removeAttribute('src');v.load()}
    }
    delete this.canvas.dataset.clip
  }
  close(){
    if(this.closed)return
    this.closed=true
    this.reset()
    document.removeEventListener('visibilitychange',this.visibility)
    for(const v of this.layers)v.remove()
    this.canvas.style.opacity=''
  }
}
