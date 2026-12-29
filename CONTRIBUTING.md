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
| `plugins/codex-pet/public/` | Local control panel, animation registry, renderer, atlases and 108 release clips |
| `plugins/codex-pet/hooks/` | Optional local Codex event relay |
| `windows/link/` | Per-user Codex process watcher and login shortcut |
| `windows/install/` | Windows installer, including tests for safe extraction into a new directory |
| `windows/update/` | Client updater with backup, verification and rollback |
| `art/sheets/` | Source drawings for the three characters |
| `scripts/` and `test/` | Artwork tools, packaging, regression tests |

The internal directory `plugins/codex-pet` and existing shortcut name are kept for compatibility with earlier installations. The public package, marketplace and plugin name is `codex-pets`.

## Art and animation

Prebuilt transparent VP9 clips and atlases are committed so a fresh clone can play immediately. Rendering new artwork requires FFmpeg with libvpx-vp9, WebP and H.264 support. Set `FFMPEG_BIN` to override the executable. Use a Chinese font such as Noto Sans CJK SC for the alert demo.

| Command | Result |
| --- | --- |
| `npm run build:preview` | Three thumbnail sheets and `preview/pet.html` |
| `npm run build:action -- read` | Rebuild one action for every pet and refresh the offline preview |
| `npm run build:clips` | All 108 desktop videos |
| `npm run verify:clips` | Decode the videos, check frame counts, transparency, edges and duplicate frames |
| `npm run export` and `npm run verify:art` | Generate and check independent 320px WebP and WebM animations |
| `npm run build:art` | Rebuild the entire art pipeline from source drawings |
| `node scripts/desktop-demo.cjs` | Compose `preview/desktop.mp4` from the actual desktop clips |

详见[动作扩展](docs/actions.md)、[素材制作](docs/art.md)、[通信与隐私](docs/architecture.md)和[性能测试](docs/performance.md)。独立导出的 WebP、WebM、中间帧和演示视频可以从源码重建，不进入版本库。

## Windows builds

Build on Linux with Go 1.22+, zip, unzip and the npm dependencies installed above. The official [Electron Windows x64 ZIP](https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-win32-x64.zip) must match the pinned SHA-256 in `scripts/pack-windows.cjs`. The installer embeds the exact ZIP that also ships as the portable download. Users do not need these build tools.

```sh
mkdir -p .work/electron
curl -fL --retry 3 -o .work/electron/electron-v45.8.2-win32-x64.zip https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-win32-x64.zip
(cd windows/link && go test ./...)
(cd windows/install && go test ./...)
(cd windows/update && go test ./...)
npm run build:release
(cd dist && sha256sum -c SHA256SUMS.txt)
npm run build:source
```

若系统把 Go 许可证放在单独位置，可以设置 `GO_LICENSE`。`npm run build:release` 会生成便携包、完整安装程序、更新器、离线预览与校验清单，`npm run build:source` 会另建源码包。所有输出位于 `dist/`。构建脚本不会自动上传。

For a supplemental updater, `npm run build:update -- fix1` creates a separately named EXE and its own `.exe.sha256` file. The original updater and `SHA256SUMS.txt` stay unchanged.

补发修复版更新器时，运行 `npm run build:update -- fix1` 可单独生成带 `fix1` 的 EXE 和校验文件，保留原更新包和校验清单。

## Publishing

For a new release, update `package.json` and its lockfile, the plugin manifest, updater version and compatibility tests, Windows quick start, both guides, README links and changelog. Run the checks and builds above. Commit and tag the tested revision, push to GitHub, then create a draft Release for that tag. Attach the four files listed in `dist/SHA256SUMS.txt` plus the checksum list. Verify the uploaded file sizes and digests before publishing.

新版本应同步修改版本号、两种语言的下载链接、插件清单和更新器兼容逻辑。先检查 Git 变更和生成的发行包，确认没有个人配置、原始参考图或缓存文件。将测试过的提交打标签，在 GitHub 上以该标签创建草稿，核对附件后再公开。
