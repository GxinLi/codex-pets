# codex-pets · 桌角小队

[English](README.md) · [安装 0.0.1](#windows-x64-安装) · [安装与排查](docs/windows.zh-CN.md) · [开发与构建](CONTRIBUTING.md)

GPT 白龙、Claude 橘子和 DeepSeek 大肥鱼同时跟踪 Codex 桌面应用里的本机和远程任务。完成一轮任务时，宠物会冒出绿色气泡，等你回答或审批时则显示黄色气泡。三只宠物各有自己的性格、窗口和作息。你可以把它们拖到桌面的不同角落，也可以只留一只。

![白龙拉小提琴、橘子指挥、大肥鱼吹泡泡](preview/trio.gif)

每只宠物有 **80 个动作**，其中 34 个通用、46 个专属。白龙能发射火箭，橘子会绣小雏菊，大肥鱼喜欢摆弄牛顿摆。选中单只宠物即可浏览它的三个专属分类。想看同屏表演，在控制面板选「全体」，再点「各显身手」。

切换动作时，桌宠会等下一段动画的首帧就绪，再用约 200 毫秒平滑过渡，减少闪烁。隐藏后停止解码。思考和常规工具调用保持安静，闲时散步和自动碎碎念可以分别关闭。

## Windows x64 安装

**Codex Pets 0.0.1** 使用完整安装包 `codex-pets-0.0.1-full-windows-x64.exe`。这一个文件包含 Electron、启动器和所有动画，无需管理员权限。程序未签名，在下载目录打开 PowerShell，运行以下命令，核对安装包的 SHA-256。

```powershell
Get-FileHash .\codex-pets-0.0.1-full-windows-x64.exe -Algorithm SHA256
```

双击安装包，确认安装到 `%LOCALAPPDATA%\codex-pets-0.0.1`。打开安装目录后，选择一种启动方式。

| 启动方式 | 操作 | 如何退出 |
| --- | --- | --- |
| 手动启动 | 双击 `App\PetRoom.exe`，立即显示桌宠 | 右键宠物选「退出桌角小队」 |
| 跟随 Codex | 双击 `CodexPets.exe` 并选「是」，再打开 Codex 桌面应用 | 退出 Codex 时桌宠一起退出。再次运行启动器并选「否」可取消跟随 |

同一时间只运行一组桌宠。自选目录、备份偏好与卸载详见 [Windows 使用指南](docs/windows.zh-CN.md)。自行构建安装包可参考[开发指南](CONTRIBUTING.md#windows-builds)。

## 同时跟踪本机和远程任务

保持 `pet.config.json` 中的 `mode` 为 `auto`，像平常一样在 Codex 桌面端打开工作区。远程连接由 Codex 管理，无需再次登录服务器或另装 Node.js、Hooks。右键宠物可查看连接状态和本机、远程各自的任务数量。点面板的铃铛查看最近的提醒，回答和审批都在 Codex 里完成。

需要单独通过 SSH 观察某台主机时，将 `mode` 设为 `observer` 并在 `sshHost` 中填写 SSH 别名。本机任务仍会同时显示。`auto` 模式会忽略 `sshHost`。

桌面端内部接口可能随版本变化。广播可能包含聊天内容，桌宠只保留状态所需的元数据及可选短标题。本机还会只读检查轮次索引。将 `sessionTitles` 设为 `false` 可隐藏标题。有关限制和可选的独立 SSH 模式，请看[Windows 指南](docs/windows.zh-CN.md)和[通信与隐私](docs/architecture.md)。

## 三只宠物的性格

| 宠物 | 闲时偏好 | 等你处理 | 完成一轮 |
| --- | --- | --- | --- |
| GPT 白龙，爱尝鲜 | 画画、拉小提琴，换动作快 | 亮起感叹号 | 庆祝 |
| Claude 橘子，细腻耐心 | 翻书、喝茶，停顿较长 | 探头 | 行礼 |
| DeepSeek 大肥鱼，爱推理 | 练平衡、数萤火虫 | 思考 | 吹泡泡 |

在「动作点播」选中一只宠物可以查看性格，轻点它会说一句配合动作的台词。参见[设计参考与自定义方法](docs/actions.md#角色性格)。

## 日常使用

| 需求 | 操作 |
| --- | --- |
| 移动、唤醒或听一句碎碎念 | 拖动单只宠物，或单击它 |
| 点播动作、开关单只宠物 | 右键选择「动作点播」或「同屏成员」 |
| 调整大小、自动碎碎念、散步 | 右键选择「打开控制面板」 |
| 查看提醒 | 面板中点「模拟任务」预览气泡，点铃铛看记录。测试真实连接时，在连接后完成一轮新任务 |

![三只宠物与控制面板](preview/panel.png)

## 从源码运行

请先准备 Node.js 22.12 或更高版本。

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
