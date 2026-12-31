# Codex Pets · 桌角小队

[English](README.md) · [Windows 使用与卸载](docs/windows.zh-CN.md) · [开发](CONTRIBUTING.md)

白龙、橘子和大肥鱼陪你用 Codex。它们会在思考、编辑、运行命令时换动作，等你回答或审批时举起黄色气泡，完成时用绿色气泡报喜。

![桌角小队的动作点播面板](preview/panel.png)

## 启动

- Windows 安装版打开 `App\PetRoom.exe`。右键宠物可以打开控制面板或退出。
- 源码版建议用 Node.js 24。在项目目录执行 `npm ci`，然后 `npm start`。装好依赖后，Windows 也可双击 `Start-Pets.cmd`。
- 轻点听碎碎念，慢拖放置，快甩弹跳。点「全体 → 新动作」试试牵风筝、掌心开山茶和三球抛接。白龙和橘子各 86 个动作，大肥鱼 83 个。

## 查看 Codex 会话

开启「自动联动 Codex」，展开「Codex 会话」。默认 `auto` 跟随桌面广播，并只读检查本机索引。没有广播时，可能只能看到本机。

若远程会话没有出现，可在项目或安装根目录新建 `pet.config.json`，把 `devbox` 换成已信任、可免交互登录的 SSH 别名，重启桌宠。远端需要正在运行的 Codex 和可用的 `codex app-server proxy`。

```json
{ "mode": "observer", "sshHost": "devbox", "sessionTitles": false }
```

- `observer` 同时查看本机和指定 SSH 主机。未加载的最近会话只列出状态。回答、审批仍在 Codex 中完成。
- `sessionTitles` 默认开启。设为 `false` 可隐藏短标题。运行 `npm run check:codex` 或 Windows 下的 `.\Start-Pets.cmd --check` 只打印连接状态和数量。
- 只想养宠物时关闭联动，或运行 `npm start -- --standalone`。只用浏览器可运行 `npm run web`。

[逐帧回放全部动作](preview/review.html) · [动作和配色](docs/actions.md) · [连接与隐私](docs/architecture.md) · [素材制作](docs/art.md)

## 致谢与许可

[播放器](plugins/codex-pet/public/rig/playback.js) 移植自 [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet) 0.4.1。大肥鱼使用其中 31 段透明原片。代码与文档按 [MIT](LICENSE) 分发，大肥鱼形象与改编素材适用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。详见[素材署名](ASSETS.md)。
