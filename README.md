# Codex Pets · 桌角小队

[简体中文](README.zh-CN.md) · [Windows guide](docs/windows.md) · [Development](CONTRIBUTING.md)

Three desktop companions follow your Codex tasks. They change gestures while thinking, editing or running commands. A yellow bubble means Codex needs you. Green means a turn finished. Menus and bubbles are in Chinese.

![The action picker and three companions](preview/panel.png)

## Start

- Open `App\PetRoom.exe` in a Windows installation. Right-click a pet to open the panel or quit.
- From source, use Node.js 24, run `npm ci`, then `npm start`. On Windows you can double-click `Start-Pets.cmd` once dependencies are installed.
- Tap for a quip, drag slowly to place a pet or flick to toss it. GPT and Claude each have 86 actions and DeepSeek has 83. Try 全体 → 新动作 for a kite, a blooming camellia or juggling.

## Follow Codex

Enable 自动联动 Codex and expand Codex 会话. The default `auto` mode uses desktop broadcasts and the read-only local index. Some builds only expose the index.

For SSH sessions without broadcasts, save this as `pet.config.json` in the project or installation root. Replace `devbox` with a trusted SSH alias that supports noninteractive login, then restart the pets. The remote Codex daemon must already be running and support `codex app-server proxy`.

```json
{ "mode": "observer", "sshHost": "devbox", "sessionTitles": false }
```

- `observer` reads local sessions and one SSH host. Recent unloaded sessions are listed without triggering tasks. Reply and approve in Codex.
- Short titles are on by default. Set `sessionTitles` to `false` to hide them. Run `npm run check:codex` or `.\Start-Pets.cmd --check` on Windows to check connections and counts without printing titles.
- Turn off monitoring or run `npm start -- --standalone` for independent play. Run `npm run web` for the browser panel alone.

[Frame viewer](preview/review.html) · [Actions](docs/actions.md) · [Connection and privacy](docs/architecture.md) · [Animation pipeline](docs/art.md)

## Credits

The [player](plugins/codex-pet/public/rig/playback.js) adapts [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet) v0.4.1. The whale uses 31 original silent clips from that release. Original code and docs use [MIT](LICENSE). The whale character and adaptations use [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [asset credits](ASSETS.md).
