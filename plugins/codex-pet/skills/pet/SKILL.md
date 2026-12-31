---
name: pet
description: 控制本机的桌角小队。在用户明确想让 GPT 白龙、Claude 橘子、DeepSeek 大肥鱼做动作、说一句话或切换碎碎念时使用。
---

从本技能目录定位 `../../app/control.cjs`，用 Node 调用。先执行 `node <脚本路径> status` 查看在线状态。用户没有指定角色时用 `all`。中文名依次对应 `gpt`、`claude`、`deepseek`。

- `node <脚本路径> play deepseek wave` 点播通用动作。三只宠物共享 34 个动作，GPT 和 Claude 各有 52 个专属动作，DeepSeek 有 49 个。通用动作见 `../../public/rig/actions.js`。
- 专属动作要指定对应宠物。例如 `play gpt options`、`play claude chess`、`play deepseek rice`。三个角色的完整动作表分别见 `../../public/rig/dragon.js`、`orange.js` 和 `whale.js`。
- `node <脚本路径> size claude 192` 单独调整橘子。大小可用 104、144、192，目标用 all 时调整全体。
- `node <脚本路径> play all special` 让白龙拉小提琴、橘子指挥、大肥鱼吹泡泡。
- `node <脚本路径> chatter gpt` 抽一句角色台词。
- `node <脚本路径> say claude "将军。三步前就定了。"` 说一句用户指定或为这只宠物原创的简短中文台词。按系统的 shell 规则安全引用参数。别把任务内容、文件或密钥带入台词。
- 独立运行时桌宠自由活动。连接 Codex 后默认无任务时自动睡觉，临时点播后继续睡。`node <脚本路径> autoSleep off` 恢复空闲活动，用 `autoSleep on` 重新开启自动睡觉。手动 `sleep claude` 会让橘子暂停跟随任务，`wake claude` 恢复跟随。两者只改变桌宠。
- `node <脚本路径> linkCodex off` 停止监听并保存选择，`linkCodex on` 恢复只读联动。以 `npm start -- --standalone` 或 `mode: "standalone"` 启动时不连接 Codex，运行期间不能打开监听。
- `node <脚本路径> interval 0` 关闭自动碎碎念。30、90、300 分别表示每 30 秒、90 秒、5 分钟。
- `node <脚本路径> show claude` 或 `hide claude` 控制同屏成员。

在 Windows 自动跟随版上，用宠物右键菜单管理动作和设置。默认通过 Codex 桌面应用的本地通道观察本机与远程任务，远程控制命令不适用于这个通道。本地开发版可在项目根目录执行 `npm start` 启动桌宠，或用 `node <技能目录>/../../app/server.cjs` 启动浏览器版。不要自行安装依赖或更改 Codex 配置。
