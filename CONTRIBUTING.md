# Development and release guide · 开发与发布

## Run from source

Use Node.js 24 (minimum 22.12). On a graphical desktop, run `npm ci` and `npm start`. On a build server skip the Electron postinstall download. The following checks do not register hooks or modify Codex.

```sh
npm ci --ignore-scripts
npm test
npm run web
```

Both the desktop and web services observe Codex Desktop by default. Run `npm run setup` only to register the optional hooks plugin. The development configuration is `pet.config.json` at the repository root. Start from [the example](pet.config.example.json). Keep that file and `.runtime/` local.

开发环境建议使用 Node.js 24。需要 Electron 桌面窗口时使用 `npm ci` 和 `npm start`。无图形界面的构建机可执行上面的命令，只启动浏览器面板。远程只读模式无需安装 Hooks。开发配置从示例文件复制到仓库根目录的 `pet.config.json`。

## Project map

| Path | Purpose |
| --- | --- |
| `plugins/codex-pet/app/` | Electron windows, loopback server, Desktop IPC, local turn indexes and optional SSH and hooks |
| `plugins/codex-pet/public/` | Local control panel, animation registry, renderer, atlases and 246 desktop clips |
| `plugins/codex-pet/hooks/` | Optional local Codex event relay |
| `windows/link/` | Per-user Codex process watcher and login shortcut |
| `windows/install/` | Windows installer, including tests for safe extraction into a new directory |
| `windows/update/` | Client updater with backup, verification and rollback |
| `art/sheets/` | Source drawings for the three characters |
| `scripts/` and `test/` | Artwork tools, packaging, regression tests |

The source directory is `plugins/codex-pet`. The package, marketplace and plugin use the name `codex-pets`.

## Art and animation

Prebuilt transparent VP9 clips and atlases are committed so a fresh clone can play immediately. Rendering new artwork requires FFmpeg with libvpx-vp9, WebP and H.264 support. Set `FFMPEG_BIN` to override the executable. Use a Chinese font such as Noto Sans CJK SC for the alert demo.

| Command | Result |
| --- | --- |
| `npm run build:preview` | Three thumbnail sheets and `preview/pet.html` |
| `npm run build:action -- read` | Rebuild one action for every pet and refresh the offline preview |
| `npm run build:clips` | All 246 desktop videos, including leftward walks and sleep loops |
| `npm run verify:clips` | Decode the videos, check frame counts, transparency, edges and duplicate frames |
| `npm run export` and `npm run verify:art` | Generate and check independent 320px WebP and WebM animations |
| `npm run build:art` | Rebuild the entire art pipeline from source drawings |
| `node scripts/desktop-demo.cjs` | Compose `preview/desktop.mp4` from the actual desktop clips |

详见[动作扩展](docs/actions.md)、[素材制作](docs/art.md)、[通信与隐私](docs/architecture.md)和[性能测试](docs/performance.md)。独立导出的 WebP、WebM、中间帧和演示视频可以从源码重建，不进入版本库。

## Windows builds

Build on Linux with Go 1.22+, zip, unzip and the npm dependencies installed above. The official [Electron Windows x64 ZIP](https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-win32-x64.zip) must match the pinned SHA-256 in `scripts/pack-windows.cjs`. The installer embeds the locally built ZIP. Users do not need these build tools.

```sh
mkdir -p .work/electron
curl -fL --retry 3 -o .work/electron/electron-v45.8.2-win32-x64.zip https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-win32-x64.zip
(cd windows/link && go test ./...)
(cd windows/install && go test ./...)
(cd windows/update && go test ./...)
npm run build:installer
sha256sum dist/codex-pets-0.0.1-full-windows-x64.exe
```

The installer build writes `dist/codex-pets-0.0.1-full-windows-x64.exe` and prints its SHA-256. The build tests ZIP extraction and checks the resulting executable is a Windows x64 GUI application. The temporary ZIP is removed automatically. Set `GO_LICENSE` if your Go installation stores its license separately.

运行 `npm run build:installer` 会在 `dist/` 生成完整安装 EXE 并输出 SHA-256。构建脚本会测试 ZIP 解压，检查程序架构和图形界面标记，完成后清理临时 ZIP。若 Go 许可证位于单独目录，可以设置 `GO_LICENSE`。

## Publishing

Check that the tag points to the tested commit. Attach the full Windows x64 installer and include its SHA-256 in the release notes. Verify the uploaded file size and digest before publishing.

确认标签指向通过测试的提交。发布附件只包含 Windows x64 完整安装程序，SHA-256 写入发布说明。公开前核对上传文件的大小和校验值。
