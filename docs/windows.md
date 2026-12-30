# Codex Pets 0.0.1 on Windows

[简体中文](windows.zh-CN.md) · [Project](https://github.com/GxinLi/codex-pets)

## Install on Windows x64

The full installer, `codex-pets-0.0.1-full-windows-x64.exe`, includes Electron, the launcher and all animations. It runs without administrator privileges. The installer is unsigned. Run this command in PowerShell from your download folder and compare the result with the SHA-256 supplied for the file.

```powershell
Get-FileHash .\codex-pets-0.0.1-full-windows-x64.exe -Algorithm SHA256
```

1. Double-click the installer and confirm the destination, `%LOCALAPPDATA%\codex-pets-0.0.1`. The installer opens that folder when it finishes.
2. **To start manually**, open the `App` folder and double-click `PetRoom.exe`. You can also select **Yes** in the updated launcher or run `CodexPets.exe --start`. This leaves your login shortcuts unchanged. If pets are already running, right-click a pet and quit that session first.
3. Right-click a pet and choose 打开控制面板. Select one pet in 动作点播 to see all 80 actions. Select 全体 (all), then 各显身手 (individual solos) to see all three perform together.

The installer leaves existing folders untouched. To choose a different location, specify a **new directory** in PowerShell.

```powershell
.\codex-pets-0.0.1-full-windows-x64.exe 'D:\CodexPetsTrial'
```

## Follow local and remote work together

1. **Manual launch supports alerts.** Open `App\PetRoom.exe` first, leave 自动联动 Codex（只读） enabled and open Codex later. An available pet celebrates a successful connection with a blue speech bubble for about four seconds. Task alerts take priority. The pets stay open when you close Codex and reconnect when you start it again.
2. Keep `"mode": "auto"`. Open local and remote conversations in Codex as usual. No SSH alias, port forwarding, extra runtime, CLI or hook setup is required.
3. Start a turn locally and another in a remote project. Right-click a pet or open the control panel. While both run, look for `本机 1 · 远程 1`. A green bubble signals completion and yellow means an answer or approval is needed. The bell lists sources. Respond in Codex.

**Starting and stopping with Codex is optional.** Quit any manual session, run `CodexPets.exe` in the installation folder and select **No** to open follow settings, then **Yes**. A login shortcut starts a small watcher. The pets appear when you open Codex Desktop and exit when you quit it.

While connected, the pets sleep until a turn is running or waiting for input. A new turn wakes one pet. Concurrent turns share the available team. Gestures follow reasoning, editing, commands and context compaction. Sources that only report turn status use a rotation of work gestures. After a finishing gesture, a pet with no other tasks returns to sleep. Pet controls affect the local display only. They cannot send answers, grant approvals or interrupt Codex.

The pets use Desktop's internal local activity stream. Codex manages remote connections. Even an existing `sshHost` setting will not start SSH in `auto` mode. This tracks task progress only. It does not measure host availability or server load.

Broadcasts can contain entire conversations. The app parses them locally and retains identifiers, lifecycle status, timestamps, a gesture phase derived from item metadata and optional short titles, discarding messages, paths and tool content. It checks local turn indexes read-only even while waiting for Desktop to connect, so new local completions can still be reported. To hide titles, set `sessionTitles` to `false` in `pet.config.json` beside the launcher. After any configuration change, restart the pets.

### Optional compatibility modes

If your Desktop version does not report remote activity, the following configuration enables a separate Windows OpenSSH connection. Local monitoring stays on. Remote monitoring is limited to the specified host.

```json
{
  "mode": "observer",
  "sshHost": "devbox",
  "sessionTitles": true
}
```

Replace `devbox` with your alias. Verify the host key with `ssh devbox` and check that `ssh -o BatchMode=yes devbox true` succeeds. Use the same remote account as Codex. The remote app-server must already be running and support `codex app-server proxy`. This mode polls loaded main sessions roughly every 1.8 seconds.

For hooks alone, set `"mode": "hooks"` and clear `sshHost`. This disables Desktop broadcasts and local database checks. Install Node.js 22.12+ and Codex CLI, run `npm run setup` from a permanent source checkout, restart Codex, then review and trust the desired events in Hooks settings. Only set the alias and `remotePort` if you need remote hook forwarding.

## Controls

The current desktop menus and speech bubbles use Simplified Chinese.

| Control | Result |
| --- | --- |
| Drag a pet | Move only that pet. Its position is saved. |
| Click | Hear a line or wake a sleeping pet. |
| Right-click → 打开控制面板 | Open the local control panel. Use 模拟任务 to preview a simulated turn and the bell to see recent events. |
| 动作点播 / 同屏成员 | Select one pet to see its exclusive actions. Choose 各显身手 for a different solo per selected pet. Keep at least one pet enabled. |
| 自动联动 Codex（只读） | Disable monitoring and keep the pets playing independently. Use `mode` = `standalone` to disable monitoring from the first launch. |
| 关闭 Codex 后继续陪伴 | Keep a watcher-launched session open after Codex closes. |
| 联动时无任务就睡觉 | Sleep when idle. You can still play a gesture. Turn this off to restore idle activity, roaming and chatter preferences. |
| 休息，暂不跟随任务 | Keep this pet asleep until you click to wake it. |
| 大小 / 自动碎碎念 / 空闲时散步 | Set size, idle chatter frequency and roaming. |
| 全部归位 / 重新连接 | Reset positions or reconnect to the current task source. |
| 退出到下次启动 Codex / 退出桌角小队 | Close all pets. |

Close the panel when finished to release its video decoders. Thinking and ordinary tool calls do not trigger alert bubbles.

## Settings, backups and removal

| File in the installation folder | Contents |
| --- | --- |
| `pet.config.json` | Connection mode, SSH alias and session title preference |
| `.runtime\settings.json` | Enabled pets, sizes, roaming and chatter preferences |
| `.runtime\positions.json` | Each pet’s desktop position |

Quit the pets before copying these files to a safe place. Skip files that have not been created yet. To restore your preferences, copy the files back to the same relative paths before launching the pets.

- **To stop following**, run `CodexPets.exe` and choose **No** in follow settings. This removes the login shortcut. The pets and watcher exit within a few seconds. For a manual session, right-click a pet and select 退出桌角小队.
- **To uninstall**, stop following and quit the pets, then delete the installation folder. This also removes any preferences stored there.
- If you registered the optional local plugin, run `codex plugin remove codex-pets@codex-pets` followed by `codex plugin marketplace remove codex-pets` on that machine.

## Troubleshooting

- No pets visible? Check that the `App` folder is beside the launcher. For a manual session, run `App\PetRoom.exe`. For automatic startup, make sure Codex Desktop is running. Use the tray menu to reset positions.
- 独立陪伴 · 等待 Codex means the pets can play while the app retries automatically. To retry immediately, open the conversation and select 重新连接. Internal interfaces may change. Some versions may only expose local turns. Outages, large snapshots, chats without broadcasts and brief transitions can cause missed alerts. For independent SSH, see compatibility modes above.
- The simulator checks display only. For a real alert test, finish a new task or make a real request that stays pending for several seconds.
- Already following from another folder? Run `CodexPets.exe` in that folder and choose **No** in follow settings first.
