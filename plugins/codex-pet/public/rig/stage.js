'use strict'
// The desktop windows, local control panel and standalone HTML share one player.
const PetStage=(()=>{
  const textures=new Map(), actors=new WeakMap()
  const seconds=()=>performance.now()/1000
  const napSeconds=16*PetTurns.napStep/1000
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
  async function sheet(file,options={}){
    const src=window.framesByPath?.[file]||file
    // A decoded <img> may be evicted as soon as the next large WebP
    // is shown. Keep the pixels ready when alternating between a turn
    // and a grip, so drawing the first frame never blocks on re-decoding.
    if(typeof createImageBitmap==='function'){
      try{
        const blob=src.startsWith('data:')&&Uint8Array.fromBase64?
          new Blob([Uint8Array.fromBase64(src.slice(src.indexOf(',')+1))],{type:'image/webp'}):
          await (await fetch(src)).blob()
        return await createImageBitmap(blob,options)
      }catch{/* Some browsers decode WebP only through the image element. */}
    }
    const image=new Image()
    image.src=src
    await image.decode()
    return image
  }
  function renderer(id){
    if(!textures.has(id)){
      // Keep the larger film sheet at the largest displayed pet size in
      // the fallback. The exporter still uses the original 320px drawings.
      const options={}
      if(typeof PetAtlas!=='undefined'){
        const {columns,count}=PetCels.layout(id,PetAtlas[id])
        options.resizeWidth=192*columns
        options.resizeHeight=192*Math.ceil(count/columns)
        options.resizeQuality='high'
      }
      const drawings=[sheet('rig/'+id+'.webp'),sheet('rig/'+id+'-film.webp',options)]
      textures.set(id,Promise.all(drawings).then(([image,film])=>PetRender.make(id,image,film)))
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
    let front,seq=0,desired='',timeout,closed=false,checked=false,fade,queued,strip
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
      strip?.close?.()
      strip=null
      if(canvas.width!==320)canvas.width=canvas.height=320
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
      v.clipKey=key
      if(!strip&&(PetTurns.paths[key]||key==='walk'||key==='walk-left'||key==='sleep-loop')){
        const image=strip=new Image()
        image.src='rig/'+obj.id+'-turns.webp'
        // Decode during the clip. Keep the pixels available even if the
        // browser evicts the original image before the first change of cue.
        image.decode?.().then(async()=>{
          if(strip!==image||typeof createImageBitmap!=='function')return
          const bitmap=await createImageBitmap(image)
          if(strip===image)strip=bitmap
          else bitmap.close()
        }).catch(()=>{/* The original image is still a valid fallback. */})
      }
      const current=()=>ticket===seq&&!closed
      const failed=()=>{if(current()){close();fail()}}
      function swap(released=false){
        if(!current()||v===front)return
        v.onplaying=null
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
        // The next clip is already decoded. Hold its first frame while
        // the visible clip puts its object away, even on a session cue.
        // A stalled seek must never keep the new action blocked.
        const exit=!released&&old&&PetCels.release(obj.id,old.clipKey,old.currentTime)
        if(exit){
          const start=performance.now()
          v.pause()
          old.onended=null
          old.playbackRate=(exit.to-exit.from)/exit.duration
          // A seek can temporarily discard the decoder's video surface.
          // Show the actual last frame until the release is ready.
          let frozen=false
          if(exit.from-old.currentTime>1/30){
            if(old.readyState>=2&&old.videoWidth){
              canvas.width=canvas.height=old.videoWidth
              canvas.getContext('2d').drawImage(old,0,0)
              canvas.style.opacity='1'
              old.style.opacity='0'
              frozen=true
            }
            old.currentTime=exit.from
          }
          if(old.paused)old.play().catch(()=>{})
          function lower(ms){
            if(!current())return
            if(frozen&&!old.seeking&&old.readyState>=2){
              canvas.style.opacity='0'
              old.style.opacity='1'
              frozen=false
            }
            if(old.ended||old.currentTime>=exit.to-.02||ms-start>=1000*exit.duration+120){
              fade=null
              return swap(true)
            }
            fade=requestAnimationFrame(lower)
          }
          fade=requestAnimationFrame(lower)
          return
        }
        front=v
        canvas.style.opacity='0'
        canvas.dataset.playback='webm'
        if(!old){v.style.opacity='1';return}
        const start=performance.now()
        function finish(){
          fade=null
          unload(old)
          v.style.opacity='1'
          v.style.mixBlendMode=''
          if(queued){const last=queued;queued=null;request(last)}
        }
        const index=released?0:PetTurns.departure(obj.id,old.clipKey,old.currentTime)
        const waking=old.clipKey==='sleep-loop',settling=key==='sleep-loop'
        if(index||waking||settling){
          // A turned back and a curled-up sleeping pose are both far from
          // the neutral first frame. Follow a single solid figure through
          // the handover, including the case of a turn followed by sleep.
          const width=strip?.naturalWidth??strip?.width
          if(!width){
            if(v.paused)v.play().catch(failed)
            return finish()
          }
          const side=width/8
          const {turnStep,napStep}=PetTurns
          const turning=4*Math.abs(index)*turnStep,nap=waking||settling?16*napStep:0
          canvas.width=canvas.height=side
          const c=canvas.getContext('2d',{willReadFrequently:true})
          old.pause();v.pause()
          let prior,elapsed=0,last=start
          function step(ms){
            if(!current())return
            // On a cold decoder, do not skip an entire profile to catch up
            // with a stalled first paint. Keep the sleep timing independent.
            const delta=Math.max(0,ms-last)
            elapsed+=Math.min(2*turnStep,delta)
            last=Math.max(last,ms)
            if(elapsed+.001>=turning+nap){
              canvas.style.opacity='0'
              v.play().catch(failed)
              return finish()
            }
            const count=Math.ceil((turning-elapsed)/turnStep-1e-6)
            const sleepFrame=Math.floor((elapsed-turning)/napStep+1e-6)
            const tile=count>0?(64+Math.sign(index)*count)%64:64+(waking?15-sleepFrame:sleepFrame)
            if(tile!==prior){
              c.clearRect(0,0,side,side)
              c.drawImage(strip,(tile%8)*side,(tile>>3)*side,side,side,0,0,side,side)
              old.style.opacity='0'
              canvas.style.opacity='1'
              prior=tile
            }
            fade=requestAnimationFrame(step)
          }
          return step(start)
        }
        if(released){
          v.play().catch(failed)
          return finish()
        }
        // Crossfade only the shared resting pose.
        if(old.clipKey!=='idle'&&old.currentTime>.18&&old.currentTime<old.duration-.18)return finish()
        old.style.mixBlendMode=v.style.mixBlendMode='plus-lighter'
        function advance(ms){
          if(!current())return
          const k=PetMotion.ease((ms-start)/200)
          old.style.opacity=String(1-k)
          v.style.opacity=String(k)
          if(k<1){fade=requestAnimationFrame(advance);return}
          finish()
        }
        fade=requestAnimationFrame(advance)
      }
      v.onerror=failed
      // A random gesture plays through once. Match the next idle breath to
      // this pet's pause so it reaches the shared neutral pose at the cut.
      v.loop=key==='idle'||key==='sleep-loop'
      v.defaultPlaybackRate=key==='idle'&&obj.restMs?Math.min(1,PetMotion.lengths.idle*1000/obj.restMs):1
      v.playbackRate=v.defaultPlaybackRate
      v.onended=()=>{
        if(!current()||v.loop)return
        // The bubble lives longer than its one-shot gesture.
        request('idle')
      }
      v.onplaying=()=>{
        if(!current()||front===v||v.pendingFrame!=null)return
        if(v.requestVideoFrameCallback)v.pendingFrame=v.requestVideoFrameCallback(()=>{if(current()){v.pendingFrame=null;swap()}})
        else requestAnimationFrame(()=>swap())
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
    const once=!asleep&&(name==='done'||name==='ask'||['ask','done','talk','connected'].includes(phase))
    let settleAt=once?now+PetMotion.lengths[name]:Infinity
    if(old?.id===id&&old.thumbnail===thumbnail){
      old.restMs=restMs
      if(name!==old.action||asleep!==old.asleep||phase!==old.phase) {
        if(old.player&&(name!==old.action||old.asleep!==asleep)){
          const current=old.player.frame(now)
          if(!old.outro){
            const exit=PetCels.release(id,current.name,current.pose.phase*PetMotion.lengths[current.name])
            const angle=PetTurns.frame(id,current.name,current.pose,current.amount)?.angle
            if(exit)old.outro={...exit,name:current.name,start:now}
            else if(angle){
              const duration=Math.abs(angle)/PetTurns.angleStep*PetTurns.turnStep/1000
              old.outro={angle,start:now,duration}
            }
          }
          const pickup=current.name==='idle'&&(PetCels.handoffs[id][name]||name==='paint')
          if(old.outro||old.asleep!==asleep||pickup||name==='walk'){
            const next=old.outro?old.outro.start+old.outro.duration:now
            old.napAt=old.asleep!==asleep?next:null
            const start=next+(old.napAt==null?0:napSeconds)
            old.player=PetMotion.player(id,name,start)
            old.player.face(old.sign,start)
            if(once)settleAt=start+PetMotion.lengths[name]
          }else old.player.set(name,now)
        }
        old.asleep=asleep
        old.phase=phase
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
      // Only one 320px tile is read from each large sheet. Prefer a
      // CPU-backed surface here to avoid uploading entire atlases when
      // the three offline characters cross a sheet boundary together.
      const c=canvas.getContext('2d',{willReadFrequently:true})
      renderer(id).then(draw=>{
        if(actors.get(canvas)!==obj)return
        // Start the current gesture only when both atlases can be drawn.
        // Decoding a cold offline preview can outlast the entire pickup.
        const ready=seconds()
        obj.player=PetMotion.player(id,obj.action,ready)
        obj.player.face(obj.sign,ready)
        if(Number.isFinite(obj.settleAt))obj.settleAt=ready+PetMotion.lengths[obj.action]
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
          if(obj.outro){
            const {start,duration,from,to,name,angle}=obj.outro
            const progress=Math.max(0,(ms/1000-start)/duration)
            if(progress<1){
              if(angle)draw.bearing(c,angle*(1-progress))
              else draw(c,PetMotion.sample(id,name,from+(to-from)*progress,ms/1000),name)
              return
            }
            obj.outro=null
          }
          if(obj.napAt!=null){
            const progress=Math.max(0,(ms/1000-obj.napAt)/napSeconds)
            if(progress<1){
              const n=.30*(obj.asleep?progress:1-progress)
              draw(c,PetMotion.sample(id,'sleep',n*PetMotion.lengths.sleep,5*n),'sleep',PetMotion.ease(n/.12))
              return
            }
            obj.napAt=null
          }
          const {pose,name:key,amount}=obj.player.frame(ms/1000)
          if(key==='sleep'&&obj.asleep)pose.dream=1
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
