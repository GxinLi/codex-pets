# 动作与性格

## 角色性格

白龙（GPT）喜欢鼓励人和列清单。橘子（Claude）先观察，再落子。大肥鱼（DeepSeek）爱吃米饭，工作时会敲键盘、查错和归档。

在 [room.js](../plugins/codex-pet/public/room.js) 的 `cast` 中配置台词 `lines`、自由活动开场偏好 `favorites`、任务动作 `focus`、等待动作 `waiting` 和完成动作 `done`。清醒且空闲的宠物在一段动作播完后接着抽下一段，同一轮抽完前不会重复，并优先切换动作类别。工作和等待输入时从对应场景的动作池中抽取，提示气泡继续显示。桌面和浏览器共用同一套调度。

## 专属动作

三只宠物共享 34 个动作。白龙和橘子各有 52 个专属动作，大肥鱼有 49 个。选择「全体 → 新动作」可直接点播下表中的动作。单选一只可查看完整分类。

| 角色 | 新动作 |
| --- | --- |
| [白龙](../plugins/codex-pet/public/rig/dragon.js) | 牵着风筝等风、放飞一盏星灯、画一道彩虹、跳起接流星、点亮星图、乘云转一圈 |
| [橘子](../plugins/codex-pet/public/rig/orange.js) | 掌心开山茶、校准怀表、目送纸鹤、等蝴蝶停稳、推演月相、旋身拂落叶 |
| [大肥鱼](../plugins/codex-pet/public/rig/whale.js) | 三球抛接、清点归档、踱步等回复 |

## 调色与衔接

白龙放风筝和橘子掌心开花参考了 [dsh-pet](https://github.com/PC2005-cloud/dsh-pet) 的「放风筝」「凭空生花」。大肥鱼的引入镜头保留原始 241 帧、24 fps。自制桌面动作也按 24 fps 导出，统一原速播放。修改 [actions.js](../plugins/codex-pet/public/rig/actions.js) 的 `tempo` 后需要重新导出对应片段。

[调色模块](../plugins/codex-pet/public/rig/palette.js) 用写代码和待机时的深蓝发色校准大肥鱼的原画与过渡帧，保留皮肤、蕾丝和围裙高光。每个角色的缩略图、转身、视频和 Canvas 使用同一组显示参数。

[播放器](../plugins/codex-pet/public/rig/playback.js) 沿用 dsh-pet 的双视频切换。新片首帧就绪后暂停旧片，CSS 淡入淡出 180 毫秒。同一任务阶段播完再轮换，入睡、睡眠循环和醒来各有一段视频。点击有回弹，慢拖松手停在原地，快甩后按重力、碰撞和阻尼运动。

## 更换动画

每只宠物有独立的 [WebM 目录](../plugins/codex-pet/public/clips/)。例如更换白龙的打字动作，替换 `gpt/work.webm`，保留尺寸、时长和透明通道。原片中已画好脸、头发和衣服，替换静态缩略图只会改变菜单。重新构建自绘视频会覆盖手动替换的片段。

## 增加动作

1. 在角色文件中注册唯一动作名、显示名、时长、缩略图时刻和关键姿势。通用动作在 [actions.js](../plugins/codex-pet/public/rig/actions.js) 注册。
2. 白龙和橘子使用[分层动作](../plugins/codex-pet/public/rig/articulated.js)，在 [contacts.js](../plugins/codex-pet/public/rig/contacts.js) 设置道具支点。大肥鱼的自绘动作在 [cels.js](../plugins/codex-pet/public/rig/cels.js) 编排，原画变更时[更新图集](art.md#重新计算过渡画面)。
3. 准备支持 libvpx 和 libvpx-vp9 的 FFmpeg。例如运行 `npm run build:action -- catch-comet`，再执行 `npm test` 和 `npm run verify:clips`。
4. 用浏览器打开 [动作回放](../preview/review.html) 逐帧检查桌面视频。`preview/pet.html` 和缺少透明视频解码的浏览器使用 Canvas 自绘版本，部分动作与桌面影片有差异。

[31 段大肥鱼影片](../plugins/codex-pet/public/clips/deepseek/CREDITS.md) 默认保留。要从已有的 dsh-pet 0.4.1 素材重新制作，将 `DSH_WEBM_DIR` 指向其 `assets/webm` 目录，再运行 `node scripts/clips.cjs deepseek work` 等命令。分发时请保留[署名与许可](../ASSETS.md)。
