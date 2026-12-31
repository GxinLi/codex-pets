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

### Windows development · Windows 本地开发

Keep the Git checkout separate from the installed app. Quit any running copy before starting the development version. Both use port 47431 by default. The committed clips and atlases are ready to play.

源码目录与已安装的桌宠分开放置，例如安装版用 `D:\codex-pets`，开发版用 `D:\codex-pets-dev`。两者默认使用本机端口 47431，启动开发版前请先从托盘退出安装版。在源码根目录打开 PowerShell，运行以下命令。仓库已包含桌面动画和图集，日常开发无需重建素材。

```powershell
npm.cmd ci
npm.cmd test
npm.cmd start
```

To work without a desktop window, use `npm.cmd run web`. The checkout keeps its own `pet.config.json` and `.runtime` preferences. Both are ignored by Git.

只调试控制面板时可以运行 `npm.cmd run web`。开发版使用源码目录下的 `pet.config.json` 和 `.runtime`，Git 会忽略这些本机设置。

## Project map

| Path | Purpose |
| --- | --- |
| `plugins/codex-pet/app/` | Electron windows, loopback server, Desktop IPC, local turn indexes and optional SSH and hooks |
| `plugins/codex-pet/public/` | Local control panel, animation registry, renderer, atlases and 270 desktop clips |
| `plugins/codex-pet/hooks/` | Optional local Codex event relay |
| `windows/link/` | Per-user Codex process watcher and login shortcut |
| `windows/install/` | Windows installer, including tests for safe extraction into a new directory |
| `windows/update/` | Client updater with backup, verification and rollback |
| `windows/Update-CodexPets.ps1` | Install or update the full Windows package from a trusted SCP source |
| `art/sheets/` | Source drawings for the three characters |
| `scripts/` and `test/` | Artwork tools, packaging, regression tests |

The source directory is `plugins/codex-pet`. The package, marketplace and plugin use the name `codex-pets`.

## Art and animation

Prebuilt transparent VP9 clips and atlases are committed so a fresh clone can play immediately. Rendering new artwork requires FFmpeg with libvpx-vp9, WebP and H.264 support. Set `FFMPEG_BIN` to override the executable. Use a Chinese font such as Noto Sans CJK SC for the alert demo.

| Command | Result |
| --- | --- |
| `npm run build:icons` | Render the application and tray icons from the character atlases and `public/mark.svg` |
| `npm run build:preview` | Refresh thumbnails, turn and sleep transitions, and `preview/pet.html` |
| `npm run preview:motion` | Review the desktop clips together in `preview/turns.mp4` or step through them in `preview/turns.html` |
| `npm run build:cels` | Refresh the whole-body atlases after changing drawings or exposure timing. See the [local model setup](docs/art.md#重新计算过渡画面) |
| `npm run build:action -- read` | Rebuild one action for every pet and refresh the offline preview |
| `npm run build:clips` | Refresh the 270 desktop clips, preserving the 31 [original WebMs](ASSETS.md) unless `DSH_WEBM_DIR` points to the original v0.4.1 WebM directory |
| `npm run preview:highlights` | Render `preview/highlights.mp4` and the DeepSeek color comparison from the bundled clips |
| `npm run check:codex` | Probe configured read-only connections and print counts without titles |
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

The installer build writes `dist/codex-pets-0.0.1-full-windows-x64.exe` and prints its SHA-256. The build tests ZIP extraction and checks the resulting executable is a Windows x64 GUI application. Both `build:installer` and `build:windows` keep the full ZIP in `dist/` and publish its checksum and filename in `codex-pets-latest-windows-x64.sha256` for the PowerShell updater. Set `GO_LICENSE` if your Go installation stores its license separately.

运行 `npm run build:installer` 会在 `dist/` 生成完整安装 EXE 并输出 SHA-256。构建脚本会测试 ZIP 解压，检查程序架构和图形界面标记。`build:installer` 和 `build:windows` 都会保留完整 ZIP，最后更新 `codex-pets-latest-windows-x64.sha256` 中的校验值和文件名，供 PowerShell 脚本下载。若 Go 许可证位于单独目录，可以设置 `GO_LICENSE`。

### PowerShell updater

Run `pwsh -NoProfile -File test/update-pets.ps1` to test installation, repeated runs, failure recovery and preference retention using temporary ZIPs and simulated Windows processes. On Windows, keep the updater outside the install directory. Use `-Source 'buildhost:workspace/codex-pets/dist'` or the `CODEX_PETS_UPDATE_SOURCE` environment variable to select your SSH host and package directory. The optional `-CreateShortcut` saves the same paths in a desktop shortcut.

在 Windows 上将脚本保存在安装目录之外。`-Source` 使用 SCP 的主机和目录格式。`-InstallDir` 默认指向 `D:\codex-pets`。`-CreateShortcut` 会在首次成功后创建桌面快捷方式。更新检查只下载校验清单，内容变化时才下载完整 ZIP。校验和解压成功后，脚本仅关闭本次登录会话中安装路径匹配的程序。已有 `pet.config.json` 和 `.runtime` 保留在原处。新版启动检查失败时会尝试恢复旧程序。

## Publishing

Check that the tag points to the tested commit. Attach the full Windows x64 installer and include its SHA-256 in the release notes. Verify the uploaded file size and digest before publishing.

确认标签指向通过测试的提交。发布附件只包含 Windows x64 完整安装程序，SHA-256 写入发布说明。公开前核对上传文件的大小和校验值。
