# Codex Pets Windows 安装与使用

[English](windows.md) · [项目主页](https://github.com/GxinLi/codex-pets) · [下载最新版](https://github.com/GxinLi/codex-pets/releases/latest)

## 安装到 Windows x64

1. 准备同一版本的 **codex-pets-0.0.2-windows-x64.exe** 和 `SHA256SUMS.txt`。安装程序未签名。运行 `Get-FileHash .\codex-pets-0.0.2-windows-x64.exe`，将 SHA-256 与校验文件中的对应行核对。
2. 双击 EXE，确认安装到 `%LOCALAPPDATA%\codex-pets`。如果想装到 D 盘，可以在下载目录打开 PowerShell，指定一个**尚未创建的目录**。

```powershell
.\codex-pets-0.0.2-windows-x64.exe 'D:\codex-pets'
```

安装完成后会打开目标文件夹。遇到已有目录时安装程序会停止。也可以下载便携 ZIP 并完整解压。请保留同一目录中的 `CodexPets.exe`、`pet.config.json` 和 `App`。安装包已包含 Electron 和动画，无需管理员权限。

## 同时跟踪本机和远程任务

1. 双击 **CodexPets.exe** 选择「是」。启动器在当前用户的启动文件夹中添加登录快捷方式。打开 Codex 时显示桌宠，完全退出后只留下轻量检测程序。
2. 保留默认配置 `"mode": "auto"`。在 Codex 桌面应用里正常打开本机和远程对话，无需配置 SSH、端口转发、Node.js、CLI 或插件。面板和右键菜单显示连接状态及活动任务数量。
3. 分别启动一轮本机和远程任务，两边同时进行时应能看到「本机 1 · 远程 1」。完成任务时有绿色气泡，等你回答或审批时有黄色气泡。点铃铛可查来源。回答和审批都在 Codex 中完成。

桌宠使用 Codex 桌面应用内部的本地通信通道。远程连接由 Codex 管理。`auto` 不启动 SSH，即使旧配置中有 `sshHost`。这里显示的是应用报告的任务进度，不能据此判断服务器是否在线或查看服务器负载。

桌面广播可能含有完整对话。桌宠在本机解析，只留会话和轮次标识、状态以及可选短标题，忽略消息、路径和工具内容。本机另有只读轮次索引检查。将启动器旁的 `pet.config.json` 中的 `sessionTitles` 设为 `false` 可隐藏标题。更改配置后，完全退出并重新打开 Codex。

### 可选的兼容模式

如果当前桌面版本没有提供远程会话状态，可将配置改成以下内容，使用独立的 Windows OpenSSH 连接。此时仍观察本机，远程范围限定为指定主机。

```json
{
  "mode": "observer",
  "sshHost": "devbox",
  "sessionTitles": true
}
```

把 `devbox` 换成自己的 SSH 别名。首次连接用 `ssh devbox` 核对主机密钥，再检查 `ssh -o BatchMode=yes devbox true` 能否免交互执行。远程账号需与 Codex 一致，已有运行中的 App Server 并支持 `codex app-server proxy`。该模式每约 1.8 秒检查一次已加载的主会话。

只想使用旧版 Hooks 时，设 `"mode": "hooks"` 并清空 `sshHost`。该模式不接入桌面广播或本机数据库。安装 Node.js 22.12 以上版本和 Codex CLI，在固定目录的项目源码根目录运行 `npm run setup`。重启 Codex 后在 Hooks 设置中审阅和信任需要的事件。仅当需要远程 Hooks 转发时再填写 SSH 别名和 `remotePort`。

## 日常使用

| 操作 | 功能 |
| --- | --- |
| 拖动单只宠物 | 独立移动并记住位置 |
| 单击宠物 | 听一句碎碎念或叫醒睡着的宠物 |
| 右键 → 打开控制面板 | 点「模拟任务」预览提醒，点铃铛看最近记录 |
| 动作点播、同屏成员 | 播放动作或开关各角色，至少保留一只 |
| 大小、自动碎碎念、空闲时散步 | 调整尺寸、说话频率和散步开关 |
| 全部归位、重新连接 | 恢复默认位置或重连当前任务来源 |
| 退出到下次启动 Codex | 暂时关闭所有宠物 |

关闭控制面板会释放面板使用的视频解码器。思考和调用工具期间不打扰工作。

## 更新与卸载

1. 关闭桌宠控制面板，下载[更新包 Fix 1](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-update-fix1-windows-x64.exe)。在下载目录打开 PowerShell，运行 `Get-FileHash .\codex-pets-0.0.2-update-fix1-windows-x64.exe`，与[单独的 SHA-256 校验值](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-update-fix1-windows-x64.exe.sha256)核对。
2. 双击更新包。自动找到的目录正确时选「是」，需要更换目录时选「否」。如果出现文件选择器，请选旧版安装目录里的 `CodexPets.exe`。也可以把更新包放在它旁边再双击。
3. 等待「更新完成」或「已是当前版本」。如果原更新包一闪而过或应用版本仍显示 0.0.1，可直接运行 Fix 1，无需卸载。若出现错误，请保留提示中的目录和错误信息。

更新器支持 0.0.1 和内部预览版 1.2.0 至 1.6.0。它更新插件和动画，同步公开版应用的版本号，保留启动器、Electron、`pet.config.json` 和个人偏好。启动器的提示文字可能仍是旧版。改动前的文件保存在 `.runtime\backup-before-0.0.2-*`，原先启用的自动跟随会恢复。

- 再次双击 `CodexPets.exe`，选择「否」即可取消跟随并移除登录快捷方式。等几秒后删除安装目录即可卸载，个人偏好也会一并删除。
- 只在装过可选本机插件的机器上，依次运行 `codex plugin remove codex-pets@codex-pets` 和 `codex plugin marketplace remove codex-pets`。

## 常见问题

- 没看到宠物时，确认已完整解压，在启动器中选择「是」，完全退出并重新打开 Codex。也可以在系统托盘菜单中点「全部归位」。
- 「等待 Codex 桌面端连接」表示桌面通道还未就绪。请打开目标对话并点「重新连接」。内部接口可能变化，部分版本可能只支持本机轮次。断线、超大快照、未广播的会话和短暂状态均可能漏报。需要独立 SSH 时请选上面的兼容模式。
- 「模拟任务」只验证显示效果。要验证真实连接，请完成一轮新任务，或观察持续数秒的真实审批和待回答状态。
- 如果已在另一个目录开启自动跟随，先运行旧目录里的启动器并选择「否」，再启用新的安装。
