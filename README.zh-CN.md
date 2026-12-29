# codex-pets · 桌角小队

[English](README.md) · [下载 Windows 版](https://github.com/GxinLi/codex-pets/releases/latest) · [安装与排查](docs/windows.zh-CN.md) · [开发与构建](CONTRIBUTING.md)

GPT 白龙、Claude 橘子和 DeepSeek 大肥鱼各有独立的窗口、位置、睡眠状态和动作节奏。可以把它们拖到桌面的不同角落，也可以只留一只。Codex 完成一轮任务、等你回答或需要审批时，宠物会用聊天气泡提醒你。

![白龙拉小提琴、橘子指挥、大肥鱼吹泡泡](preview/trio.gif)

每只宠物可点播 34 种动作。桌面版播放预先制作的透明视频，切换后释放旧视频，隐藏时停止相应解码。思考和常规工具调用不打扰工作。闲时散步和自动碎碎念可以分别关闭。

## Windows x64 快速安装

1. 下载[完整安装程序](https://github.com/GxinLi/codex-pets/releases/download/v0.0.1/codex-pets-0.0.1-windows-x64.exe)或[便携 ZIP](https://github.com/GxinLi/codex-pets/releases/download/v0.0.1/codex-pets-0.0.1-windows-x64.zip)。程序尚未签名，请先用 `Get-FileHash` 对照 [SHA256SUMS.txt](https://github.com/GxinLi/codex-pets/releases/download/v0.0.1/SHA256SUMS.txt)。
2. 双击安装程序，或将 ZIP 完整解压。想安装到 D 盘时，在下载目录的 PowerShell 执行 `.\codex-pets-0.0.1-windows-x64.exe 'D:\codex-pets'`，使用一个尚未创建的目录。已有安装请按[更新说明](docs/windows.zh-CN.md#更新与卸载)操作。
3. 按下面的使用场景配置任务来源，双击 **CodexPets.exe** 选择「是」。登录快捷方式会启用跟随程序。今后打开或完全退出 Codex 时，宠物会自动启停。再次运行启动器并选「否」可关闭跟随。

### Windows 上的 Codex 连接远程服务器

只需在 Windows 上安装。在启动器同目录的 `pet.config.json` 里填写 Windows 使用的 SSH 别名。将下面的 `devbox` 换成自己的别名。

```json
{
  "mode": "auto",
  "sshHost": "devbox",
  "remotePort": 47431,
  "sessionTitles": true
}
```

首次连接用 `ssh devbox` 核对主机密钥，再确认 `ssh -o BatchMode=yes devbox true` 能免交互执行。远端账号需已有运行中的 Codex App Server，支持 `codex app-server proxy`。无需在服务器安装桌宠、配置端口转发或开启 Hooks。

桌宠约每 1.8 秒只读检查已加载的主会话，获取最新轮次时不请求消息条目，丢弃列表中的消息预览和目录字段。审批和回答始终在 Codex 里操作。设置 `sessionTitles` 为 `false` 可以隐藏简短标题。持续时间很短的状态和非阻塞问题可能不会触发提醒。

### Codex 任务在 Windows 本机运行

让 `sshHost` 保持空白。需要真实任务提醒时，在本机安装 Node.js 22.12 或更高版本及 Codex CLI。将源码放在固定目录，在源码根目录执行 `npm run setup`。重启 Codex 后审阅可选插件的 Hooks 并信任需要的事件。详见[本机配置步骤](docs/windows.zh-CN.md#windows-本机-codex)。

## 日常使用

| 需求 | 操作 |
| --- | --- |
| 移动、唤醒或听一句碎碎念 | 拖动单只宠物，或单击它 |
| 点播动作、开关单只宠物 | 右键选择「动作点播」或「同屏成员」 |
| 调整大小、自动碎碎念、散步 | 右键选择「打开控制面板」 |
| 查看提醒 | 面板中点「模拟任务」预览气泡，点铃铛看记录。测试真实连接时，在连接后完成一轮新任务 |

![三只宠物与控制面板](preview/panel.png)

## 免安装预览和源码运行

下载[离线预览](https://github.com/GxinLi/codex-pets/releases/download/v0.0.1/codex-pets-0.0.1-preview.html)，在浏览器中打开即可体验模拟提醒。使用源码运行时，请先准备 Node.js 22.12 或更高版本。

```sh
git clone https://github.com/GxinLi/codex-pets.git
cd codex-pets
npm ci
npm test
npm start
```

只需浏览器面板时使用 `npm run web`。另见[添加动作](docs/actions.md)、[动画制作](docs/art.md)、[连接与隐私](docs/architecture.md)、[资源占用](docs/performance.md)及[开发与发布](CONTRIBUTING.md)。

## 致谢与许可

本项目独立开发，参考了 [dsh-pet](https://github.com/PC2005-cloud/dsh-pet) 的多宠物行为与播放方式。代码与文档采用 [MIT 许可证](LICENSE)。分发美术资源前请阅读[素材和第三方说明](ASSETS.md)。
