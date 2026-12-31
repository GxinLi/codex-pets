'use strict'
const { app, BrowserWindow, Menu, Tray, screen, shell, ipcMain, dialog } = require('electron')
const { create, save, read, publicDir, runtimeDir } = require('./server.cjs')
const { cast, ids, actions, catalog, keysFor, groupsFor, sizes, choices, sizeFor, walkSpeed } = require('../public/room.js')
const { ownerAlive } = require('./follow.cjs')
const {settings}=require('./config.cjs')
const physics=require('../public/physics.js')
const path = require('node:path')
const fs = require('node:fs')

const userDir = path.join(runtimeDir,'desktop')
fs.mkdirSync(userDir,{recursive:true})
app.setPath('userData',userDir)
app.setPath('sessionData',userDir)
app.setAppUserModelId('local.codex.pet')
app.setName('桌角小队')
const positionsFile = path.join(runtimeDir,'positions.json')
const windows = new Map()
const icon = path.join(publicDir,process.platform==='win32'?'icon.ico':'icon.png')
const trayIcon = path.join(publicDir,process.platform==='win32'?'tray.ico':'tray.png')
let owner=process.env.PET_ROOM_OWNER
let positions = read(positionsFile) || {}, service, url, timer, tray, menuSettings
let connection,ownerTimer,quitting=false
// The original 16:9 films include transparent margins for flying props.
// Keep the former 230px window's centre when loading existing positions.
const maxWidth = 2*Math.max(...sizes)
const height = size => size+110
const open = () => shell.openExternal(url)
const move = (v,start,range) => Math.round(Math.min(Math.max(v,start),start+Math.max(0,range)))
function rect(x,y,size) {
  const area=screen.getDisplayNearestPoint({x:Math.round(x+maxWidth/2),y:Math.round(y+size/2+110)}).workArea
  return {x:move(x,area.x,area.width-maxWidth), y:move(y,area.y,area.height-height(size)), width:maxWidth,height:height(size)}
}
function place(id,size) {
  const a=screen.getPrimaryDisplay().workArea
  const spacing=Math.min(230,(a.width-maxWidth)/2)
  const saved=positions[id]
  const x=saved?saved.x+((saved.width||230)-maxWidth)/2:a.x+a.width-maxWidth-12-(2-ids.indexOf(id))*spacing
  const y=(positions[id]?.bottom ?? a.y+a.height-18)-height(size)
  return rect(x,y,size)
}
function home(){
  boundsChanged=true
  positions={}
  save(positionsFile,positions)
  for (const [id,p] of windows) {
    p.flight=p.drag=null
    p.win.setBounds(place(id,p.size))
  }
}
function remember(id) {
  const {x,y,height}=windows.get(id).win.getBounds()
  positions[id]={x,width:maxWidth,bottom:y+height}
  save(positionsFile,positions)
}
function send(id) {
  const p=windows.get(id)
  if (!p?.ready || p.win.isDestroyed()) return
  const pose={id,...p.pose,size:p.size,flip:p.pose.action==='walk' && p.direction<0,dragging:!!p.drag?.moved}
  const key=JSON.stringify(pose)
  if(p.sent===key)return
  p.sent=key
  p.win.webContents.send('pose',pose)
}
function createWindow(id,size){
  const win = new BrowserWindow({
    ...place(id,size), frame:false, transparent:true, alwaysOnTop:true, hasShadow:false,
    resizable:false, skipTaskbar:true, show:false, fullscreenable:false, backgroundColor:'#00000000',
    title:'桌角小队 · '+cast[id].name, icon,
    // These unfocused windows are the animation surface. Hidden pets are
    // destroyed by sync(), so only visible pets need an active compositor.
    webPreferences:{ preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,
      sandbox:true,backgroundThrottling:false }
  })
  const p={id,win,ready:false,ignored:true,direction:-1,size,drag:null}
  windows.set(id,p)
  win.setIgnoreMouseEvents(true)
  win.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.on('page-title-updated',e=>e.preventDefault())
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.on('closed',()=>{if(windows.get(id)===p)windows.delete(id)})
  win.webContents.once('did-finish-load',()=>{
    if(windows.get(id)!==p||win.isDestroyed())return
    boundsChanged=true
    p.ready=true
    if (service.room.settings.enabled.includes(id)) {send(id);win.showInactive()}
  })
  // Keep the alpha probe and video on the same origin. A file: document
  // can taint the probe and silently send all desktop pets to the fallback.
  win.loadURL(url+'/pet.html')
  return p
}
function menu(id) {
  const s=service.room.settings
  const cmd=(type,value)=>()=>service.room.command({type,id,value})
  const list=[]
  if(id){
    const sleeping=service.room.actors[id].asleep
    list.push(
      {label:cast[id].model+' · '+cast[id].name+' · '+cast[id].trait,enabled:false},
      {label:'听一句碎碎念',enabled:!sleeping,click:cmd('chatter')},
      {label:'动作点播',enabled:!sleeping,submenu:Object.entries(groupsFor(id)).map(([group,label])=>({
        label,submenu:keysFor(id).filter(key=>catalog[key].group===group).map(key=>({
          label:key==='special'?cast[id].special:actions[key],click:cmd('play',key)
        }))
      }))},
      {label:sleeping?'叫醒':'休息，暂不跟随任务',click:cmd(sleeping?'wake':'sleep')},
      {label:'暂时隐藏',enabled:s.enabled.length>1,click:cmd('hide')},{type:'separator'}
    )
  }
  const {running,sources,connection:status,linkCodex,linkLocked,linked}=service.state()
  const free=!linked||!s.autoSleep
  const counts=sources.local||sources.remote?'本机 '+sources.local+' · 远程 '+sources.remote:'进行中 '+running
  list.push({label:(status||'正在启动')+' · '+counts,enabled:false})
  list.push({label:'自动联动 Codex（只读）',type:'checkbox',checked:linkCodex,enabled:!linkLocked,
    click:()=>service.setLink(!linkCodex)})
  if(owner)list.push({label:'关闭 Codex 后继续陪伴',click:stayOpen})
  if(linkCodex&&(connection.mode!=='hooks'||connection.host))
    list.push({label:'重新连接',click:service.reconnect})
  list.push({type:'separator'})
  list.push({label:'打开控制面板',click:open},
    {label:'同屏成员',submenu:ids.map(who=>({
      label:cast[who].model+' · '+cast[who].name,type:'checkbox',checked:s.enabled.includes(who),
      enabled:s.enabled.length>1||!s.enabled.includes(who),
      click:()=>service.room.command({type:s.enabled.includes(who)?'hide':'show',id:who})
    }))},
    {label:id?cast[id].name+'的大小':'全体大小',submenu:sizes.map((n,i)=>({label:['小','中','大','特大（接近 dsh-pet）'][i],type:'radio',
      checked:id?sizeFor(s,id)===n:s.enabled.every(who=>sizeFor(s,who)===n),click:cmd('size',n)}))},
    {label:'联动时无任务就睡觉',type:'checkbox',enabled:linkCodex,checked:s.autoSleep,click:cmd('autoSleep',!s.autoSleep)},
    {label:'自动碎碎念',enabled:free,submenu:choices.map((n,i)=>({label:['关闭','每 30 秒','每 90 秒','每 5 分钟'][i],type:'radio',checked:s.interval===n,click:cmd('interval',n)}))},
    {label:'空闲时散步',type:'checkbox',checked:s.roam,enabled:free,click:cmd('roam',!s.roam)},
    {label:'全部归位',click:home},{type:'separator'},{label:owner?'退出到下次启动 Codex':'退出桌角小队',click:()=>app.quit()})
  return Menu.buildFromTemplate(list)
}
function stayOpen(){
  clearInterval(ownerTimer)
  owner=undefined
  if(service)sync(service.state())
}
function sync(snapshot){
  if(quitting)return
  const {enabled}=snapshot.settings
  for(const id of ids){
    if(!enabled.includes(id)){
      const old=windows.get(id)
      if(old){
        // Disabling a pet also releases its renderer and media surfaces.
        windows.delete(id)
        if(!old.win.isDestroyed())old.win.destroy()
        boundsChanged=true
      }
      continue
    }
    const size=sizeFor(snapshot.settings,id)
    const p=windows.get(id)||createWindow(id,size)
    p.pose=snapshot.pets[id]
    if(p.size!==size){
      p.flight=p.drag=null
      boundsChanged=true
      const box=p.win.getBounds()
      p.win.setBounds(rect(box.x,box.y+p.size-size,size))
      p.size=size
    }
    if(p.ready) {
      send(id)
      if(!p.win.isVisible()) p.win.showInactive()
    }
  }
  const menuKey=JSON.stringify([snapshot.settings,snapshot.connection,snapshot.running,snapshot.sources,snapshot.linkCodex,owner])
  if(tray && menuSettings!==menuKey){
    menuSettings=menuKey
    tray.setContextMenu(menu())
  }
}
function dragTo(p,mouse){
  const d=p.drag
  physics.track(d,mouse.x,mouse.y,performance.now())
  if(!d.moved && Math.hypot(mouse.x-d.x,mouse.y-d.y)<4) return
  if(!d.moved){d.moved=true;send(p.id)}
  const box=rect(d.origin.x+mouse.x-d.x,d.origin.y+mouse.y-d.y,p.size)
  if(box.x!==d.lastX||box.y!==d.lastY){
    p.win.setPosition(box.x,box.y)
    d.lastX=box.x;d.lastY=box.y
  }
}
ipcMain.on('gesture',(event,type)=>{
  for(const [id,p] of windows) {
    if(event.sender!==p.win.webContents) continue
    const mouse=screen.getCursorScreenPoint()
    if(type==='down'){
      p.flight=null
      p.drag={...mouse,origin:p.win.getBounds()}
      clearTimeout(timer);animate()
    }
    boundsChanged=true
    if((type==='up'||type==='place') && p.drag) {
      dragTo(p,mouse)
      if(p.drag.moved) {
        const box=p.win.getBounds()
        p.flight=type==='up'&&physics.launch(p.drag,box.x,box.y,performance.now())
        if(!p.flight)remember(id)
      }
      else service.room.command({type:p.pose.asleep?'wake':'chatter',id})
      p.drag=null
      send(id)
    }
    if(type==='cancel'){p.drag=null;send(id)}
    if(type==='menu'){
      if(p.flight){p.flight=null;remember(id)}
      menu(id).popup({window:p.win})
    }
  }
})
let lastFrame=performance.now(),previousMouse,boundsChanged=true
function animate(){
  if(quitting)return
  const now=performance.now(), dt=Math.min(.08,(now-lastFrame)/1000)
  lastFrame=now
  const mouse=screen.getCursorScreenPoint()
  const moved=mouse.x!==previousMouse?.x||mouse.y!==previousMouse?.y
  previousMouse=mouse
  // Resting videos are composited independently. With a stationary pointer
  // there is no hit testing, display query or window movement to perform.
  if(!moved&&!boundsChanged&&![...windows.values()].some(p=>p.drag||p.flight||p.pose.action==='walk')){
    timer=setTimeout(animate,80)
    return
  }
  boundsChanged=false
  let active=false
  const boxes=new Map()
  for(const [id,p] of windows)if(p.ready&&p.win.isVisible())boxes.set(id,p.win.getBounds())
  for(const [id,p] of windows) {
    const box=boxes.get(id)
    if(!box)continue
    if(p.drag) {active=true;dragTo(p,mouse);continue}
    // Keep the transparent space around the artwork click-through.
    const ignore=Math.abs(mouse.x-box.x-maxWidth/2)>p.size*.43 ||
      mouse.y<box.y+110 || mouse.y>=box.y+box.height
    if(ignore!==p.ignored){p.win.setIgnoreMouseEvents(ignore);p.ignored=ignore}
    if(p.flight){
      active=true
      const area=screen.getDisplayMatching(box).workArea
      const obstacles=[]
      for(const [other,b] of boxes)if(other!==id){
        const size=windows.get(other).size
        obstacles.push({x:b.x,y:b.y+(size-p.size)/2,radius:(size+p.size)*.34})
      }
      const {impact,done}=physics.step(p.flight,dt,{
        left:area.x,right:area.x+area.width-box.width,
        top:area.y,bottom:area.y+area.height-box.height
      },obstacles)
      p.win.setPosition(Math.round(p.flight.x),Math.round(p.flight.y))
      if(impact)p.win.webContents.send('impact')
      if(done){p.flight=null;remember(id)}
      continue
    }
    if(ignore && p.pose.action==='walk'){
      active=true
      const distance=(p.fraction||0)+dt*walkSpeed*p.size/320
      p.fraction=distance%1
      if(distance<1) continue
      const next=box.x+p.direction*Math.floor(distance)
      const area=screen.getDisplayMatching(box).workArea
      let blocked=next<area.x||next+box.width>area.x+area.width
      for(const [other,b] of boxes){
        if(other===id||(b.x-box.x)*p.direction<=0) continue
        const gap=(p.size+windows.get(other).size)*.385
        if(Math.abs(next-b.x)<gap&&Math.abs(box.y+box.height-b.y-b.height)<gap)blocked=true
      }
      if(blocked){
        p.direction*=-1
        send(id)
      } else p.win.setPosition(next,box.y)
    }
  }
  timer=setTimeout(animate,active?16:moved?32:80)
}
async function start(){
  if(owner){
    if(!ownerAlive(runtimeDir,owner)){app.quit();return}
    ownerTimer=setInterval(()=>{if(!ownerAlive(runtimeDir,owner))app.quit()},500)
  }
  connection=settings(runtimeDir)
  service=create({desktop:true,onChange:sync,onHome:home,titles:connection.titles})
  url=await service.listen()
  console.log('桌角小队 · 控制面板 '+url)
  app.dock?.hide()
  try {
    tray=new Tray(trayIcon)
    tray.setToolTip('桌角小队')
    tray.on('click',open)
  } catch(err) {console.warn('托盘不可用，请右键桌宠打开控制面板。',err.message)}
  sync(service.state())
  animate()
  await service.observe(connection)
  for(const name of ['display-removed','display-metrics-changed']) screen.on(name,()=>{
    boundsChanged=true
    for(const [id,p] of windows){
      p.flight=p.drag=null
      p.win.setBounds(place(id,p.size))
    }
  })
}
app.on('before-quit',()=>{
  quitting=true
  clearTimeout(timer);clearInterval(ownerTimer)
  service?.close();tray?.destroy()
})
if(!app.requestSingleInstanceLock({followed:!!owner})) app.quit()
else {
  app.on('second-instance',(_event,_argv,_cwd,data)=>{
    if(data?.followed){
      // The watcher saw Desktop start while a manual room was already open.
      // Wake the pending monitor without taking ownership of this session.
      if(service&&!service.room.linked)service.reconnect()
      return
    }
    if(owner)stayOpen()
    if(url)open()
  })
  app.whenReady().then(start).catch(err=>{
    dialog.showErrorBox('桌角小队',err.code==='EADDRINUSE'?'本地端口正被使用。请先关闭已启动的浏览器版。':err.message)
    app.quit()
  })
}
