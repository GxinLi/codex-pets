'use strict'
// A portable review page. Step through the same transparent videos the
// desktop app plays, including the actual frame shown on each side of a cut.
const fs=require('node:fs')
const {folder,fps}=require('./clips.cjs')
const {grades,playSeconds,filmFor}=require('../plugins/codex-pet/public/rig/motion.js')
const {ids,catalog}=require('../plugins/codex-pet/public/room.js')
const cels=require('../plugins/codex-pet/public/rig/cels.js')
const scenes=[
  ['风筝 · 山茶 · 抛接','kite','camellia','juggle'],
  ['星灯 · 怀表 · 归档','lantern','pendulum','filing'],
  ['彩虹 · 纸鹤 · 踱步','rainbow','paper-crane','pace'],
  ['相机 · 手镜 · 白饭','camera','mirror','rice'],
  ['清单 · 梳子 · 算盘','checklist','comb','abacus'],
  ['画架写生','paint'],['翻书','read'],['打开电脑','work'],
  ['旋转舞步','dance'],
  ['尤克里里 · 棋盘 · 魔方','ukulele','chess','cube'],
  ['清单 · 茶杯 · 算盘','checklist','mug','abacus'],
  ['花球 · 怀表 · 手柄','cheer-up','tea-timer','gamepad'],
  ['喝奶茶','tea'],['吃拉面','ramen'],['小提琴 · 指挥棒 · 泡泡','special'],
  ['侧身探头','peek'],['背身看萤火虫','fireflies'],
  ['向左走','walk-left'],['向右走','walk'],['转身追蝴蝶','butterfly'],
  ['各自转身','wing-check','braid','scan'],
  ['行礼','bow'],['招手','wave'],['托腮思考','think'],['伸懒腰','stretch'],
  ['鼓掌','bravo','quiet-clap','slow-clap'],['先蹲再起','high-five','curtsy','eureka'],
  ['花球 · 节拍器 · 鲸鱼','cheer-up','tempo','sleepy'],
  ['望远镜 · 折扇 · 勺子','look-sky','dismiss','lost-spoon'],
  ['积木 · 钥匙盒 · 键盘','step-by-step','deduce','tap-code'],
  ['清单 · 校稿 · 算盘','checklist','proofread','abacus'],
  ['给猫咪顺毛','kitten']
].map(([title,...keys])=>({
  title,
  tracks:ids.map((id,i)=>{
    const key=keys[i]||keys[0]
    const prop=!filmFor(id,key)&&cels.handoffs[id][key]
    const frames=Math.round(fps*playSeconds(id,key))
    return {
      label:keys.length===1?title:catalog[key].label,
      frames,grade:grades[id],wide:!!filmFor(id,key),
      ...(prop||key==='paint'?{release:Math.floor((prop?.end??.68)*frames)}:{}),
      src:'data:video/webm;base64,'+fs.readFileSync(folder+'/'+id+'/'+key+'.webm').toString('base64')
    }
  })
}))
fs.mkdirSync('preview',{recursive:true})
fs.writeFileSync('preview/turns.html',`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Codex Pets · 全身动作回放</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#faf8f4;color:#283e41;font:15px/1.55 system-ui,sans-serif}
main{width:min(960px,96%);margin:clamp(10px,5vh,64px) auto;padding:0 10px}
header,footer,nav,.tracks,.timeline,.speed{display:flex;align-items:center;gap:9px}
header,footer{justify-content:space-between}nav,footer{flex-wrap:wrap}
h1{font-size:23px;margin:0;letter-spacing:.04em}header small{color:#536e70}
nav{margin:20px 0}button{background:#fff;color:inherit;border:1px solid #d8dfdb;border-radius:10px;font:inherit;padding:6px 13px;cursor:pointer}
button:hover{border-color:#206953}button[aria-pressed=true],#play{color:white;background:#206953;border-color:#206953}
article{width:0;flex:1;overflow:hidden;border-radius:18px;text-align:center;background:#eceaf2;color:#5f5774;padding:16px 0}
article:nth-child(2){background:#f6e7da;color:#805333}article:last-child{background:#e2ecf1;color:#3f5b72}
video{display:block;width:min(100%,256px);margin:auto;aspect-ratio:1;cursor:pointer}b,span{display:block}
.timeline{margin:19px 0;font-variant-numeric:tabular-nums}input{accent-color:#206953;min-width:0;flex:1;cursor:pointer}
output{min-width:106px;text-align:right}p{color:#536e70;font-size:13px}
@media(max-width:600px){body{font-size:13px}h1{font-size:18px}nav,.tracks,footer,.speed{gap:5px}button{padding:5px 8px}header small{display:none}article{padding:10px 0}article span{font-size:11px}main{padding:0 3px}}
</style>
<main>
<header><h1>Codex Pets · 全身动作回放</h1><small>桌面原片　·　30 帧 / 秒</small></header>
<nav aria-label="选择动作"></nav>
<div class="tracks">${['白龙','橘子','大肥鱼'].map(name=>'<article><b>'+name+'</b><span></span><video muted playsinline></video></article>').join('')}</div>
<div class="timeline"><input aria-label="当前帧" type="range" min="0" value="0" step="1"><output></output></div>
<footer><div class="speed"><button id="prev">上一帧</button><button id="play">暂停</button><button id="next">下一帧</button></div>
<div class="speed" id="fetch"><button id="pickup">道具出现</button><button id="return">用完收手</button></div>
<div class="speed" aria-label="播放速度"><button data-rate=".25">0.25×</button><button data-rate=".5">0.5×</button><button data-rate="1" aria-pressed="true">1×</button></div></footer>
<p id="hint">点画面或按空格暂停，按左右方向键逐帧看。拖动进度条可定位到任意一帧。</p>
</main>
<script>
'use strict'
const scenes=${JSON.stringify(scenes)},fps=${fps}
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const clips=all('video'),slider=$('input')
let scene,clock,paused=false,rate=1,frame=0,version=0
function display(i){
  frame=Math.min(Number(slider.max),i)
  slider.value=frame
  $('output').textContent=(frame+1)+' / '+(Number(slider.max)+1)+' 帧'
}
function playback(stop){
  paused=stop
  $('#play').textContent=stop?'播放':'暂停'
  for(const v of clips){
    v.playbackRate=rate
    if(stop)v.pause()
    else if(!v.ended)v.play().catch(error=>{
      if(error.name==='NotAllowedError')playback(true)
    })
  }
}
function seek(i){
  display(Math.max(0,i))
  clips.forEach((v,j)=>{
    // Aim within the exposure to avoid rounding down on a millisecond boundary.
    v.currentTime=(Math.min(frame,scene.tracks[j].frames-1)+.25)/fps
  })
}
function step(i){playback(true);seek(i)}
function toggle(){playback(!paused)}
async function select(i){
  const token=++version
  scene=scenes[i]
  const lengths=scene.tracks.map(t=>t.frames),count=Math.max(...lengths)
  $('#fetch').style.display=scene.tracks.every(t=>t.release!==undefined)?'flex':'none'
  clock=clips[lengths.indexOf(count)]
  slider.max=count-1
  display(0)
  all('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  await Promise.all(clips.map((v,j)=>new Promise(resolve=>{
    v.pause()
    v.onloadeddata=resolve
    v.onerror=()=>{$('#hint').textContent='请用支持透明 WebM 的浏览器打开此文件。'}
    v.previousElementSibling.textContent=scene.tracks[j].label
    v.style.filter=scene.tracks[j].grade
    v.style.transform=scene.tracks[j].wide?'scaleX(-1)':''
    v.src=scene.tracks[j].src
  })))
  if(token===version){seek(frame);playback(paused)}
}
function tick(){
  if(!paused){
    if(clock.ended){seek(0);playback(false)}
    else if(!clock.paused&&!clock.seeking)display(Math.floor(clock.currentTime*fps))
  }
  requestAnimationFrame(tick)
}
scenes.forEach(({title},i)=>{
  const b=document.createElement('button')
  b.textContent=title;b.onclick=()=>select(i);$('nav').append(b)
})
all('[data-rate]').forEach(b=>b.onclick=()=>{
  rate=Number(b.dataset.rate)
  for(const v of clips)v.playbackRate=rate
  all('[data-rate]').forEach(a=>a.setAttribute('aria-pressed',a===b))
})
for(const v of clips)v.onclick=toggle
$('#play').onclick=toggle
$('#prev').onclick=()=>step(frame-1)
$('#next').onclick=()=>step(frame+1)
$('#pickup').onclick=()=>{seek(0);playback(false)}
$('#return').onclick=()=>{
  seek(Math.max(0,Math.min(...scene.tracks.map(t=>t.release))-5))
  playback(false)
}
slider.oninput=()=>step(Number(slider.value))
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&e.target.tagName!=='BUTTON')toggle()
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(frame+(e.key==='ArrowRight'?1:-1))
  else return
  e.preventDefault()
})
select(0);tick()
</script></html>`)
