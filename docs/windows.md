# Codex Pets on Windows

[简体中文](windows.zh-CN.md) · [Project](https://github.com/GxinLi/codex-pets) · [Downloads](https://github.com/GxinLi/codex-pets/releases/latest)

## Install on Windows x64

1. Download **codex-pets-0.0.1-windows-x64.exe** from Releases. This unsigned, self-contained installer includes the launcher, Electron and pet animations. Compare the SHA-256 printed by `Get-FileHash .\codex-pets-0.0.1-windows-x64.exe` with `SHA256SUMS.txt` before running it.
2. Double-click to confirm installation under `%LOCALAPPDATA%\codex-pets`. You may instead specify a **new directory** in PowerShell.

```powershell
.\codex-pets-0.0.1-windows-x64.exe 'D:\codex-pets'
```

The installer opens the new folder. It leaves existing folders untouched. The portable ZIP contains the same files. Extract it in full if you prefer manual installation. Keep `CodexPets.exe`, `pet.config.json` and `App` together. No administrator privileges are required.

## Choose where Codex runs

### Remote workspace over SSH

Use this mode when Codex on Windows connects to a remote Linux host. Install the pets on Windows only. The host needs an existing Codex app-server that supports `codex app-server proxy`. No pet hooks, pet service or Node.js installation on the host is required.

1. Open your workspace in Codex. In PowerShell, replace `devbox` with the same SSH alias. Run `ssh devbox` and verify the host key on first use. Exit the SSH shell and run `ssh -o BatchMode=yes devbox true`. Check that `$LASTEXITCODE` is 0. Use the same user and Codex environment as your workspace.
2. Save the following UTF-8 JSON in `pet.config.json` next to `CodexPets.exe`. Keep the port, SSH keys and jump hosts in your Windows SSH configuration.

```json
{
  "mode": "auto",
  "sshHost": "devbox",
  "remotePort": 47431,
  "sessionTitles": true
}
```

3. Double-click **CodexPets.exe** and select **Yes**. The launcher adds a login shortcut for the current user and watches for the Codex desktop process. When Codex exits completely, the pets and SSH connection close. The small watcher remains available for the next launch.
4. Right-click a pet. Look for `只读已连接 · N 个会话` (read-only connection, N sessions). Complete a new turn in a loaded remote chat to test a green bubble. A blocking input request or an approval produces a yellow bubble. Answer in Codex.

With an SSH alias, `auto` uses the read-only observer. It polls loaded main sessions roughly every 1.8 seconds, requests the latest turn without message items and does not act on approvals. The initial scan skips historical completions. Very brief states, automatically approved operations and ordinary questions in chat can pass without an alert. The session list can include preview and path fields, which the observer discards. Set `sessionTitles` to `false` to hide short titles. The `remotePort` setting only applies to the optional legacy `hooks` transport.

### Local Codex on Windows

Leave `sshHost` empty and run **CodexPets.exe** as above. The pets and simulated reminders work immediately. For real local task events, install Node.js 22.12 or later and the Codex CLI on this machine. Download the source tree for the same release, keep it in a permanent folder, then run these commands from its root.

```powershell
npm run setup
npm run manage -- status
```

This registers the local marketplace and optional `codex-pets@codex-pets` plugin. Restart Codex, review the hook commands in the Hooks settings or `/hooks` and trust the events you need. Start a fresh chat for testing. Local hooks require `node` on the Codex process PATH. Remove any duplicate legacy pet hooks before enabling the new local plugin.

## Controls

The current desktop menus and speech bubbles use Simplified Chinese.

| Control | Result |
| --- | --- |
| Drag a pet | Move only that pet. Its position is saved. |
| Click | Hear a line or wake a sleeping pet. |
| Right-click → 打开控制面板 | Open the local control panel. Use 模拟任务 to preview alerts and the bell to see recent events. |
| 动作点播 / 同屏成员 | Play an animation or choose which pets are visible. Keep at least one enabled. |
| 大小 / 自动碎碎念 / 空闲时散步 | Set size, idle chatter frequency and roaming. |
| 全部归位 / 重新连接 | Reset positions or reconnect to the configured SSH host. |
| 退出到下次启动 Codex | Close the pets until the next Codex launch. |

Close the panel when finished to release its video decoders. Thinking and ordinary tool calls do not trigger alert bubbles.

## Updates and removal

- For an existing compatible install, close the panel and run `.\codex-pets-0.0.1-update-windows-x64.exe 'D:\codex-pets'` in PowerShell with the actual installation folder. This updates the pet plugin and artwork. It preserves the launcher, Electron, `pet.config.json` and `.runtime`, saves changed files under `.runtime\backup-before-0.0.1-*` and resumes following if previously enabled. Wait for `OK - CodexPets 0.0.1`. This update also supports pre-release builds 1.2.0 through 1.6.0.
- To stop following, run `CodexPets.exe` again and select **No**. This removes the login shortcut. Wait a few seconds, then delete the folder if you want to remove the application and its settings.
- Only if you registered the optional local plugin, run `codex plugin remove codex-pets@codex-pets` followed by `codex plugin marketplace remove codex-pets` on that machine.

## Troubleshooting

- No pets visible? Fully exit and reopen the Codex desktop app. Confirm the entire distribution is extracted. Select Yes in the launcher and use the tray menu to reset positions.
- No sessions? Open an actual remote chat. Verify the SSH alias, remote PATH, `CODEX_HOME` and that `codex app-server proxy --help` works under the SSH account. After editing JSON, fully restart Codex.
- The simulator checks display only. For a real alert test, finish a new task or make a real request that stays pending for several seconds.
- Already following from another folder? Run the previous launcher and choose No before enabling the new one.
