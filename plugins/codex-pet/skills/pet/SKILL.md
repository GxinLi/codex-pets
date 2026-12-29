---
name: pet
description: 控制本机的桌角小队。在用户明确想让 GPT 白龙、Claude 橘子、DeepSeek 大肥鱼做动作、说一句话或切换碎碎念时使用。
---

从本技能目录定位 `../../app/control.cjs`，用 Node 调用。先执行 `node <脚本路径> status` 查看在线状态。用户没有指定角色时用 `all`。中文名依次对应 `gpt`、`claude`、`deepseek`。

- `node <脚本路径> play deepseek wave` 点播动作，可用 idle、wave、work、think、ask、done、sleep、walk、tea、ramen、dance、special、stretch、peek、bow、butterfly、fireflies、breeze、read、music、drowsy、sneeze、puddle、wish、balloon、petals、balance、snow、swing、plane、garden。其他扩展动作见 ../../public/rig/actions.js。
- `node <脚本路径> size claude 192` 单独调整橘子。大小可用 104、144、192，目标用 all 时调整全体。
- `node <脚本路径> play all special` 让白龙拉小提琴、橘子指挥、大肥鱼吹泡泡。
- `node <脚本路径> chatter gpt` 抽一句角色台词。
- `node <脚本路径> say claude "辛苦啦，茶还热着。"` 说一句用户指定或为这只宠物原创的简短中文台词。按系统的 shell 规则安全引用参数。别把任务内容、文件或密钥带入台词。
- `node <脚本路径> interval 0` 关闭自动碎碎念。30、90、300 分别表示每 30 秒、90 秒、5 分钟。
- `node <脚本路径> show claude` 或 `hide claude` 控制同屏成员。

在 Windows 自动跟随版上，用宠物右键菜单管理动作和设置。默认通过 Codex 桌面应用的本地通道观察本机与远程任务，远程控制命令不适用于这个通道。本地开发版可在项目根目录执行 `npm start` 启动桌宠，或用 `node <技能目录>/../../app/server.cjs` 启动浏览器版。不要自行安装依赖或更改 Codex 配置。
