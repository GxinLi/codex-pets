# codex-pets

[简体中文](README.zh-CN.md) · [Download v0.0.2](https://github.com/GxinLi/codex-pets/releases/tag/v0.0.2) · [Windows guide](docs/windows.md) · [Build from source](CONTRIBUTING.md)

GPT, Claude and DeepSeek follow your local and remote tasks across Codex Desktop. They show a green speech bubble when a turn finishes and a yellow one when Codex needs an answer or approval. Each pet has its own personality, window and sleep schedule. Drag them apart or keep just one.

![GPT playing violin, Claude conducting and DeepSeek blowing bubbles](preview/trio.gif)

All three pets have 34 selectable actions. The desktop client plays transparent videos, releases the previous clip after a switch and stops decoding when hidden. Thinking and routine tool calls stay quiet. Idle chatter and roaming are optional. The current menus and bubbles are in Simplified Chinese.

## Download v0.0.2 for Windows x64

| Download | When to use it |
| --- | --- |
| [Full installer](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-windows-x64.exe) | First installation. Includes Electron and all animations. |
| [Updater](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-update-windows-x64.exe) | Upgrade from 0.0.1 and keep your configuration, pet positions and preferences. |
| [Portable ZIP](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-windows-x64.zip) | Extract the entire archive to a new folder. |
| [Offline preview](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/codex-pets-0.0.2-preview.html) | Open the HTML file in a browser to try the pets with simulated tasks. |
| [SHA256SUMS.txt](https://github.com/GxinLi/codex-pets/releases/download/v0.0.2/SHA256SUMS.txt) | SHA-256 checksums for all four files. |

The Windows binaries are unsigned. Before running a download, use PowerShell to compare its hash with the matching entry in `SHA256SUMS.txt`, for example `Get-FileHash .\codex-pets-0.0.2-windows-x64.exe`.

**First install** — Run the installer or extract the ZIP. Double-click **CodexPets.exe** and select **Yes** to start and stop the pets with Codex. Run the launcher again and select **No** to remove the login shortcut.

**Upgrading from 0.0.1** — Close the control panel and run the updater from PowerShell, replacing the example path with the folder containing `CodexPets.exe`. The [update guide](docs/windows.md#updates-and-removal) covers backups and removal.

```powershell
.\codex-pets-0.0.2-update-windows-x64.exe 'D:\codex-pets'
```

## Follow local and remote tasks together

Leave `mode` set to `auto` in `pet.config.json` and open workspaces in Codex Desktop as usual. Codex manages remote connections. No extra SSH login, Node.js installation or hooks are required. Right-click a pet to check the connection and see how many local and remote tasks are running. The bell shows recent alerts. Answer questions and approve actions in Codex.

**SSH configuration change in v0.0.2** — A saved `sshHost` is ignored in `auto` mode. If you need the previous independent SSH connection, set `mode` to `observer` and keep your SSH alias. Local monitoring stays active.

Desktop's internal stream may change across versions. Broadcasts can contain conversation content. The pets keep lifecycle metadata and optional short titles, and also check the local turn index read-only. Set `sessionTitles` to `false` to hide titles. See the [Windows guide](docs/windows.md) for limitations and optional SSH mode.

## Personalities

| Pet | Favorite activities | Waiting for you | Finished |
| --- | --- | --- | --- |
| GPT, the curious dragon | Painting, violin and quick changes | Shows an exclamation mark | Celebrates |
| Claude, the patient reader | Reading and tea with longer pauses | Peeks out | Bows |
| DeepSeek, the puzzle solver | Balancing and counting fireflies | Ponders | Blows bubbles |

Select a pet in the panel to read its profile. Click it for a line paired with a gesture. See [design references and customization](docs/actions.md#角色性格).

## Use the pets

| Action | What to do |
| --- | --- |
| Position a pet | Drag it. Single-click for a line of chatter or to wake it. |
| Choose an animation | Right-click → 动作点播. Select 同屏成员 to toggle individual pets. |
| Change settings | Right-click → 打开控制面板 for size, automatic chatter and roaming. |
| Check alerts | Select 模拟任务 in the panel for a preview. The bell shows recent alerts. For a real test, finish a new turn after connecting. |

![Three independent pets and animation controls](preview/panel.png)

## Run from source

Use Node.js 22.12 or later.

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
