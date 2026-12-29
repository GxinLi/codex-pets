# 添加一个动作

在 [actions.js](../plugins/codex-pet/public/rig/actions.js) 的 `return Object.freeze(catalog)` 之前增加一个 `add` 调用。示例让角色左右倾身，并在右上方画一颗起伏的星星。

```js
add('stargaze','看星星',4.4,.25,'nature',(p,{r})=>{
  p.dx=4*sin(r)
  p.lean=.046*sin(r)
  p.turn=.12*sin(r)
  p.tilt+=.09*sin(r-.4)
},(c,{r,star})=>{
  star(c,102*sin(r),-105+9*cos(2*r),9,.4*sin(r),5)
})
```

参数依次为唯一英文文件名、中文标签、秒数、缩略图时间比例、分类、姿势函数和可选绘制函数。文件名以小写字母开头，可包含数字和连字符。时长乘 30 要得到整数。`walk-left`、`sleep-loop` 留给播放器。

| 分类 | 用途 |
| --- | --- |
| `quiet` | 日常 |
| `nature` | 小风景 |
| `lively` | 活泼 |
| `manual` | 表情和工作，只在手动点播或任务事件中播放 |

- 姿势函数收到角色参数 `p` 和 `{id,n,t,r,q,h,bell,ease}`。`n` 从 0 到 1，`t` 以秒计，`r` 从 0 到 2π，`q` 和 `h` 是其正弦、余弦。可以按 `id` 区分 `gpt`、`claude`、`deepseek`。`bell(n,a,b,c,d)` 在 a 到 b 之间抬升，在 c 到 d 之间回落。
- 优先用 `dx`、`dy`、`breath`、`lean` 和 `tilt` 调整重心和倾斜角。头、衣领和肩膀作为整体移动。需要抓握道具时，先选用手和道具已经画在一起的原画。
- 绘制函数收到 Canvas 上下文和 `{id,n,r,p,line,oval,circle,star}`。原点在下巴下方，右为正 X，下为正 Y。默认在整幅原画前面绘制。要放到裙摆后，可在 `add(...)` 后设置 `.behind=true`。绘制要能循环，避免每帧取随机数。
- 桌面导出器自动安排入场和收尾。每只宠物拥有自己的随机顺序和呼吸间隔。手工声明的时长会用于缩略图、点播和待机。菜单、播放器、调度器与打包脚本共用这份注册表。

## 使用新姿势或道具

1. 复用姿势时，在 [render.js](../plugins/codex-pet/public/rig/render.js) 的 `poses` 里将动作名对应到原画名。新增原画时，先在 [bind.cjs](../scripts/bind.cjs) 添加切帧和 `tiles` 条目，再在 [skin.js](../plugins/codex-pet/public/rig/skin.js) 的 `eyes` 中依次记录三只角色的双眼中心。坐姿还需加入 `seated`。运行 `node scripts/art.cjs && npm run build:rig`。
2. 在 `fixture` 中逐只记录以 320 × 320 为单位的握持点和道具边缘。在 `bind(r)` 中用 `add(label,x,y,poly,motion,fixed,clear,hem)` 声明图层。坐标为原画像素，`poly` 是依次列出的轮廓顶点。运动函数接收姿势、相位角和动作名，返回 `[水平位移, 垂直位移, 弧度]`。同一处抓握只使用一个图层。后面三个参数可选，分别控制是否固定在场景中、是否跳过遮挡区域补色，以及补色的下边界。参考 `work` 的屏幕锁定、`read` 的握书和 `puddle` 的雨靴。
3. 用 `details` 的 `loc(x,y,label)` 取得对应图层的屏幕位置。省略图层名时使用身体坐标，例如 `loc(mx,my)` 表示唇心，`loc(lx,ly,'cup')` 表示杯盖，再绘制水滴、翻起的纸页等。若有画笔、筷子等细长道具，先确定前后遮挡关系，再画细节。新增姿势后检查全身轮廓、眼睑、颈肩和指尖。

## 构建与验证

在源码根目录安装开发依赖，准备带 libvpx-vp9 的 FFmpeg。只需重建新增动作和离线页。

```sh
npm run build:action -- stargaze
npm test
npm run verify:clips
```

打开 构建好的 `preview/pet.html` 点击「小风景」，或执行 `npm run web` 检查真实视频。分发 Windows 版时重新打包。要单独导出新的透明 WebP 和 WebM，可以执行 `node scripts/export.cjs gpt stargaze`，将角色名替换为所需角色。
