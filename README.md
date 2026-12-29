# codex-pets

[简体中文](README.zh-CN.md) · [Install 0.0.1](#install-on-windows-x64) · [Windows guide](docs/windows.md) · [Build from source](CONTRIBUTING.md)

GPT, Claude and DeepSeek follow your local and remote tasks across Codex Desktop. They show a green speech bubble when a turn finishes and a yellow one when Codex needs an answer or approval. Each pet has its own personality, window and sleep schedule. Drag them apart or keep just one.

![GPT playing violin, Claude conducting and DeepSeek blowing bubbles](preview/trio.gif)

Each pet has **80 actions**, with 34 shared by all three and 46 unique to each pet. GPT launches a rocket, Claude embroiders daisies and DeepSeek plays with Newton’s cradle. Select a pet to browse its three exclusive categories. To see the trio perform together, select 全体 (all) in the panel and click 各显身手 (individual solos).

To reduce flicker, the player waits for the next clip’s first frame and blends the poses over about 200 ms. Hidden pets stop decoding video. Thinking and routine tool calls stay quiet. Idle chatter and roaming are optional. Menus and bubbles are in Simplified Chinese.

## Install on Windows x64

**Codex Pets 0.0.1** comes in one file, `codex-pets-0.0.1-full-windows-x64.exe`. It includes Electron, the launcher and all animations. No administrator privileges are required. The installer is unsigned. In PowerShell, run the following command from your download folder and compare the result with the SHA-256 supplied for the file.

```powershell
Get-FileHash .\codex-pets-0.0.1-full-windows-x64.exe -Algorithm SHA256
```

Double-click the installer and confirm the destination, `%LOCALAPPDATA%\codex-pets-0.0.1`. Choose how to start the pets from the folder that opens.

| Mode | Start | Exit |
| --- | --- | --- |
| Manual | Double-click `App\PetRoom.exe` to show the pets immediately. | Right-click a pet and select 退出桌角小队. |
| Follow Codex | Run `CodexPets.exe`, choose **Yes** and open Codex Desktop. | The pets exit with Codex. Run the launcher again and choose **No** to stop following. |

Run one copy at a time. See the [Windows guide](docs/windows.md) for custom paths, backups and removal, or [build the installer from source](CONTRIBUTING.md#windows-builds).

## Follow local and remote tasks together

Leave `mode` set to `auto` in `pet.config.json` and open workspaces in Codex Desktop as usual. Codex manages remote connections. No extra SSH login, Node.js installation or hooks are required. Right-click a pet to check the connection and see how many local and remote tasks are running. The bell shows recent alerts. Answer questions and approve actions in Codex.

For a separate SSH connection to a specific host, set `mode` to `observer` and put your SSH alias in `sshHost`. Local monitoring stays active. The default `auto` mode ignores `sshHost`.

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
