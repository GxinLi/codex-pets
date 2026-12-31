# Codex Pets · Windows x64

[简体中文](windows.zh-CN.md) · [Project](https://github.com/GxinLi/codex-pets)

## Run and quit

1. Verify the full installer's SHA-256 before opening the unsigned executable. Install in a new directory. Keep `App`, `CodexPets.exe` and `pet.config.json` together.
2. Open `App\PetRoom.exe`. Right-click a pet to open the control panel, reset positions or quit. Closing the browser leaves the pets running.
3. To follow Codex on startup, quit the manual session, open `CodexPets.exe` and choose No to enter follow settings. Choose Yes to add a per-user startup shortcut or No to remove it.

## Connections

- Enable 自动联动 Codex and expand Codex 会话 for local and remote status. The bell shows the last eight alerts. 模拟任务 only tests the display.
- Default `auto` mode uses desktop broadcasts and the local index. If remote tasks are missing, open the conversation in Codex and click 重新连接.
- For builds without broadcasts, edit `pet.config.json` and restart. Replace `devbox` with a trusted alias supporting noninteractive SSH login. The remote daemon must already support `codex app-server proxy`.

```json
{ "mode": "observer", "sshHost": "devbox", "sessionTitles": false }
```

Short titles are enabled by default. Set `sessionTitles` to `false` to hide them. Polling may miss brief states. Answer and approve requests in Codex. Disable monitoring or set `mode` to `standalone` for independent play.

## Backup and removal

After exiting, back up `pet.config.json`, `.runtime\settings.json` and `.runtime\positions.json` if desired. Disable follow mode, quit the pets and delete the installation folder. Only if you registered the optional Hooks plugin, run `codex plugin remove codex-pets@codex-pets`, then `codex plugin marketplace remove codex-pets`.

Animations adapt [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet). The whale assets use [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Full credits are in `ASSETS.md`.
