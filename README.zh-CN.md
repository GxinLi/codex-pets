# codex-pets · 桌角小队

[English](README.md) · [下载 v0.0.2](https://github.com/GxinLi/codex-pets/releases/tag/v0.0.2) · [安装与排查](docs/windows.zh-CN.md) · [开发与构建](CONTRIBUTING.md)

GPT 白龙、Claude 橘子和 DeepSeek 大肥鱼同时跟踪 Codex 桌面应用里的本机和远程任务。完成一轮任务时，宠物会冒出绿色气泡，等你回答或审批时则显示黄色气泡。三只宠物各有自己的性格、窗口和作息。你可以把它们拖到桌面的不同角落，也可以只留一只。

![白龙拉小提琴、橘子指挥、大肥鱼吹泡泡](preview/trio.gif)

每只宠物可点播 34 种动作。桌面版播放预先制作的透明视频，切换后释放旧视频，隐藏时停止相应解码。思考和常规工具调用不打扰工作。闲时散步和自动碎碎念可以分别关闭。

## 下载 v0.0.2 Windows x64 版

| 下载 | 适用场景 |
| --- | --- |
| [完整安装包](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-windows-x64.exe) | 首次安装，已包含 Electron 和所有动画 |
| [更新包 Fix 1](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-update-fix1-windows-x64.exe) · [单独校验值](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-update-fix1-windows-x64.exe.sha256) | 从 0.0.1 升级，或修复原更新包闪退、版本号未变的问题。保留配置、位置和偏好 |
| [便携 ZIP](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-windows-x64.zip) | 完整解压到新目录即可使用 |
| [离线预览](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-preview.html) | 在浏览器中打开 HTML 文件，体验宠物动作和模拟任务 |
| [SHA256SUMS.txt](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/SHA256SUMS.txt) | 完整安装包、便携 ZIP、离线预览和[原命令行更新包](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-update-windows-x64.exe)的校验值 |

Windows 程序尚未签名。运行前请在 PowerShell 中用 `Get-FileHash` 核对 SHA-256。Fix 1 使用上表中的单独校验文件。

**首次安装**　运行安装程序或完整解压 ZIP。双击 **CodexPets.exe** 选择「是」，桌宠就会跟随 Codex 启停。再次运行启动器并选「否」可取消跟随并移除登录快捷方式。

**从 0.0.1 升级**　关闭桌宠控制面板，双击 **更新包 Fix 1**。核对安装路径，选「是」开始更新。路径不对时选「否」，或在弹出的文件选择器中找到原来的 `CodexPets.exe`。等到显示「更新完成」或「已是当前版本」即可。详见[更新与卸载](docs/windows.zh-CN.md#更新与卸载)。

## 同时跟踪本机和远程任务

保持 `pet.config.json` 中的 `mode` 为 `auto`，像平常一样在 Codex 桌面端打开工作区。远程连接由 Codex 管理，无需再次登录服务器或另装 Node.js、Hooks。右键宠物可查看连接状态和本机、远程各自的任务数量。点面板的铃铛查看最近的提醒，回答和审批都在 Codex 里完成。

**v0.0.2 的 SSH 配置变化**　`auto` 模式会忽略已保存的 `sshHost`。如果仍需旧版的独立 SSH 连接，将 `mode` 改为 `observer` 并保留原来的 SSH 别名即可。本机任务仍会继续监控。

桌面端内部接口可能随版本变化。广播可能包含聊天内容，桌宠只保留状态所需的元数据及可选短标题。本机还会只读检查轮次索引。将 `sessionTitles` 设为 `false` 可隐藏标题。有关局限和旧版独立 SSH 模式，请看[Windows 指南](docs/windows.zh-CN.md)和[通信与隐私](docs/architecture.md)。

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
