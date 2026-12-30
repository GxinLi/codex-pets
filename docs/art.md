# 角色和动作

每只宠物保留 34 个通用动作和 46 个专属动作。角色的头发、脸、脖子、衣领、袖口和鞋子在同一张画上。转身、弯腰、托腮和举手时，播放器按时间依次显示完整的角色。打开电脑时机盖随双手抬起，打字时固定在前景。写生时画架保持静止，星光、泡泡等特效另外绘制。

旋转舞步经过侧面、斜后方和背面，橘子沿相反方向转。写生时先转到侧面，再坐下执笔。全身转向和左右步态的时间安排见[转身与迈步](actions.md#全身转向)。

[原画目录](../art/sheets/) 包含构建使用的 81 张原画表，每只宠物 27 张。每张表按角色和用途命名。基础姿势、日常动作和背景由 [art.cjs](../scripts/art.cjs) 和 [bind.cjs](../scripts/bind.cjs) 处理。图集按 320 × 320 原尺寸存放完整姿势。制作桌面视频时直接画到 256 × 256 的画布上。

- [正面动作](cel-prompts.md)共 24 张表。白龙用花球打气、举起望远镜看天，橘子拨节拍器、查看钥匙盒，大肥鱼对着小键盘敲代码、抱着鲸鱼玩偶打盹。
- [持物和坐姿](crisp-prompts.md)共 15 张表。手指、袖口和物品一起绘制，纸张和书本的阅读面朝向角色。
- [转身姿势](flow-prompts.md)共 15 张表。整圈转身有 64 个整身原画方向，筛选时检查视线、肩膀、衣摆和鞋尖的转向。
- [正面接物](receive-prompts.md)共 3 张表，每只宠物 16 幅全身原画。先摊开手掌，道具在两点星光之间出现，用完时反向收手。相机从腰前举到眼前，饭碗和勺子由两只手分别接住。打开 `preview/turns.html` 可逐帧检查出现和收手的时刻。

| 角色 | 造型 | 招牌动作 | 播放器使用的 WebM |
| --- | --- | --- | --- |
| GPT 白龙 | 银紫长发、浅色龙角、玫瑰、龙翼与宽袖白裙 | 手腕拉动琴弓，琴弓经过琴桥 | [拉小提琴](../plugins/codex-pet/public/clips/gpt/special.webm) |
| Claude 橘子 | 杏橙长发、花饰、深色缎带与奶油色裙摆 | 整支指挥棒绕手腕打拍 | [指挥](../plugins/codex-pet/public/clips/claude/special.webm) |
| DeepSeek 大肥鱼 | 灰蓝长发、鳍耳、鲸尾与带鲸鱼图案的围裙 | 泡泡从吹泡棒上长大、飘起、破裂 | [吹泡泡](../plugins/codex-pet/public/clips/deepseek/special.webm) |

## 预览和使用

- [招牌动作 GIF](../preview/trio.gif) 展示三只宠物的招牌动作。[控制面板](../preview/panel.png) 可以选择单只或全体点播。
- 运行 `npm run build:preview` 后直接打开 `preview/pet.html`。离线预览使用 Canvas，Windows 版和网页服务优先播放透明视频。
- 运行 `npm run preview:motion` 从桌面片段生成普通速度的 `preview/turns.mp4` 和逐帧回放页 `preview/turns.html`。用支持透明 WebM 的浏览器打开回放页，可以选 0.25 倍速，按左右方向键前后逐帧查看。仅需回放页时执行 `node scripts/turn-preview.cjs`。

- 运行 `node scripts/desktop-demo.cjs` 可从桌面 WebM 解码三只同屏的 `preview/desktop.mp4`。运行 `node scripts/alerts.cjs` 可用模拟的桌面状态生成三轮并行任务的 `preview/bubbles.mp4`。运行 `npm run export` 还会生成道具特写、写生及闲时演示。这些派生视频不进入 Git。
- 桌面素材在 [clips](../plugins/codex-pet/public/clips/) 下。每只 80 个动作，另有向左走和持续睡眠版本，256 × 256 的 VP9 透明视频。普通动作 30 fps，待机与持续睡眠 24 fps。将自己有权使用的同尺寸无声透明视频放入对应角色目录即可替换。保留动作名和时长，首尾使用一致的待机姿势。
- 下表列出 34 个通用动作。另有 138 个[角色专属动作](actions.md#专属动作)。表中帧数对应桌面文件。手动执行 `npm run export` 可另生成 320 × 320、30 fps 的透明 WebM 和 WebP，分别位于 `art/webm/` 和 `art/exports/webp/`。

| 动作 | 文件名 | 时长 | 帧数 |
| --- | --- | ---: | ---: |
| 眨眼 | `idle` | 5 秒 | 120 |
| 招手 | `wave` | 4.4 秒 | 132 |
| 敲电脑 | `work` | 5.8 秒 | 174 |
| 思考 | `think` | 5 秒 | 150 |
| 等确认 | `ask` | 4 秒 | 120 |
| 庆祝 | `done` | 3.4 秒 | 102 |
| 打盹 | `sleep` | 5 秒 | 150 |
| 散步 | `walk` | 4.8 秒 | 144 |
| 喝奶茶 | `tea` | 5.8 秒 | 174 |
| 吃拉面 | `ramen` | 6.4 秒 | 192 |
| 旋转舞步 | `dance` | 5.8 秒 | 174 |
| 招牌动作 | `special` | 6.4 秒 | 192 |
| 伸懒腰 | `stretch` | 4.8 秒 | 144 |
| 侧身探头 | `peek` | 6.4 秒 | 192 |
| 行礼 | `bow` | 3.8 秒 | 114 |
| 转身追蝴蝶 | `butterfly` | 6 秒 | 180 |
| 背身看萤火虫 | `fireflies` | 7.2 秒 | 216 |
| 迎风 | `breeze` | 6.4 秒 | 192 |
| 翻书 | `read` | 7.2 秒 | 216 |
| 搅拌面糊 | `bake` | 7 秒 | 210 |
| 给猫咪顺毛 | `kitten` | 7 秒 | 210 |
| 画架写生 | `paint` | 7.6 秒 | 228 |
| 听旋律 | `music` | 5.2 秒 | 156 |
| 犯困 | `drowsy` | 6.2 秒 | 186 |
| 打喷嚏 | `sneeze` | 3.8 秒 | 114 |
| 踩水花 | `puddle` | 4.6 秒 | 138 |
| 许愿 | `wish` | 5.6 秒 | 168 |
| 气球飘飘 | `balloon` | 6 秒 | 180 |
| 落樱 | `petals` | 6.4 秒 | 192 |
| 单脚平衡 | `balance` | 5.2 秒 | 156 |
| 接雪花 | `snow` | 6.2 秒 | 186 |
| 荡秋千 | `swing` | 6.6 秒 | 198 |
| 躲纸飞机 | `plane` | 7 秒 | 210 |
| 种花 | `garden` | 6.6 秒 | 198 |

桌面版散步包含四个步伐周期。向左走的文件名为 `walk-left`，持续睡眠为 `sleep-loop`，5 秒共 120 帧。

## 制作与修改

1. [动作表](../art/sheets/) 保留角色原画。`node scripts/art.cjs` 提取基础姿势，`node scripts/bind.cjs` 导出基础图集及[转向原画](../scripts/turn-art.cjs)。[正面动作切帧](../scripts/cel-art.cjs) 以完整轮廓为单位等比缩放，统一对齐鞋底。下蹲和行礼保留高度差。
2. [原画时间表](../plugins/codex-pet/public/rig/cels.js) 记录动作的姿势顺序和时刻。[图集生成器](../scripts/build-cels.cjs) 根据时间表收集相邻姿势。手上出现或放下道具的瞬间保留原画。双手空着或始终拿着同一道具时，根据两幅姿势之间的时长，最多生成 4 张全身中间画。需要补帧的姿势对只计算一次，反向时倒序播放。结果为 `public/rig/<角色>-film.webp` 和对应的 JSON 索引。索引记录原画摘要及各段在图集中的位置。
3. [绘制脚本](../plugins/codex-pet/public/rig/render.js) 每帧取一幅完整角色画，叠加场景物体和特效。[桌面导出](../scripts/clips.cjs) 给每段动作安排站立起止姿势。`node scripts/clips.cjs claude paint` 可以只重做橘子的写生。`npm run verify:clips` 逐帧解码检查。另可用 `node scripts/export.cjs claude paint` 生成 320 像素版本。
4. `npm run build:preview` 更新动作缩略图、打断转身时的过渡图和独立预览。修改时间表时先更新图集，再生成用到这些姿势的片段和预览。

### 重新计算过渡画面

日常播放、重新导出已有影片和离线预览使用仓库内的图集。修改原画、增减姿势或改变过渡帧数时，才需要下列制图依赖。补帧在本机用 [RIFE](https://github.com/hzwer/Practical-RIFE) 处理相邻整幅画面。使用 [vs-mlrt 的模型包](https://github.com/AmusementClub/vs-mlrt/releases/tag/external-models) 中 `rife_v4.26.7z` 的 `rife_v2/rife_v4.26.onnx`。图转换脚本检查源模型的 SHA-256，让透明度与颜色共用最后一步采样。

```sh
# 在项目根目录运行。将解出的 rife_v2 放在 .work/cel 下。
python -m pip install onnx
python scripts/rgba-model.py .work/cel/rife_v2/rife_v4.26.onnx .work/cel/rgba.onnx
npm install --prefix .work/cel/deps onnxruntime-node@1.22.0
node scripts/art.cjs
NODE_PATH="$PWD/.work/cel/deps/node_modules" npm run build:rig
npm run build:preview
npm run build:clips
npm run preview:motion
```

上例使用 POSIX shell。改动转向或 [`contactSheets`](../scripts/cel-art.cjs) 列出的正面接物表时要重新生成基础图集。只修改其他正面原画时可保留基础图集，使用相同的 `NODE_PATH` 执行 `npm run build:cels`。`PET_RGBA_MODEL` 可指定已转换的模型路径，`PET_FRAME_CACHE` 指定中间帧目录，`PET_CEL_JOBS` 控制并发数。模型、依赖和中间帧都不进入播放器。

## 程序图标

[图标脚本](../scripts/icons.cjs) 从本项目的三张角色图集中选取头像，组成[应用图标](../plugins/codex-pet/public/icon.png)。[托盘图标](../plugins/codex-pet/public/mark.svg) 单独绘制，用银白、橙色和蓝色区分三只角色。运行 `npm run build:icons` 生成 PNG 和多尺寸 ICO。Windows 打包脚本将应用图标写入安装程序、启动器和桌宠程序。

## 参考资料

- 侧身、屈膝和起跳幅度参考 [dsh-pet 的动画预览](https://github.com/PC2005-cloud/dsh-pet#readme)。比较不同大小的动画时，用站立身高归一化头顶的上下移动和角色轮廓中心的左右移动。
- 参考 dsh-pet 的[素材制作说明](https://github.com/PC2005-cloud/dsh-pet/blob/main/MAKE-YOUR-OWN-PET.md)和[双视频播放器](https://github.com/PC2005-cloud/dsh-pet/blob/main/dsh-pet/runtime/electron-helper/sprite/playback.js)。本项目使用现有手绘姿势和程序动画离线生成透明视频。播放时等下一段首帧就绪后再切换，并释放前一段。

- [dsh-pet](https://github.com/PC2005-cloud/dsh-pet) 和作者的[大肥鱼介绍](https://github.com/deepseek-ai/deepseek-harness/discussions/2026)提供了鲸尾女仆、闲时动作和多桌宠互动的参考。功能调研还参考了[工作状态和碎碎念说明](https://github.com/PC2005-cloud/dsh-pet/blob/main/FEATURES.md)。本项目独立实现 Codex Hooks 与桌面程序，未打包上游代码、视频或表情包。
- 角色造型参考[白龙 GPT 娘](https://aigengtu.com/meme/3842)、[橙发花饰 Claude 娘](https://aigengtu.com/Claude%E5%A8%98)与[蓝发鲸鱼娘](https://aigengtu.com/zh/meme/2790)。配色、服装和细节见[角色原画](../art/sheets/)。
