# Codex Pets Windows 安装与使用

[English](windows.md) · [项目主页](https://github.com/GxinLi/codex-pets) · [下载最新版](https://github.com/GxinLi/codex-pets/releases/latest)

## 安装到 Windows x64

1. 从 Releases 下载 **codex-pets-0.0.1-windows-x64.exe** 和 `SHA256SUMS.txt`。安装程序未签名。运行 `Get-FileHash .\codex-pets-0.0.1-windows-x64.exe`，将 SHA-256 与校验文件中的对应行核对。
2. 双击 EXE，确认安装到 `%LOCALAPPDATA%\codex-pets`。如果想装到 D 盘，可以在下载目录打开 PowerShell，指定一个**尚未创建的目录**。

```powershell
.\codex-pets-0.0.1-windows-x64.exe 'D:\codex-pets'
```

安装完成后会打开目标文件夹。遇到已有目录时安装程序会停止。也可以下载便携 ZIP 并完整解压。请保留同一目录中的 `CodexPets.exe`、`pet.config.json` 和 `App`。安装包已包含 Electron 和动画，无需管理员权限。

## 选择任务来源

### Windows Codex 连接远程 Linux 工作区

只在 Windows 安装桌宠。远端需已有运行中的 Codex App Server，且支持 `codex app-server proxy`。无需在远程安装桌宠、Hooks、转发服务或 Node.js。

1. 用 Codex 打开远程工作区。将下文的 `devbox` 换成 Windows 使用的 SSH 别名。首次连接时在 PowerShell 运行 `ssh devbox` 并核对主机密钥。退出 SSH 后运行 `ssh -o BatchMode=yes devbox true`，确认 `$LASTEXITCODE` 为 0。账号和 Codex 环境要与工作区一致。
2. 编辑 `CodexPets.exe` 同目录下的 `pet.config.json` 并保存为 UTF-8。SSH 私钥、端口和跳板机继续使用 Windows 自己的 SSH 配置。

```json
{
  "mode": "auto",
  "sshHost": "devbox",
  "remotePort": 47431,
  "sessionTitles": true
}
```

3. 双击 **CodexPets.exe**，选择「是」。启动器会在当前用户的启动文件夹中添加登录快捷方式。以后打开 Codex 时自动显示桌宠，完全退出 Codex 后关闭桌宠和 SSH 连接。轻量检测程序会等待下次启动。
4. 右键宠物，确认显示「只读已连接 · N 个会话」。在已加载的远程对话里完成一轮新任务，观察绿色气泡。阻塞式提问和审批会显示黄色气泡，请在 Codex 中回答或审批。

填写 SSH 别名后，`auto` 默认使用只读连接。桌宠约每 1.8 秒检查一次已加载的主会话，获取最新轮次状态时不请求消息条目，也不会代为审批。首次连接跳过历史完成状态。自动审批、普通文字问句和持续时间很短的状态可能不会提醒。会话列表可能附带消息预览和路径，桌宠会丢弃这些字段。把 `sessionTitles` 设为 `false` 可隐藏简短标题。`remotePort` 仅用于兼容旧的 `hooks` 转发方式。

### Windows 本机 Codex

保留空的 `sshHost`，双击 **CodexPets.exe** 选择「是」即可显示桌宠和模拟提醒。需要真实本机提醒时，在 Windows 安装 Node.js 22.12 或更高版本和 Codex CLI。下载同一版本源码，保留在固定目录中，在源码根目录执行以下命令。

```powershell
npm run setup
npm run manage -- status
```

这会注册本地市场并安装可选插件 `codex-pets@codex-pets`。重启 Codex，在设置的 Hooks 页面或 `/hooks` 中审阅命令，信任所需事件，再打开新对话测试。请确保 Codex 进程能在 PATH 找到 `node`。如果之前启用了其他版本的本机桌宠 Hooks，请避免重复启用。

## 日常使用

| 操作 | 功能 |
| --- | --- |
| 拖动单只宠物 | 独立移动并记住位置 |
| 单击宠物 | 听一句碎碎念或叫醒睡着的宠物 |
| 右键 → 打开控制面板 | 点「模拟任务」预览提醒，点铃铛看最近记录 |
| 动作点播、同屏成员 | 播放动作或开关各角色，至少保留一只 |
| 大小、自动碎碎念、空闲时散步 | 调整尺寸、说话频率和散步开关 |
| 全部归位、重新连接 | 恢复默认位置或重连 SSH |
| 退出到下次启动 Codex | 暂时关闭所有宠物 |

关闭控制面板会释放面板使用的视频解码器。思考和调用工具期间不打扰工作。

## 更新与卸载

- 已经安装过兼容版本时，关闭控制面板，在 PowerShell 运行 `.\codex-pets-0.0.1-update-windows-x64.exe 'D:\codex-pets'`，将路径换成实际安装目录。更新器替换插件和动画，保留启动器、Electron、`pet.config.json` 和 `.runtime`。改动前的文件保存在 `.runtime\backup-before-0.0.1-*`，已启用的自动跟随会恢复。看到 `OK - CodexPets 0.0.1` 即完成。更新器也支持内部预览版 1.2.0 至 1.6.0。
- 再次双击 `CodexPets.exe`，选择「否」即可取消跟随并移除登录快捷方式。等几秒后删除安装目录即可卸载，个人偏好也会一并删除。
- 只在装过可选本机插件的机器上，依次运行 `codex plugin remove codex-pets@codex-pets` 和 `codex plugin marketplace remove codex-pets`。

## 常见问题

- 没看到宠物时，确认已完整解压，在启动器中选择「是」，完全退出并重新打开 Codex。也可以在系统托盘菜单中点「全部归位」。
- 显示零个会话时，先打开远程对话。检查 SSH 别名、远程 PATH、`CODEX_HOME` 以及 SSH 账号能否运行 `codex app-server proxy --help`。编辑 JSON 后要完全退出并重新打开 Codex。
- 「模拟任务」只验证显示效果。要验证真实连接，请完成一轮新任务，或观察持续数秒的真实审批和待回答状态。
- 如果已在另一个目录开启自动跟随，先运行旧目录里的启动器并选择「否」，再启用新的安装。
