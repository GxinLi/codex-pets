# 角色和动作

白龙、橘子和大肥鱼各有 34 种动作。每只宠物从 24 幅完整姿势中选择适合的原画，头颈、肩袖和手指保持连在一起。书页朝向角色，桌面上看到的是书封。写生时能看到画架背面，宠物侧身面对画布。新增动作可参考[扩展示例](actions.md)。

| 角色 | 造型 | 招牌动作 | 播放器使用的 WebM |
| --- | --- | --- | --- |
| GPT 白龙 | 银紫长发、浅色龙角、玫瑰、龙翼与宽袖白裙 | 手腕拉动琴弓，琴弓经过琴桥 | [拉小提琴](../plugins/codex-pet/public/clips/gpt/special.webm) |
| Claude 橘子 | 杏橙长发、花饰、深色缎带与奶油色裙摆 | 整支指挥棒绕手腕打拍 | [指挥](../plugins/codex-pet/public/clips/claude/special.webm) |
| DeepSeek 大肥鱼 | 灰蓝长发、鳍耳、鲸尾与带鲸鱼图案的围裙 | 泡泡从吹泡棒上长大、飘起、破裂 | [吹泡泡](../plugins/codex-pet/public/clips/deepseek/special.webm) |

## 预览和使用

- [招牌动作 GIF](../preview/trio.gif) 展示三只宠物的招牌动作。[控制面板](../preview/panel.png) 可以选择单只或全体点播。
- [离线预览](https://github.com/GxinLi/codex-pets/releases/download/v0.0.1/codex-pets-0.0.1-preview.html) 下载后可以直接打开。离线预览使用 Canvas，Windows 版和网页服务优先播放透明视频。
- 运行 `node scripts/desktop-demo.cjs` 可从桌面 WebM 解码三只同屏的 `preview/desktop.mp4`。运行 `npm run export` 还会生成道具特写、写生、提醒及闲时演示。这些派生视频不进入 Git。
- 桌面素材在 [clips](../plugins/codex-pet/public/clips/) 下。每只 34 个动作，另有向左走和持续睡眠版本，256 × 256 的 VP9 透明视频。普通动作 30 fps，待机与持续睡眠 24 fps。将自己有权使用的同尺寸无声透明视频放入对应角色目录即可替换。保留动作名和时长，首尾使用一致的待机姿势。
- 下表为单个角色每个动作的数据。表中帧数对应桌面文件。手动执行 `npm run export` 可另生成 320 × 320、30 fps 的透明 WebM 和 WebP，分别位于 `art/webm/` 和 `art/exports/webp/`。

| 动作 | 文件名 | 时长 | 帧数 |
| --- | --- | ---: | ---: |
| 眨眼 | `idle` | 5 秒 | 120 |
| 招手 | `wave` | 3.2 秒 | 96 |
| 敲电脑 | `work` | 3.6 秒 | 108 |
| 思考 | `think` | 4 秒 | 120 |
| 等确认 | `ask` | 3.2 秒 | 96 |
| 庆祝 | `done` | 2.4 秒 | 72 |
| 打盹 | `sleep` | 5 秒 | 150 |
| 散步 | `walk` | 4 秒 | 120 |
| 喝奶茶 | `tea` | 4.4 秒 | 132 |
| 吃拉面 | `ramen` | 4.8 秒 | 144 |
| 跳舞 | `dance` | 3.2 秒 | 96 |
| 招牌动作 | `special` | 4 秒 | 120 |
| 伸懒腰 | `stretch` | 3.6 秒 | 108 |
| 探头 | `peek` | 3.2 秒 | 96 |
| 行礼 | `bow` | 2.8 秒 | 84 |
| 追蝴蝶 | `butterfly` | 5 秒 | 150 |
| 看萤火虫 | `fireflies` | 5.6 秒 | 168 |
| 迎风 | `breeze` | 4.6 秒 | 138 |
| 翻书 | `read` | 6 秒 | 180 |
| 搅拌面糊 | `bake` | 5.6 秒 | 168 |
| 给猫咪顺毛 | `kitten` | 6 秒 | 180 |
| 画架写生 | `paint` | 6.2 秒 | 186 |
| 听旋律 | `music` | 4 秒 | 120 |
| 犯困 | `drowsy` | 5.2 秒 | 156 |
| 打喷嚏 | `sneeze` | 3 秒 | 90 |
| 踩水花 | `puddle` | 3.4 秒 | 102 |
| 许愿 | `wish` | 4.8 秒 | 144 |
| 气球飘飘 | `balloon` | 5 秒 | 150 |
| 落樱 | `petals` | 5.4 秒 | 162 |
| 单脚平衡 | `balance` | 4.2 秒 | 126 |
| 接雪花 | `snow` | 5.2 秒 | 156 |
| 荡秋千 | `swing` | 5.6 秒 | 168 |
| 躲纸飞机 | `plane` | 3.8 秒 | 114 |
| 种花 | `garden` | 5 秒 | 150 |

桌面版散步包含四个步伐周期。向左走的文件名为 `walk-left`，持续睡眠为 `sleep-loop`，5 秒共 120 帧。

## 制作与修改

1. [动作表](../art/sheets/) 中原有六张 4 × 4 原画，[切帧脚本](../scripts/art.cjs) 从中提取 96 张透明 PNG。另有六张 2 × 2 的 `-studio` 和 `-garden` 原画，由[图集脚本](../scripts/bind.cjs) 生成 24 张补充姿势。切帧结果在 `art/frames/`，图集在 `public/rig/`。个人参考图、临时文件与中间帧不随源码分发。
2. [图层与运动](../plugins/codex-pet/public/rig/skin.js) 让头、脖子、肩膀和衣领共用同一组坐标。袖口和道具沿原画轮廓分层，每一层只允许平移和绕支点转动。方向改变在整幅画面上统一镜像。换姿势时用重心移动引导视线，在相邻两帧间更换整幅姿势。侧面和坐姿与站姿轮廓差异较大，切换处仍然能看出换姿势。
3. [绘制脚本](../plugins/codex-pet/public/rig/render.js) 按角色定位手指、书脊、搅拌器和画架。吸管两端分别跟踪杯盖和唇心，举杯后才进入吸饮阶段。翻书只让纸页绕书脊翻转，封面和手指共用刚体变换。白龙图集多一幅露出琴弦的底图，弓在琴桥处往复时，琴身和琴弓可以独立运动。电脑外壳固定，近侧手指分段敲击。画笔前后两段在同一条直线上，由手掌遮挡笔柄，收笔时露出笔尖。浇水时，水滴起点取自当前壶嘴的投影，落在固定的花盆里。
4. [动画导出](../scripts/export.cjs) 生成 30 fps 的独立循环，呼吸周期对齐到动作时长，去掉重复终点帧。[桌面视频生成器](../scripts/clips.cjs) 则将手势的起点和终点衔接到待机姿势，用 30 fps 或 24 fps 写入透明视频。可运行 `node scripts/clips.cjs claude paint` 重做某个动作，然后用 `npm run verify:clips` 检查。
5. 运行 `node scripts/showcase.cjs` 在生成 WebP 后重做局部特写和写生演示。将上一版的 `art/exports/webp` 目录作为参数，可重新生成同名动作的上下对比视频。两排按原始 30 fps 播放，同一动作取两版都有的时长。

## 参考资料

- 参考 dsh-pet 的[素材制作说明](https://github.com/PC2005-cloud/dsh-pet/blob/main/MAKE-YOUR-OWN-PET.md)和[双视频播放器](https://github.com/PC2005-cloud/dsh-pet/blob/main/dsh-pet/runtime/electron-helper/sprite/playback.js)。本项目使用现有手绘姿势和程序动画离线生成透明视频。播放时等下一段首帧就绪后再切换，并释放前一段。

- [dsh-pet](https://github.com/PC2005-cloud/dsh-pet) 和作者的[大肥鱼介绍](https://github.com/deepseek-ai/deepseek-harness/discussions/2026)提供了鲸尾女仆、闲时动作和多桌宠互动的参考。功能调研还参考了[工作状态和碎碎念说明](https://github.com/PC2005-cloud/dsh-pet/blob/main/FEATURES.md)。本项目独立实现 Codex Hooks 与桌面程序，未打包上游代码、视频或表情包。
- 初步形象调研参考[白龙 GPT 娘](https://aigengtu.com/meme/3842)、[橙发花饰 Claude 娘](https://aigengtu.com/Claude%E5%A8%98)与[蓝发鲸鱼娘](https://aigengtu.com/zh/meme/2790)。最终配色、服装和细节以用户后发的图片为准。
