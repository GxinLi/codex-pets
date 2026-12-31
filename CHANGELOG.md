# Codex Pets

## 未发布 · Unreleased

- 双视频播放器移植自 dsh-pet，大肥鱼的 31 段原片沿用 [dsh-pet](https://github.com/PC2005-cloud/dsh-pet) 原速，其他画面按写代码时的深蓝色调校准。白龙和橘子各新增 6 个专属动作。支持拖动甩抛、碰撞和回弹。
- 控制面板区分本机和 SSH 会话，显示运行、待处理、空闲和未加载状态。源码版可用 `npm run check:codex` 检查连接。

- 调慢三只宠物的招手、工作、走路和专属动作，在相邻姿势间增加全身过渡画。工作阶段快速变化时，宠物有时间完成当前手势。
- 手动启动也会等待 Windows 上的 Codex，连接后由一只空闲宠物用蓝色气泡庆祝。加强了短任务、断线重连和本机索引较晚就绪时的完成提醒。
- Slower gestures, longer strides and more full-body in-between frames smooth out all three pets’ movements. Brief changes in task activity no longer interrupt a gesture immediately.
- Pets can start before Codex on Windows. One available pet celebrates the connection with a blue bubble. Completion alerts now cover more short turns, reconnections and late local index updates.

- 三只宠物共新增 48 幅正面过渡原画。每只宠物有 32 个动作让道具直接出现在手里，读书和敲电脑时先坐稳再打开物品。写生时只转向画架一次。旋转舞步、侧身探头、散步和中途回身都放慢了。
- The pets now use 48 new full-body drawings to catch props while facing forward. Books and laptops appear after the pet sits down. Painting uses a single turn toward the easel. Spins, peeks, walking turns and interrupted turns take more time.

## 0.0.1

### 简体中文

- 每只宠物保留 34 个通用动作和 46 个专属动作。正面表情、转向和步态按整身画稿衔接，头发、衣领、手指和袖口随动作一起变化。
- 每圈转身使用 64 个整身原画方向。起步和停下时减速，转到侧面时连续经过斜侧面和侧面。转身中途收到新任务时会先转回正面。
- 取物时转向侧后方，手绕到背后，握住道具从身体外侧带到胸前。用完沿原路放回。读书、打开电脑和拿画笔各有专用坐姿。中途切换动作也会先收好物品。
- 原画以 320 × 320 存入图集。新画的取放和使用姿势让手指、袖口和物品始终在一张画上，持物期间关闭自动补帧。
- 每只宠物有 8 个专属动作加入新道具。白龙举花球打气，橘子研究钥匙盒，大肥鱼抱着鲸鱼玩偶打盹。纸面、屏幕和镜面朝向角色。
- 支持独立陪伴、自动连接和手动关闭监听。已连接时默认无任务就睡觉。活跃轮次唤醒宠物，按思考、编辑、运行等阶段切换动作。多个任务分配给不同成员。联动只读，宠物操作不改变 Codex 任务。
- 播放器在下一段动画的首帧就绪后平滑切换。闲时散步和自动碎碎念可以分别开关。
- 默认同时跟踪 Codex 桌面应用中的本机和远程任务。完成一轮时显示绿色气泡，等待回答或审批时显示黄色气泡。
- Windows x64 完整安装包包含启动器、Electron 和全部动画。支持手动启动和跟随 Codex 自动启停。参见[安装与使用](docs/windows.zh-CN.md)。

### English

- Each pet keeps 34 shared actions and 46 solos. Front-facing gestures, turns and footsteps now use whole character drawings, with hair, collars, fingers and cuffs following the pose.
- Each turn uses 64 painted views, with a short acceleration and a gentle stop. Pets turn back to face the viewer when interrupted.
- Pets turn away, reach behind themselves and carry props around their side. They retrace the arc to put them away. Reading, opening the laptop and reaching for a paintbrush have their own seated drawings. An interrupted pet puts the object away before starting its next gesture.
- The atlas keeps the 320 × 320 drawing resolution. Pickup and release use whole drawings of fingers, sleeves and props together. Interpolation stops as soon as the hand touches the object.
- Eight more solos per pet include props. GPT cheers with pom-poms, Claude studies a puzzle box and DeepSeek naps with a plush whale.
- Pets can run independently, connect automatically or keep monitoring disabled. Connected pets sleep until a turn starts. Active pets rotate through gestures for thinking, editing, running commands and more. Concurrent turns share the team. Pet controls leave Codex tasks untouched.
- The player blends poses once the next clip’s first frame is ready. Idle chatter and roaming can be turned on or off separately.
- Local and remote tasks in Codex Desktop share one activity view. Green bubbles signal completion. Yellow bubbles indicate a pending question or approval.
- The Windows x64 installer includes Electron, the launcher and all animations. Start manually or let the pets follow Codex. See the [Windows guide](docs/windows.md).
