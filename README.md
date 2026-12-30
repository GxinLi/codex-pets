# codex-pets

[简体中文](README.zh-CN.md) · [Install 0.0.1](#install-on-windows-x64) · [Windows guide](docs/windows.md) · [Build from source](CONTRIBUTING.md)

**GPT, Claude and DeepSeek can live on your desktop without Codex.** Run `npm start` from source for independent gestures and play. By default the pets connect automatically when Codex Desktop is available and follow local and remote turns. While connected, all three sleep between tasks. Start a task to wake one pet. Concurrent turns share the team. The pets change gestures as Codex thinks, edits and runs commands. Yellow bubbles signal a question or approval. Green bubbles signal completion.

![GPT playing violin, Claude conducting and DeepSeek blowing bubbles](preview/trio.gif)

Each pet has **80 actions** including 34 shared gestures and 46 personal ones. Select a pet to browse its six exclusive categories, or choose 全体 (all) and 各显身手 (individual solos) to see the trio perform together. See the [full list of solos](docs/actions.md#专属动作).

Run `npm run preview:motion` from source and open `preview/turns.html`. Watch the pets open their hands as the camera, mirror and rice bowl appear. Select the painting scene to see them turn slowly toward their easels. Press Space to pause or use the arrow keys to step through each gesture.

Picking an action briefly wakes a sleeping pet. Turn off 联动时无任务就睡觉 (sleep when idle) to restore idle gestures, roaming and optional chatter. The player waits for each clip’s first frame. Pets facing away turn back before responding to a new task. Hidden pets stop decoding video. Menus and bubbles are in Simplified Chinese.

## Install on Windows x64

**Codex Pets 0.0.1** comes in one file, `codex-pets-0.0.1-full-windows-x64.exe`. It includes Electron, the launcher and all animations. No administrator privileges are required. The installer is unsigned. In PowerShell, run the following command from your download folder and compare the result with the SHA-256 supplied for the file.

```powershell
Get-FileHash .\codex-pets-0.0.1-full-windows-x64.exe -Algorithm SHA256
```

Double-click the installer and confirm the destination, `%LOCALAPPDATA%\codex-pets-0.0.1`. Choose how to start the pets from the folder that opens.

| Mode | Start | Exit |
| --- | --- | --- |
| Manual | Double-click `App\PetRoom.exe` to show the pets immediately. | Right-click a pet and select 退出桌角小队. |
| Follow Codex | In the updated launcher choose **No** for follow settings, then **Yes**. | The pets exit with Codex. Choose **No** in follow settings to stop following. |

Look for the three portraits on the installer and both launchers. Click the three little faces in the system tray to open the control panel. Run one copy at a time. See the [Windows guide](docs/windows.md) for custom paths, backups and removal, or [build the installer from source](CONTRIBUTING.md#windows-builds).

## Follow local and remote tasks together

Use `npm start -- --standalone` to opt out for a single run from source. Manual launch keeps the pets running after Codex closes. The updated launcher starts them on **Yes**. Older installers go directly to follow settings. In the source version, turn off 自动联动 Codex（只读） in the panel or tray to stop monitoring. This preference persists. To start with monitoring fully disabled, set `mode` to `standalone`.

**You can open the pets first and start Codex Desktop later.** Leave `mode` set to `auto` in `pet.config.json`. An available pet celebrates the connection with a blue speech bubble. The Windows login watcher is optional.

Codex manages remote connections. No extra SSH login, Node.js installation or hooks are required. Right-click a pet to check the connection and see how many local and remote tasks are running. The bell shows recent alerts. Pet controls and simulated tasks affect the companions only. Answer questions and approve actions in Codex.

![GPT waits for approval, Claude thinks and DeepSeek celebrates with rice](preview/bubbles.png)

For a separate SSH connection to a specific host, set `mode` to `observer` and put your SSH alias in `sshHost`. Local monitoring stays active. The default `auto` mode ignores `sshHost`.

Desktop's internal stream may change across versions. Broadcasts can contain conversation content. The pets keep lifecycle metadata, a gesture phase derived from item type and status, and optional short titles, and also check the local turn index read-only. Set `sessionTitles` to `false` to hide titles. See the [Windows guide](docs/windows.md) for limitations and optional SSH mode.

## Personalities

| Pet | Favorite activities | Waiting for you | Finished |
| --- | --- | --- | --- |
| GPT, the eager brainstormer | Applause, checklists and three options at once | Shows an exclamation mark | Celebrates |
| Claude, the aloof strategist | Chess, counterexamples and proofreading | Folds arms | Gives a single nod |
| DeepSeek, the goofy open-source star | Collecting stars, losing spoons and asking for seconds | Looks around at the sound of dinner | Digs into a bowl of rice |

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
