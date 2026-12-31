'use strict'
// The desktop windows, local control panel and standalone HTML share one player.
const PetStage=(()=>{
  const textures=new Map(), actors=new WeakMap()
  const seconds=()=>performance.now()/1000
  const napSeconds=16*PetTurns.napStep/1000
  // Use one display grade per character for clips, turn strips and thumbnails.
  function grade(el,id){
    el.style?.setProperty?.('--tone',PetMotion.grades[id])
  }
  const tiles=new Map()
  function showTile(canvas,obj,placeholder=false){
    const {id,action}=obj
    if(!tiles.has(id)){
      const image=new Image(),file='rig/'+id+'-thumbs.webp'
      image.src=window.framesByPath?.[file]||file
      tiles.set(id,image.decode().then(()=>image))
    }
    tiles.get(id).then(image=>{
      if(actors.get(canvas)!==obj||obj.action!==action||placeholder&&obj.player)return
      const n=PetMotion.keysFor(id).indexOf(action),size=image.naturalWidth/6
      if(!placeholder)canvas.width=canvas.height=size
      canvas.getContext('2d').drawImage(image,n%6*size,Math.floor(n/6)*size,size,size,0,0,canvas.width,canvas.height)
    }).catch(()=>{tiles.delete(id);if(!placeholder)canvas.dataset.playback='unavailable'})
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
      if(id!=='deepseek'&&typeof PetArticulated!=='undefined'){
        const actor=sheet('rig/'+id+'.webp').then(image=>PetArticulated.make(id,image))
        textures.set(id,actor)
        return actor
      }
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
      if(id==='deepseek'&&typeof PetTurns.referenceFor==='function'){
        drawings.push(sheet('rig/deepseek-pivots.webp').catch(()=>null))
      }
      textures.set(id,Promise.all(drawings).then(([image,film,pivots])=>PetRender.make(id,image,film,null,pivots)))
    }
    return textures.get(id)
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
    let settleAt=once?now+PetMotion.playSeconds(id,name):Infinity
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
            old.player=PetMotion.player(id,name,start,true)
            old.player.face(old.sign,start)
            if(once)settleAt=start+PetMotion.playSeconds(id,name)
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
    grade(canvas,id)
    actors.set(canvas,obj)
    canvas.dataset.action=name
    if(thumbnail)return showTile(canvas,obj)
    canvas.width=canvas.height=320
    if(!window.framesByPath&&document.createElement&&canvas.after){
      obj.video=new PetPlayback(canvas,obj,()=>{obj.video=null;fallback()})
      obj.video.request()
    }else fallback()
    function fallback(){
      grade(canvas,id)
      canvas.dataset.playback='canvas'
      // Only one 320px tile is read from each large sheet. Prefer a
      // CPU-backed surface here to avoid uploading entire atlases when
      // the three offline characters cross a sheet boundary together.
      const c=canvas.getContext('2d',{willReadFrequently:true})
      // The whale's offline film sheet can take seconds to decode. Give
      // the user the actual action thumbnail until the first live frame.
      if(window.framesByPath?.['rig/'+id+'-thumbs.webp'])showTile(canvas,obj,true)
      renderer(id).then(draw=>{
        if(actors.get(canvas)!==obj)return
        // Start the current gesture only when the artwork can be drawn.
        // Decoding a cold offline preview can outlast the entire pickup.
        const ready=seconds()
        obj.player=PetMotion.player(id,obj.action,ready,true)
        obj.player.face(obj.sign,ready)
        if(Number.isFinite(obj.settleAt))obj.settleAt=ready+PetMotion.playSeconds(id,obj.action)
        let last=-Infinity
        function paint(ms){
          if(obj!==actors.get(canvas)||!canvas.isConnected||document.hidden)return
          obj.frame=requestAnimationFrame(paint)
          const step=1000/PetMotion.clipRate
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
          if(typeof PetGround!=='undefined'){
            const frame=c.getImageData(0,0,320,320)
            if(PetGround.pin(frame.data,320,key,pose))c.putImageData(frame,0,0)
          }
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
  function drag(canvas,active){actors.get(canvas)?.video?.drag(active)}
  return {play,face,drag,pause}
})()
