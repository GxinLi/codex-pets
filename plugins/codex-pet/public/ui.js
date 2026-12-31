'use strict'
const {Room,cast,ids,actions,catalog,keysFor,groupsFor,describe,sizes,sizeFor,progress} = PetRoom
const $ = id => document.getElementById(id)
const offline = !!window.framesByPath || location.protocol === 'file:'
const petNodes = {}
const positions = {}
const flights = new Map()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let scheduleWalk=()=>{}
let selected = 'all', state, room, helpTimer, previousList = '', activeDemo = false
const button = (element, label, run) => {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = run
  element.appendChild(b)
  return b
}
function hint(message='') {
  clearTimeout(helpTimer)
  $('help').textContent=message || (offline?'离线预览 · 真实任务只在桌宠上显示。':
    state.desktop?'右键桌宠可以点播、睡觉或打开设置。关闭控制面板后，桌宠会留在桌面上。':
    '浏览器模式 · 保持此页打开。可在小队设置中查看 Codex 连接状态。')
  helpTimer=message ? setTimeout(()=>hint(),3200) : null
}
function store(key,value) {
  try { localStorage.setItem('pet.'+key,JSON.stringify(value)) } catch {}
}
function read(key) {
  try { return JSON.parse(localStorage.getItem('pet.'+key)) } catch { return null }
}
Object.assign(positions,read('positions') || {})
function update(snapshot) {
  state = snapshot
  render()
  scheduleWalk()
}
async function send(payload,event=false) {
  if (offline) return event ? room.event(payload) : room.command(payload)
  try {
    const r = await fetch(event?'/hook':'/control',{
      method:'POST',headers:{'Content-Type':'application/json','X-Pet-Client':'1'},body:JSON.stringify(payload)
    })
    if (!r.ok) throw Error(r.status)
    return true
  } catch { hint('桌宠未响应，请确认本地服务已启动。'); return false }
}
const act = (type,id=selected,value) => send({type,id,value})
function targets() { return selected === 'all' ? state.settings.enabled : [selected] }
function playable(members=targets()) {
  if (members.every(id=>state.pets[id].manualSleep)) { hint('正在休息，轻点桌宠就能叫醒。'); return false }
  if (members.every(id=>state.pets[id].phase === 'ask')) { hint('正在等待确认，任务提醒优先显示。'); return false }
  return true
}
function choose(id) {
  selected = id
  for (const b of $('targets').children) b.setAttribute('aria-pressed',b.dataset.id===selected)
  const show = targets()
  $('personality').textContent=selected==='all'
    ?show.map(who=>cast[who].name+' · '+cast[who].trait).join('　')
    :cast[id].name+' · '+cast[id].trait+'　'+cast[id].bio
  const keys=keysFor(id),groups=groupsFor(id),common=groupsFor('all')
  $('actionCount').textContent=id==='all'
    ?'全体通用 '+keys.length+' 个 · 每只最多 '+Math.max(...show.map(who=>keysFor(who).length))+' 个'
    :keys.length+' 个动作 · '+keys.filter(k=>catalog[k].owner).length+' 个专属'
  const tabs=$('categories'),grid=$('actions')
  const last=tabs.querySelector('[aria-pressed=true]')?.dataset.group
  tabs.replaceChildren()
  function display(group){
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',tab.dataset.group===group)
    grid.replaceChildren()
    const picks=group==='highlights'
    grid.classList.toggle('highlights',picks)
    const visible=picks?cast[show[0]].highlights.flatMap((_,i)=>show.map(who=>cast[who].highlights[i])):
      keys.filter(k=>catalog[k].group===group)
    for(const [i,key] of visible.entries()){
      const who=catalog[key].owner||show[i%show.length]
      const label=key==='special'&&id!=='all'?cast[who].special:actions[key]
      const b=button(grid,label,()=>{
        const target=picks?who:id
        if(playable(target==='all'?show:[target]))act('play',target,key)
      })
      if(picks)b.dataset.owner=who
      b.dataset.action=key
      const sprite=document.createElement('canvas')
      sprite.setAttribute('aria-hidden','true')
      b.prepend(sprite)
      PetStage.play(sprite,who,key,true)
    }
    highlight()
  }
  if(id==='all'){
    const featured=button(tabs,'新动作',()=>display('highlights'))
    featured.dataset.group='highlights'
  }
  for(const [group,label] of Object.entries(groups)){
    const tab=button(tabs,label,()=>display(group))
    tab.dataset.group=group
    if(!common[group])tab.classList.add('personal')
  }
  display(id==='all'?'highlights':last&&groups[last]&&!common[last]?last:Object.keys(groups)[0])
  syncSize()
}
function syncSize(){
  const who=targets()
  $('sizeLabel').textContent=selected==='all'?'全体大小':cast[selected].name+'大小'
  for(const b of $('sizes').children) b.setAttribute('aria-pressed',
    who.every(id=>Number(b.dataset.px)===sizeFor(state.settings,id)))
}
function highlight() {
  for (const b of $('actions').children)
    b.setAttribute('aria-pressed',(b.dataset.owner?[b.dataset.owner]:targets()).every(id=>state.pets[id].action===b.dataset.action))
}
function pop(id,x,y) {
  const menu = $('context')
  menu.replaceChildren()
  const asleep = state.pets[id].manualSleep
  function entry(label,run) {button(menu,label,()=>{menu.hidden=true;run()})}
  if (!asleep) {
    entry('听一句碎碎念',()=>act('chatter',id))
    entry(cast[id].special,()=>act('play',id,'special'))
    entry('点播其他动作',()=>choose(id))
  }
  entry(asleep?'叫醒':'休息，暂不跟随任务',()=>act(asleep?'wake':'sleep',id))
  if (state.settings.enabled.length>1) entry('暂时隐藏',()=>act('hide',id))
  menu.hidden=false
  menu.style.left=Math.max(4,Math.min(x,innerWidth-menu.offsetWidth-5))+'px'
  menu.style.top=Math.max(4,Math.min(y,innerHeight-menu.offsetHeight-5))+'px'
}
function createPet(id) {
  const c = cast[id]
  const el = button($('pets'),'', event => {
    if (event.detail===0) act(state.pets[id].asleep?'wake':'chatter',id)
  })
  el.className='actor'
  el.title=c.model+' · '+c.name+' · '+c.trait+'，右键显示菜单'
  el.setAttribute('aria-label',el.title)
  el.style.setProperty('--color',c.color)
  el.innerHTML = '<span class="bubble" aria-live="polite"></span><canvas aria-hidden="true"></canvas><span class="name"></span>'
  el.lastChild.textContent=c.model+' · '+c.name
  el.oncontextmenu=e=>{ e.preventDefault(); pop(id,e.clientX,e.clientY) }
  let drag
  el.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary) return
    const rect = el.getBoundingClientRect()
    flights.delete(id)
    drag={x:e.clientX,y:e.clientY,dx:rect.left+rect.width/2-e.clientX,dy:rect.top+rect.height/2-e.clientY}
    PetPhysics.track(drag,e.clientX,e.clientY,e.timeStamp)
    PetPhysics.spring(el,'press')
    el.setPointerCapture(e.pointerId)
  }
  el.onpointermove=e=>{
    if(!drag||!e.isPrimary) return
    PetPhysics.track(drag,e.clientX,e.clientY,e.timeStamp)
    if(!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) return
    if(!drag.moved)PetStage.drag(el.querySelector('canvas'),true)
    drag.moved=true
    el.classList.add('drag')
    const r=$('pets').getBoundingClientRect()
    positions[id]=[(e.clientX-r.left+drag.dx)/r.width,(e.clientY-r.top+drag.dy)/r.height]
    layout()
  }
  el.onpointerup=e=>{
    if(!drag||!e.isPrimary)return
    PetPhysics.spring(el,'release')
    if(!drag.moved) act(state.pets[id].asleep?'wake':'chatter',id)
    else {
      const flight=!reduced.matches&&PetPhysics.launch(drag,coordinate(el,'x'),coordinate(el,'y'),e.timeStamp)
      if(flight){flights.set(id,flight);scheduleWalk()}
      else store('positions',positions)
    }
    if(drag.moved)PetStage.drag(el.querySelector('canvas'),false)
    drag=null
    el.classList.remove('drag')
  }
  el.onpointercancel=()=>{PetStage.drag(el.querySelector('canvas'),false);drag=null;el.classList.remove('drag');PetPhysics.spring(el,'release')}
  petNodes[id]=el
}
const coordinate=(el,axis)=>parseFloat(el.style.getPropertyValue('--'+axis))
function limits(el,px,w,h){
  const edge=Math.max(px/2+2,Math.min(113,w*.164))
  const top=px/2+Math.max(52,el.firstChild.offsetHeight+13)
  return {left:edge,right:Math.max(edge,w-edge),top,bottom:Math.max(top,h-42-px/2)}
}
function layout() {
  if(!state) return
  const {enabled} = state.settings
  const w=$('pets').clientWidth,h=$('pets').clientHeight
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
  enabled.forEach((id,i)=>{
    const el=petNodes[id]
    const px=Math.floor(Math.min(sizeFor(state.settings,id),w/enabled.length*.95,h-100))
    const [x,y]=positions[id] || [0.5+(i-(enabled.length-1)/2)*Math.min(.32,320/w),.51]
    const {left,right,top,bottom}=limits(el,px,w,h)
    el.style.setProperty('--size',px+'px')
    el.style.setProperty('--x',clamp(w*x,left,right)+'px')
    el.style.setProperty('--y',clamp(h*y,top,bottom)+'px')
  })
}
let lastSessions=''
function sessionList(){
  const list=state.sessions||[],key=JSON.stringify(list)
  $('reconnect').hidden=!state.linkCodex||offline
  if(key===lastSessions)return
  lastSessions=key
  $('sessions').hidden=!list.length
  const target=$('sessionList')
  target.replaceChildren()
  const active=list.filter(s=>s.state==='active').length
  const waiting=list.filter(s=>s.state==='waiting').length
  $('sessionCount').textContent='查看 '+list.length+' 个会话 · '+active+' 个进行中'+(waiting?' · '+waiting+' 个待处理':'')
  for(const {source,title,state:phase} of list){
    const li=document.createElement('li')
    li.dataset.state=phase
    li.dataset.source=source
    const badge=document.createElement('b'),name=document.createElement('span'),status=document.createElement('small')
    badge.textContent=source==='remote'?(state.connections?.ssh?'SSH':'远程'):'本机'
    name.textContent=title||'Codex 会话'
    status.textContent=({waiting:'待处理',active:'进行中',idle:'空闲',unloaded:'未加载'})[phase]
    li.append(badge,name,status)
    target.appendChild(li)
  }
}
function render() {
  const {enabled,interval,roam,autoSleep}=state.settings
  const list=enabled.join()
  if(list!==previousList){
    $('targets').replaceChildren()
    for(const id of ['all',...enabled]){
      const label=id==='all'?'全体':cast[id].model
      const b=button($('targets'),label,()=>choose(id))
      b.dataset.id=id
    }
    choose(enabled.includes(selected)?selected:'all')
    previousList=list
  }
  ids.forEach((id,i)=>{
    const el=petNodes[id], p=state.pets[id]
    el.hidden=!enabled.includes(id)
    $('members').children[i].setAttribute('aria-pressed',!el.hidden)
    if(el.hidden) {flights.delete(id);PetStage.pause(el.querySelector('canvas'))}
    else {
      const sprite=el.querySelector('canvas')
      PetStage.play(sprite,id,p.action,false,p.restMs,p.asleep,p.phase)
      const status=p.manualSleep?'休息':p.asleep?'睡觉':progress[p.phase]||({ask:'等你确认',done:'已完成',connected:'已连接'})[p.phase]
      el.lastChild.textContent=cast[id].model+' · '+(status||cast[id].name)
      const line=p.phase==='ask'||p.phase==='done'?p.bubble.replace(' · ','\n'):p.bubble
      if(el.firstChild.textContent!==line)el.firstChild.textContent=line
      el.firstChild.title=p.bubble
      el.firstChild.dataset.phase=p.phase
    }
  })
  syncSize()
  $('interval').value=String(interval)
  $('roam').checked=roam
  const sleeping=autoSleep&&state.linked
  $('linkCodex').checked=!!state.linkCodex
  $('linkCodex').disabled=offline||state.linkLocked||state.linkCodex===undefined
  $('autoSleep').checked=autoSleep
  $('autoSleep').disabled=!state.linkCodex
  $('roam').disabled=$('interval').disabled=sleeping
  $('stageHint').textContent=sleeping&&!state.running?'有任务自动醒来 · 可直接点播':'轻点听碎碎念 · 慢拖定位 · 快甩弹跳'
  const {local,remote}=state.sources
  $('source').textContent=offline?'独立陪伴 · 离线预览':state.linkLocked?'独立陪伴 · 配置已关闭联动':state.connection||'正在连接'
  if(local||remote)$('source').textContent+='\n进行中 · 本机 '+local+' · 远程 '+remote
  sessionList()
  $('connection').lastChild.textContent=state.running?'进行中 '+state.running:offline?'离线预览':
    !state.linked?(state.connections?.index?'本机索引':'独立陪伴'):state.desktop?'桌宠在线':'服务在线'
  if(!helpTimer)hint()
  const entries=$('entries')
  entries.replaceChildren()
  if (!state.recent.length) entries.textContent='还没有提醒，可以先模拟一次任务。'
  for(const item of state.recent){
    const li=document.createElement('li')
    li.textContent=new Date(item.time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})+
      '  ·  '+(item.source==='local'?'本机 · ':item.source==='remote'?'远程 · ':'')+
      (item.id?cast[item.id].name+'  ':'')+describe(item)
    entries.appendChild(li)
  }
  $('history').classList.toggle('unread',!!state.recent.length && state.recent[0].time>(read('seen')||0))
  layout()
  highlight()
}
function returnHome(){
  flights.clear()
  for (const id of ids) delete positions[id]
  store('positions',{})
  layout()
  if (state.desktop) act('home')
}
async function demo(){
  if (activeDemo) return
  activeDemo=true
  $('demo').disabled=true
  const tid=Date.now().toString(16).padStart(16,'0')
  for (const [phase,delay] of [['think',3100],['edit',3400],['run',3900],['ask',3200],['work',2600],['done',0]]) {
    if (!await send({phase,tid,sid:'decade0000000000'},true)) break
    await new Promise(resolve=>setTimeout(resolve,delay))
  }
  activeDemo=false
  $('demo').disabled=false
}
function init(){
  for (const id of ids) {
    createPet(id)
    const toggle = button($('members'),cast[id].name,()=>{
      if (state.settings.enabled.includes(id)){
        if(state.settings.enabled.length===1) return hint('至少保留一只桌宠。')
        act('hide',id)
      } else act('show',id)
    })
    toggle.title='显示 / 隐藏 '+cast[id].model
  }
  $('solo').onclick=()=>{if(playable())act('solo')}
  sizes.forEach((px,i)=>{button($('sizes'),['小','中','大','特大'][i],()=>act('size',selected,px)).dataset.px=px})
  $('speak').onclick=()=>{if(playable()) act('chatter')}
  $('linkCodex').onchange=e=>act('linkCodex',null,e.target.checked)
  $('reconnect').onclick=()=>act('reconnect',null)
  $('autoSleep').onchange=e=>act('autoSleep',null,e.target.checked)
  $('roam').onchange=e=>act('roam',null,e.target.checked)
  $('interval').onchange=e=>act('interval',null,+e.target.value)
  $('restore').onclick=returnHome
  $('reset').onclick=()=>{returnHome();act('reset')}
  $('history').onclick=()=>{
    $('log').hidden=!$('log').hidden
    store('seen',Date.now())
    $('history').classList.remove('unread')
  }
  $('demo').onclick=demo
  $('clear').onclick=()=>act('clear')
  window.addEventListener('resize',layout)
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#context')) $('context').hidden=true
    if(!e.target.closest('#log,#history')) $('log').hidden=true
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape') $('log').hidden=$('context').hidden=true
  })
  if (offline) {
    room=new Room(read('settings')||{}, ()=>{
      store('settings',room.settings)
      update(room.snapshot())
    },Date.now,()=> '桌宠演示',false)
    update(room.snapshot())
    setInterval(()=>room.tick(),100)
  } else {
    update(new Room({},undefined,undefined,null,false).snapshot())
    const events=new EventSource('/events')
    events.onmessage=e=>{
      const {snapshot}=JSON.parse(e.data)
      $('connection').classList.add('live')
      update(snapshot)
    }
    events.onerror=()=>{
      $('connection').classList.remove('live')
      $('connection').lastChild.textContent='重连中'
      $('source').textContent='等待桌宠服务'
    }
  }
  const directions={}
  let last=performance.now(),pending=0
  scheduleWalk=()=>{
    if(reduced.matches)flights.clear()
    const moving=!document.hidden&&!reduced.matches&&(flights.size||state?.settings.enabled.some(id=>state.pets[id].action==='walk'))
    if(moving&&!pending){last=performance.now();pending=requestAnimationFrame(walk)}
    else if(!moving&&pending){cancelAnimationFrame(pending);pending=0}
  }
  function walk(now){
    pending=0
    const dt=Math.max(0,Math.min(.08,(now-last)/1000))
    last=now
    if(document.hidden||!state||reduced.matches) return
    let moved=false
    for(const id of state.settings.enabled){
      const el=petNodes[id]
      if(el.classList.contains('drag')) continue
      const w=$('pets').clientWidth,h=$('pets').clientHeight,size=el.offsetWidth
      if(!w||!h||!size)continue
      const flight=flights.get(id)
      if(flight){
        const others=state.settings.enabled.filter(who=>who!==id).map(who=>{
          const node=petNodes[who]
          return {x:coordinate(node,'x'),y:coordinate(node,'y'),radius:(node.offsetWidth+size)*.34}
        })
        const {impact,done}=PetPhysics.step(flight,dt,limits(el,size,w,h),others)
        positions[id]=[flight.x/w,flight.y/h]
        if(impact)PetPhysics.spring(el,'impact')
        if(done){flights.delete(id);store('positions',positions)}
        moved=true
        continue
      }
      if(state.pets[id].action!=='walk')continue
      const edge=Math.max(size/2+4,Math.min(117,w*.17))
      const x=parseFloat(el.style.getPropertyValue('--x'))
      if(!directions[id]||x<=edge) directions[id]=1
      if(x>=w-edge) directions[id]=-1
      PetStage.face(el.querySelector('canvas'),directions[id])
      positions[id]=[(x+directions[id]*dt*PetRoom.walkSpeed*size/320)/w,positions[id]?.[1]||.51]
      moved=true
    }
    if(moved)layout()
    scheduleWalk()
  }
  document.addEventListener('visibilitychange',scheduleWalk)
  reduced.addEventListener('change',scheduleWalk)
  scheduleWalk()
}
init()
