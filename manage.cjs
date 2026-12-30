'use strict'
// Runs on the remote Codex host. Keeping it outside the installed plugin
// lets the user enable the plugin again from the same terminal when disabled.
const {spawn,spawnSync}=require('node:child_process')
const readline=require('node:readline/promises')
const {createInterface}=require('node:readline')
const {ids,cast,choices,sizes}=require('./plugins/codex-pet/public/room.js')
const {defaultPort}=require('./plugins/codex-pet/app/server.cjs')
const pluginId='codex-pets@codex-pets'
const cwd=process.cwd()

function rpc(method,params){
  return new Promise((resolve,reject)=>{
    const proc=spawn('codex',['app-server','--listen','stdio://'],{stdio:['pipe','pipe','ignore']})
    const timer=setTimeout(()=>finish(Error('Codex 未及时响应。')),18000)
    let closed=false
    function finish(err,value){
      if(closed)return
      closed=true
      clearTimeout(timer)
      proc.stdin.end()
      proc.kill()
      if(err)reject(err)
      else resolve(value)
    }
    function send(id,method,params){proc.stdin.write(JSON.stringify({id,method,params})+'\n')}
    proc.once('error',finish)
    proc.stdin.on('error',finish)
    proc.once('exit',()=>finish(Error('Codex 服务已退出。')))
    createInterface({input:proc.stdout}).on('line',line=>{
      let data
      try{data=JSON.parse(line)}catch{return}
      if(data.id!==0&&data.id!==1)return
      if(data.error)return finish(Error(data.error.message))
      if(data.id===1)return finish(null,data.result)
      send(undefined,'initialized',{})
      send(1,method,params)
    })
    send(0,'initialize',{clientInfo:{name:'codex_pets_settings',version:require('./package.json').version},capabilities:{experimentalApi:true}})
  })
}

async function plugin(){
  const {marketplaces}=await rpc('plugin/installed',{cwds:[cwd]})
  const item=marketplaces.flatMap(m=>m.plugins).find(p=>p.id===pluginId)
  if(!item?.installed)throw Error('这台机器尚未安装桌角小队，请在插件项目目录运行 npm run setup。')
  return item.enabled
}
async function toggle(enabled){
  if(await plugin()!==enabled){
    const result=await rpc('config/value/write',{
      keyPath:'plugins."codex-pets@codex-pets".enabled',value:enabled,mergeStrategy:'replace'
    })
    if(result.status!=='ok'||await plugin()!==enabled)
      throw Error('设置没有生效，请检查项目或组织的插件策略。')
  }
  console.log('Codex 插件已'+(enabled?'开启':'禁用')+'。请在新的远程对话中使用。')
}
async function report(){
  const enabled=await plugin()
  let hooks=''
  if(enabled){
    const {data}=await rpc('hooks/list',{cwds:[cwd]})
    const items=data.flatMap(x=>x.hooks).filter(h=>h.pluginId===pluginId)
    const pending=items.filter(h=>['untrusted','modified'].includes(h.trustStatus)).length
    const active=items.filter(h=>h.enabled&&['trusted','managed'].includes(h.trustStatus)).length
    hooks='  ·  已信任且启用的 Hooks '+active+'/'+items.length
    if(pending)hooks+='  ·  '+pending+' 项待审阅'
  }
  console.log('\n桌角小队  ·  远程 Codex 插件'+(enabled?'已开启':'已禁用')+hooks)
  const state=await request('/status').catch(()=>null)
  if(state?.mode==='hooks-only'){
    console.log('Windows 自动跟随版的任务通道已连接。独立拖动、动作、大小和碎碎念请用 Windows 端的宠物右键菜单设置。')
    return null
  }
  const s=state?.settings
  if(!s||!Array.isArray(s.enabled)){
    console.log('桌宠未连接。插件开关仍可使用，角色设置需先在 Windows 启动桌宠并连接 SSH。')
    return null
  }
  const who=s.enabled.map(id=>cast[id]?.name).join('、')
  console.log((state.desktop?'桌面端':'网页端')+'已连接  ·  '+who+'  ·  '+s.size+' px')
  if(state.connection)console.log(state.connection)
  console.log(state.linked&&s.autoSleep?'联动时无任务就睡觉 · 已暂停自动碎碎念和散步':'碎碎念 '+(s.interval?s.interval+' 秒':'关闭')+'  ·  散步 '+(s.roam?'开':'关'))
  return s
}
async function request(route,payload){
  const res=await fetch('http://127.0.0.1:'+defaultPort+route,{
    method:payload?'POST':'GET',signal:AbortSignal.timeout(2200),redirect:'error',
    headers:{'Content-Type':'application/json','X-Pet-Client':'1'},body:payload?JSON.stringify(payload):undefined
  })
  if(!res.ok)throw Error('桌宠未接受请求，请检查连接及设置。')
  if(!payload)return res.json()
}
function choice(key,s){
  if(['3','4','5'].includes(key)){
    const id=ids[Number(key)-3],shown=s.enabled.includes(id)
    if(shown&&s.enabled.length===1)throw Error('至少保留一只桌宠。')
    return {type:shown?'hide':'show',id}
  }
  if(key==='6')return {type:'size',value:sizes[(sizes.indexOf(s.size)+1)%sizes.length]}
  if(key==='7')return {type:'interval',value:choices[(choices.indexOf(s.interval)+1)%choices.length]}
  if(key==='8')return {type:'roam',value:!s.roam}
  if(key==='a')return {type:'play',id:'all',value:'special'}
  if(key==='b')return {type:'home'}
  if(key==='c')return {type:'chatter',id:'all'}
  if(key==='d')return {type:'autoSleep',value:!s.autoSleep}
  throw Error('请选择菜单里的编号。')
}
async function main(arg){
  if(arg==='on'||arg==='off')return toggle(arg==='on')
  if(arg==='status'||(!arg&&!process.stdin.isTTY)){await report();return}
  if(arg)throw Error('可选命令为 status、on 或 off。不加参数打开交互菜单。')
  for(;;){
    const settings=await report()
    console.log('  1 开启插件   2 禁用插件   h 打开 Codex 审阅 Hooks   r 刷新   0 退出')
    if(settings){
      console.log('  3 白龙显隐   4 橘子显隐   5 大肥鱼显隐   6 切换大小   7 切换碎碎念间隔')
      console.log('  8 自动散步   a 招牌动作     b 归位       c 说句话   d 无任务时睡觉')
    }
    const rl=readline.createInterface({input:process.stdin,output:process.stdout})
    const key=await rl.question('请选择 › ').then(x=>x.trim().toLowerCase()).finally(()=>rl.close())
    if(key==='0'||key==='q')return
    try{
      if(key==='1'||key==='2')await toggle(key==='1')
      else if(key==='h'){
        console.log('进入 Codex 后输入 /hooks，找到 codex-pets，核对并信任需要的命令。输入 /exit 返回菜单。')
        const result=spawnSync('codex',[],{stdio:'inherit'})
        if(result.error)throw result.error
      }else if(key&&key!=='r'){
        if(!settings)throw Error('请先连接 Windows 桌宠。')
        await request('/control',choice(key,settings))
      }
    }catch(e){console.error(e.message)}
  }
}
if(require.main===module)main(process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={choice,plugin,toggle,request}
