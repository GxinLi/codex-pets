'use strict'
// The desktop windows, local control panel and standalone HTML share one player.
const PetStage=(()=>{
  const textures=new Map(), actors=new WeakMap()
  const seconds=()=>performance.now()/1000
  const tiles=new Map()
  function showTile(canvas,obj){
    const {id,action}=obj
    if(!tiles.has(id)){
      const image=new Image(),file='rig/'+id+'-thumbs.webp'
      image.src=window.framesByPath?.[file]||file
      tiles.set(id,image.decode().then(()=>image))
    }
    tiles.get(id).then(image=>{
      if(actors.get(canvas)!==obj||obj.action!==action)return
      const n=PetMotion.keysFor(id).indexOf(action),size=image.naturalWidth/6
      canvas.width=canvas.height=size
      canvas.getContext('2d').drawImage(image,n%6*size,Math.floor(n/6)*size,size,size,0,0,size,size)
    }).catch(()=>{tiles.delete(id);canvas.dataset.playback='unavailable'})
  }
  function renderer(id){
    if(!textures.has(id)){
      const image=new Image(), file='rig/'+id+'.webp'
      image.src=window.framesByPath?.[file]||file
      textures.set(id,image.decode().then(()=>PetRender.make(id,image)))
    }
    return textures.get(id)
  }
  // Keep the currently decoded frame visible while the other layer loads.
  // Playback belongs to the browser compositor, not a per-pet JS paint loop.
  function videos(canvas,obj,fail){
    const layers=[0,1].map(()=>{
      const v=document.createElement('video')
      v.muted=true;v.playsInline=true;v.disablePictureInPicture=true
      v.style.opacity='0'
      v.setAttribute('aria-hidden','true')
      canvas.after(v)
      return v
    })
    let front,seq=0,desired='',timeout,closed=false,checked=false,fade,queued
    function unload(v){
      v.onended=v.onerror=v.onplaying=null
      if(v.pendingFrame!=null)v.cancelVideoFrameCallback?.(v.pendingFrame)
      v.pendingFrame=null
      v.pause();v.style.opacity='0';v.style.mixBlendMode=''
      if(!v.hasAttribute('src'))return
      v.removeAttribute('src');v.load()
    }
    function reset(){
      seq++;clearTimeout(timeout)
      if(fade!=null)cancelAnimationFrame(fade)
      fade=queued=front=null;desired=''
      layers.forEach(unload)
    }
    function close(){
      if(closed)return
      closed=true;reset()
      document.removeEventListener('visibilitychange',visibility)
      for(const v of layers)v.remove()
      canvas.style.opacity=''
    }
    function request(next=obj.action){
      if(closed||document.hidden)return
      // During a handover both decoders own visible frames. Coalesce
      // further requests until we have a spare surface again.
      if(fade!=null){queued=next;return}
      const key=next==='walk'&&obj.sign<0?'walk-left':next==='sleep'&&obj.asleep?'sleep-loop':next
      if(key===desired)return
      desired=key
      clearTimeout(timeout)
      const ticket=++seq
      const v=front===layers[0]?layers[1]:layers[0]
      unload(v)
      const current=()=>ticket===seq&&!closed
      const failed=()=>{if(current()){close();fail()}}
      function swap(){
        if(!current()||v===front)return
        if(!checked){
          // Some WebM decoders support VP9 but discard the alpha plane.
          try{
            const probe=document.createElement('canvas')
            probe.width=probe.height=1
            const c=probe.getContext('2d')
            c.drawImage(v,0,0,1,1,0,0,1,1)
            if(c.getImageData(0,0,1,1).data[3]>16)return failed()
          }catch{return failed()}
          checked=true
        }
        clearTimeout(timeout)
        const old=front
        front=v
        canvas.style.opacity='0'
        canvas.dataset.playback='webm'
        if(!old){v.style.opacity='1';return}
        // Use complementary opacity in an isolated additive group. Keep
        // the old decoder alive until the last composited frame.
        const start=performance.now()
        old.style.mixBlendMode=v.style.mixBlendMode='plus-lighter'
        function advance(ms){
          if(!current())return
          const k=PetMotion.ease((ms-start)/200)
          old.style.opacity=String(1-k)
          v.style.opacity=String(k)
          if(k<1){fade=requestAnimationFrame(advance);return}
          fade=null
          unload(old)
          v.style.mixBlendMode=''
          if(queued){const last=queued;queued=null;request(last)}
        }
        fade=requestAnimationFrame(advance)
      }
      v.onerror=failed
      // A random gesture plays through once. Match the next idle breath to
      // this pet's pause so it reaches the shared neutral pose at the cut.
      v.loop=key==='idle'||key==='sleep-loop'
      v.playbackRate=key==='idle'&&obj.restMs?PetMotion.lengths.idle*1000/obj.restMs:1
      v.onended=()=>{
        if(!current()||v.loop)return
        // The bubble lives longer than its one-shot gesture.
        request('idle')
      }
      v.onplaying=()=>{
        if(!current()||front===v||v.pendingFrame!=null)return
        if(v.requestVideoFrameCallback)v.pendingFrame=v.requestVideoFrameCallback(()=>{if(current()){v.pendingFrame=null;swap()}})
        else requestAnimationFrame(swap)
      }
      v.src='clips/'+obj.id+'/'+key+'.webm'
      timeout=setTimeout(failed,3500)
      v.play().catch(failed)
    }
    function visibility(){
      if(document.hidden){
        // A decoder can retain surfaces even when paused. A hidden tab must
        // not hit the startup timeout and silently switch to software paint.
        reset()
      }else request(seconds()>=obj.settleAt?'idle':obj.action)
    }
    document.addEventListener('visibilitychange',visibility)
    return {request,close}
  }
  function pause(canvas) {
    const actor=actors.get(canvas)
    if(actor?.frame)cancelAnimationFrame(actor.frame)
    actor?.video?.close()
    actor?.detach?.()
    actors.delete(canvas)
  }
  function play(canvas,id,name,thumbnail=false,restMs=0,asleep=false,phase=''){
    const action=PetMotion.catalog[name]
    if(!action||action.owner&&action.owner!==id)return
    const old=actors.get(canvas)
    const now=seconds()
    // A task cue gets one gesture. Keep the text readable without looping
    // a celebration or a request for as long as the bubble is visible.
    const once=name==='done'||name==='ask'||['ask','done','talk'].includes(phase)
    const settleAt=once?now+PetMotion.lengths[name]:Infinity
    if(old?.id===id&&old.thumbnail===thumbnail){
      old.restMs=restMs
      if(name!==old.action||asleep!==old.asleep||phase!==old.phase) {
        old.asleep=asleep
        old.phase=phase
        old.player?.set(name,now)
        old.settleAt=settleAt
        old.action=name
        if(thumbnail)showTile(canvas,old)
        else old.video?.request()
        canvas.dataset.action=name
      }
      return
    }
    pause(canvas)
    const obj={id,restMs,asleep,sign:1,action:name,phase,thumbnail,settleAt,player:null}
    actors.set(canvas,obj)
    canvas.dataset.action=name
    if(thumbnail)return showTile(canvas,obj)
    canvas.width=canvas.height=320
    if(!window.framesByPath&&document.createElement&&canvas.after){
      obj.video=videos(canvas,obj,()=>{obj.video=null;fallback()})
      obj.video.request()
    }else fallback()
    function fallback(){
      canvas.dataset.playback='canvas'
      const c=canvas.getContext('2d')
      obj.player=PetMotion.player(id,obj.action,seconds())
      obj.player.face(obj.sign,seconds())
      renderer(id).then(draw=>{
        if(actors.get(canvas)!==obj)return
        let last=-Infinity
        function paint(ms){
          if(obj!==actors.get(canvas)||!canvas.isConnected||document.hidden)return
          obj.frame=requestAnimationFrame(paint)
          const step=obj.action==='idle'||obj.asleep?1000/24:1000/30
          if(ms-last<step-1)return
          last=ms-last>2*step?ms:last+step
          if(ms/1000>=obj.settleAt){
            obj.player.set('idle',obj.settleAt)
            obj.settleAt=Infinity
          }
          c.clearRect(0,0,320,320)
          const {pose,name:key,amount}=obj.player.frame(ms/1000)
          draw(c,pose,key,amount)
        }
        function visibility(){
          if(obj.frame)cancelAnimationFrame(obj.frame)
          if(!document.hidden)paint(performance.now())
        }
        obj.detach=()=>document.removeEventListener?.('visibilitychange',visibility)
        document.addEventListener?.('visibilitychange',visibility)
        visibility()
      })
    }
  }
  function face(canvas,sign){
    const obj=actors.get(canvas)
    if(!obj||sign===obj.sign)return
    obj.sign=sign;obj.player?.face(sign,seconds())
    if(obj.action==='walk')obj.video?.request()
  }
  return {play,face,pause}
})()
