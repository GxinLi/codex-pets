# Codex Pets on Windows

[简体中文](windows.zh-CN.md) · [Project](https://github.com/GxinLi/codex-pets) · [Downloads](https://github.com/GxinLi/codex-pets/releases/latest)

## Install on Windows x64

1. Use **codex-pets-0.0.2-windows-x64.exe** and its matching checksums. This unsigned, self-contained installer includes the launcher, Electron and pet animations. Compare the SHA-256 printed by `Get-FileHash .\codex-pets-0.0.2-windows-x64.exe` with `SHA256SUMS.txt` before running it.
2. Double-click to confirm installation under `%LOCALAPPDATA%\codex-pets`. You may instead specify a **new directory** in PowerShell.

```powershell
.\codex-pets-0.0.2-windows-x64.exe 'D:\codex-pets'
```

The installer opens the new folder. It leaves existing folders untouched. The portable ZIP contains the same files. Extract it in full if you prefer manual installation. Keep `CodexPets.exe`, `pet.config.json` and `App` together. No administrator privileges are required.

## Follow local and remote work together

1. Double-click **CodexPets.exe** and select **Yes**. A login shortcut starts a small watcher. The pets follow the Codex desktop app and exit when you quit it.
2. Keep `"mode": "auto"`. Open local and remote conversations in Codex as usual. No SSH alias, port forwarding, extra runtime, CLI or hook setup is required.
3. Start a turn locally and another in a remote project. Right-click a pet or open the control panel. While both run, look for `本机 1 · 远程 1`. A green bubble signals completion and yellow means an answer or approval is needed. The bell lists sources. Respond in Codex.

The pets use Desktop's internal local activity stream. Codex manages remote connections. Even an existing `sshHost` setting will not start SSH in `auto` mode. This tracks task progress only. It does not measure host availability or server load.

Broadcasts can contain entire conversations. The app parses them locally and retains identifiers, lifecycle status and optional short titles, discarding messages, paths and tool content. It also checks local turn indexes read-only. To hide titles, set `sessionTitles` to `false` in `pet.config.json` beside the launcher. After any configuration change, quit and reopen Codex.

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
| Right-click → 打开控制面板 | Open the local control panel. Use 模拟任务 to preview alerts and the bell to see recent events. |
| 动作点播 / 同屏成员 | Play an animation or choose which pets are visible. Keep at least one enabled. |
| 大小 / 自动碎碎念 / 空闲时散步 | Set size, idle chatter frequency and roaming. |
| 全部归位 / 重新连接 | Reset positions or reconnect to the current task source. |
| 退出到下次启动 Codex | Close the pets until the next Codex launch. |

Close the panel when finished to release its video decoders. Thinking and ordinary tool calls do not trigger alert bubbles.

## Updates and removal

1. Close the pets panel and download [Updater Fix 1](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-update-fix1-windows-x64.exe). Run `Get-FileHash .\codex-pets-0.0.2-update-fix1-windows-x64.exe` in PowerShell in the download folder and compare it with the [separate SHA-256 checksum](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-update-fix1-windows-x64.exe.sha256).
2. Double-click the updater. Confirm the installation path with **Yes** or select **No** to change it. If the file picker opens, select the installed `CodexPets.exe`. You can also put the updater next to the launcher before running it.
3. Wait for **Update complete** or **Already up to date**. If the original updater closed immediately or left version 0.0.1 in the app manifest, run Fix 1 directly. No uninstall is needed. Save the path and error message if the update fails.

The updater supports 0.0.1 and pre-release builds 1.2.0 through 1.6.0. It updates the plugin and artwork, synchronizes the public app version and preserves the launcher, Electron, `pet.config.json` and preferences. The launcher may still display its original wording. Changed files are backed up under `.runtime\backup-before-0.0.2-*`. Automatic following resumes if previously enabled.

- To stop following, run `CodexPets.exe` again and select **No**. This removes the login shortcut. Wait a few seconds, then delete the folder if you want to remove the application and its settings.
- Only if you registered the optional local plugin, run `codex plugin remove codex-pets@codex-pets` followed by `codex plugin marketplace remove codex-pets` on that machine.

## Troubleshooting

- No pets visible? Fully exit and reopen the Codex desktop app. Confirm the entire distribution is extracted. Select Yes in the launcher and use the tray menu to reset positions.
- If the app connection is pending, open the conversation and try 重新连接. Internal interfaces may change. Some versions may only expose local turns. Outages, large snapshots, chats without broadcasts and brief transitions can cause missed alerts. For independent SSH, see compatibility modes above.
- The simulator checks display only. For a real alert test, finish a new task or make a real request that stays pending for several seconds.
- Already following from another folder? Run the previous launcher and choose No before enabling the new one.
