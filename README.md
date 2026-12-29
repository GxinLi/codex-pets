# codex-pets

[简体中文](README.zh-CN.md) · [Download for Windows](https://github.com/GxinLi/codex-pets/releases/latest) · [Windows guide](docs/windows.md) · [Build from source](CONTRIBUTING.md)

GPT, Claude and DeepSeek share your desktop while Codex works. Each pet has its own window, position, sleep state and animation schedule. Drag them apart or keep just one. A speech bubble tells you when a turn finishes, Codex needs an answer or a command needs approval.

![GPT playing violin, Claude conducting and DeepSeek blowing bubbles](preview/trio.gif)

All three pets have 34 selectable actions. The desktop client plays transparent videos, releases the previous clip after a switch and stops decoding when hidden. Thinking and routine tool calls stay quiet. Idle chatter and roaming are optional. The current menus and bubbles are in Simplified Chinese.

## Install on Windows x64

1. Download the [full installer](https://github.com/GxinLi/codex-pets/releases/download/v0.0.1/codex-pets-0.0.1-windows-x64.exe) or [portable ZIP](https://github.com/GxinLi/codex-pets/releases/download/v0.0.1/codex-pets-0.0.1-windows-x64.zip). The binaries are unsigned. Compare `Get-FileHash` with [SHA256SUMS.txt](https://github.com/GxinLi/codex-pets/releases/download/v0.0.1/SHA256SUMS.txt) before use.
2. Run the installer or extract the entire ZIP. For a custom path, run `.\codex-pets-0.0.1-windows-x64.exe 'D:\codex-pets'` from the download folder in PowerShell. Choose a new directory. Existing users should follow the [update instructions](docs/windows.md#updates-and-removal).
3. Choose a task source below. Double-click **CodexPets.exe** and select **Yes**. A login shortcut starts the watcher. The pets appear while Codex is running. To stop following, open the launcher again and choose **No**.

### Remote Codex over SSH

Install on Windows only. In `pet.config.json` beside the launcher, replace `devbox` with the SSH alias you use for the remote Codex workspace.

```json
{
  "mode": "auto",
  "sshHost": "devbox",
  "remotePort": 47431,
  "sessionTitles": true
}
```

Connect once with `ssh devbox` to verify the host key. Check that `ssh -o BatchMode=yes devbox true` succeeds. The remote account needs an existing Codex app-server with `codex app-server proxy` support. No pet installation, port forwarding or hooks are needed on the remote host.

The observer checks loaded main sessions roughly every 1.8 seconds. It requests the latest turn without message items, ignores preview and directory fields, and never responds to approval requests. Set `sessionTitles` to `false` to hide titles. Very brief states or non-blocking questions may not trigger alerts.

### Local Codex

Keep `sshHost` empty. To receive real local task events, install Node.js 22.12+ and Codex CLI, then run `npm run setup` from a permanent copy of the source tree. Restart Codex, review the optional plugin in Hooks settings and trust the events you need. See the [local setup guide](docs/windows.md#local-codex-on-windows).

## Use the pets

| Action | What to do |
| --- | --- |
| Position a pet | Drag it. Single-click for a line of chatter or to wake it. |
| Choose an animation | Right-click → 动作点播. Select 同屏成员 to toggle individual pets. |
| Change settings | Right-click → 打开控制面板 for size, automatic chatter and roaming. |
| Check alerts | Select 模拟任务 in the panel for a preview. The bell shows recent alerts. For a real test, finish a new turn after connecting. |

![Three independent pets and animation controls](preview/panel.png)

## Try it without installing

Download the [offline preview](https://github.com/GxinLi/codex-pets/releases/download/v0.0.1/codex-pets-0.0.1-preview.html) and open it in a browser. Its events are simulated. For local development, use Node.js 22.12+.

```sh
git clone https://github.com/GxinLi/codex-pets.git
cd codex-pets
npm ci
npm test
npm start
```

Use `npm run web` to run only the browser panel. See [development and release instructions](CONTRIBUTING.md), [animation authoring](docs/actions.md) and [connection details](docs/architecture.md).

## Credits and license

An independent community project inspired by [dsh-pet](https://github.com/PC2005-cloud/dsh-pet). The code and documentation use the [MIT license](LICENSE). See [artwork and third-party notices](ASSETS.md) before redistributing visual assets.
