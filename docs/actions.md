# 动作与性格

## 角色性格

性格是桌宠的创作设定。参考 [Tom’s Guide 对 ChatGPT 和 Claude 的对比](https://www.tomsguide.com/ai/claude-vs-chatgpt-5-differences-that-could-change-which-ai-you-use)，把 ChatGPT 尝试不同创意的灵活性写成白龙的好奇心，把 Claude 长文写作时的语气一致性写成橘子的细腻耐心。[上海纽约大学对推理模型的介绍](https://cs.shanghai.nyu.edu/news/reasoning-models-know-when-theyre-right)举了 DeepSeek R1 反复核对简单算式的例子，大肥鱼因此爱找规律，还会数自己吐出的泡泡。

在 [room.js](../plugins/codex-pet/public/room.js) 的 `cast` 里修改每只角色的设定。桌面窗口、浏览器控制面板和离线预览共用这套规则。

| 字段 | 作用 |
| --- | --- |
| `trait`、`bio` | 菜单与面板的性格介绍 |
| `favorites` | 每轮空闲动作优先从偏好中选，随后混入其他动作，整轮不重复。用非手动分类的动作 |
| `rest` | 动作结束后的最短和最长休息毫秒数 |
| `focus` | 有任务时，在自然停顿处选用的安静动作，至少填两个不同动作。工具调用不会强制重播 |
| `wake`、`lines` | 唤醒和碎碎念的动作与台词配对，如 `["read","翻到哪一页了？"]` |
| `ask`、`done` | 等待和完成时各播放一次的动作。气泡保持统一的指示文字、颜色和时长 |

使用已有动作时，修改设定后重启即可。手动点播仍然可以选所有动作。运行 `npm test` 验证动作名称、优先级和行为，再用 `npm run build:preview` 刷新独立 HTML。

## 专属动作

「全体」列出 34 个通用动作。选择单只宠物时，前三个分类另外提供 16、15、15 个专属动作。点击「各显身手」，每只选中的宠物都会从自己的专属动作中抽一个。睡着的成员继续睡觉，任务提醒仍优先。

| 宠物 | 专属分类 | 示例 |
| --- | --- | --- |
| [白龙](../plugins/codex-pet/public/rig/dragon.js) | 创意工坊、星际漫游、魔法舞台 | 调色盘、发射火箭、礼帽变兔 |
| [橘子](../plugins/codex-pet/public/rig/orange.js) | 手作时光、四季花园、故事茶会 | 绣小雏菊、等小蜗牛、沏红茶 |
| [大肥鱼](../plugins/codex-pet/public/rig/whale.js) | 解谜实验、深海寻踪、潮汐游戏 | 牛顿摆、跟水母漂、踩浪板 |

专属动作由角色文件注册，关联原画、时长、缩略图时刻、关节运动和道具绘制。[绘制工具](../plugins/codex-pet/public/rig/props.js) 的原点为画布上的 `(160, 180)`，`joint` 可跟踪原画图层上的接触点。使用 `keysFor(id)` 取得该角色的动作和缩略图顺序。新增文件名应在全部角色中唯一。

## 添加一个动作

在 [actions.js](../plugins/codex-pet/public/rig/actions.js) 的 `add('garden', …)` 调用之前增加一个通用动作。示例让角色左右倾身，并在右上方画一颗起伏的星星。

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
