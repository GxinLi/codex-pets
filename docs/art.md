# 角色和动作

三只宠物共享 34 个动作。白龙和橘子各有 52 个专属动作，大肥鱼有 49 个。可在[动作回放](../preview/review.html)中按名称搜索、减速、逐帧检查。

## 自绘动作

- 白龙和橘子的[分层绘制](../plugins/codex-pet/public/rig/articulated.js)直接读取角色基础图集。手臂跟随肩、肘、腕运动，眨眼使用闭眼原画。坐姿绕裙摆支点调整上身，敲电脑时先敲键盘，再停下来查看，随后继续打字。
- [道具支点](../plugins/codex-pet/public/rig/contacts.js)把手和道具连起来。打字时电脑固定，手指单独敲击。画画时画架固定，笔跟着手走。
- [转身](../plugins/codex-pet/public/rig/turns.js)按角度选取 64 幅整身画稿。换向前先移重心，随后加速转过侧面，头发和衣摆随动作回稳。导出时按轮廓配准相邻画稿，侧脸过渡保持一条清晰轮廓。走路在侧身原画上摆臂迈步，左右方向保留各自的发饰。
- [场景细节](../plugins/codex-pet/public/rig/scenes.js)和角色共用一条时间轴。翻书的纸页绕书脊翻动，花在两次浇水后长出来，追逐的蝶会在头发前后交错。大肥鱼的小虫会爬走再飞起，吹泡泡时先后吹出不同大小的泡泡。
- [脚底定位](../plugins/codex-pet/public/rig/ground.js)用连续鞋底像素校准接触线。跳跃按动作高度离地，拖拽和秋千保留悬空。带固定道具的坐姿使用原画里的接触点。

## 大肥鱼

桌面使用 [31 段 dsh-pet 原片](../plugins/codex-pet/public/clips/deepseek/CREDITS.md)和 57 段自制视频。探头、迎风、看萤火虫、落樱、张望、跟随和找小虫的转身从原片的第一圈旋转取帧，并按新动作的节奏编排。自制镜头的起落采用原片的正面姿势，自绘部分对齐原片的发色、衣服明暗和鲸尾朝向。离线预览也使用这套转身素材。

| 角色 | 造型 | 招牌动作 | 播放器使用的 WebM |
| --- | --- | --- | --- |
| GPT 白龙 | 银紫长发、浅色龙角、玫瑰、龙翼与宽袖白裙 | 手腕拉动琴弓，琴弓经过琴桥 | [拉小提琴](../plugins/codex-pet/public/clips/gpt/special.webm) |
| Claude 橘子 | 杏橙长发、花饰、深色缎带与奶油色裙摆 | 整支指挥棒绕手腕打拍 | [指挥](../plugins/codex-pet/public/clips/claude/special.webm) |
| DeepSeek 大肥鱼 | 深蓝长发、鳍耳、鲸尾与带鲸鱼图案的围裙 | 泡泡从吹泡棒上长大、飘起、破裂 | [吹泡泡](../plugins/codex-pet/public/clips/deepseek/special.webm) |

## 生成和检查

1. [原画](../art/sheets/)由 [art.cjs](../scripts/art.cjs) 和 [bind.cjs](../scripts/bind.cjs) 整理为基础图集。修改动作时可直接使用已有图集。
2. 运行 `node scripts/clips.cjs claude paint` 单独生成橘子的写生。自制视频使用原画的 320 × 320 分辨率及 24 fps 透明 WebM 编码。导出在图内增强线条，半透明边缘沿用原画的 Alpha。替换视频时保留文件名和[时长](../plugins/codex-pet/public/rig/actions.js)。运行 `node scripts/native-turns.cjs` 从仓库内的大肥鱼原片更新转身图集。
3. `npm run verify:clips` 逐帧解码检查。`npm run build:preview` 更新动作菜单缩略图和预览文件。桌面 WebM 与离线 Canvas 共用白龙和橘子的分层绘制代码。

### 重新计算过渡画面

本节用于大肥鱼的自绘动作和旧版原画图集。日常播放和重新导出已有影片直接使用仓库内的素材。补帧在本机用 [RIFE](https://github.com/hzwer/Practical-RIFE) 处理相邻整幅画面。使用 [vs-mlrt 的模型包](https://github.com/AmusementClub/vs-mlrt/releases/tag/external-models) 中 `rife_v4.26.7z` 的 `rife_v2/rife_v4.26.onnx`。图转换脚本检查源模型的 SHA-256，让透明度与颜色共用最后一步采样。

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
- 参考 dsh-pet 的[素材制作说明](https://github.com/PC2005-cloud/dsh-pet/blob/main/MAKE-YOUR-OWN-PET.md)和[双视频播放器](https://github.com/PC2005-cloud/dsh-pet/blob/main/dsh-pet/runtime/electron-helper/sprite/playback.js)。大肥鱼原画先匹配写代码与待机镜头的深蓝色，再导出透明视频。播放时等下一段首帧就绪后再切换，并暂停前一段。

- [dsh-pet](https://github.com/PC2005-cloud/dsh-pet) 和作者的[大肥鱼介绍](https://github.com/deepseek-ai/deepseek-harness/discussions/2026)提供了鲸尾女仆、闲时动作和多桌宠互动的参考。功能调研还参考了[工作状态和碎碎念说明](https://github.com/PC2005-cloud/dsh-pet/blob/main/FEATURES.md)。本项目使用 31 段原始无声动画，来源和许可见[素材说明](../ASSETS.md)。
- 角色造型参考[白龙 GPT 娘](https://aigengtu.com/meme/3842)、[橙发花饰 Claude 娘](https://aigengtu.com/Claude%E5%A8%98)与[蓝发鲸鱼娘](https://aigengtu.com/zh/meme/2790)。配色、服装和细节见[角色原画](../art/sheets/)。
