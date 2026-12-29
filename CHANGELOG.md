# Changelog · 版本记录

## 0.0.2

**Updater Fix 1** adds a Windows file picker, installation confirmation and a persistent result dialog. It also corrects the app version after a partial upgrade. The original downloads and their checksums are unchanged.

**更新包 Fix 1** 支持双击选择安装位置，确认后更新，结果窗口会保留到手动关闭。已用原更新包升级的用户可直接运行它修复应用版本号。原附件及其校验值保持不变。

- Follow local and remote Codex Desktop conversations together. In `auto`, a saved SSH alias no longer starts a separate connection. Use `observer` for independent SSH.
- Give each pet its own idle preferences, work gestures, wake-up line, pace and reactions. Show profiles and task sources in the control panel.
- Support upgrades from 0.0.1 while retaining configuration, positions and preferences.

默认同时观察 Codex 桌面应用的本机与远程任务。`auto` 忽略已保存的 SSH 别名，需要单独连接时使用 `observer`。三只宠物拥有不同的动作偏好、工作习惯、台词和节奏。控制面板新增性格和任务来源。支持从 0.0.1 保留配置更新。

## 0.0.1

First public release of codex-pets. 首个公开版本。

- Three independently draggable pets with 34 actions each, optional roaming and idle chatter.
- Speech bubbles for completed turns, blocking input and approvals.
- Read-only observation of remote Codex sessions over SSH and an optional plugin for local hooks.
- Windows x64 installer, portable ZIP, client updater, offline HTML preview and SHA-256 checksums.

三只宠物均可独立拖动，每只提供 34 种动作，支持闲时散步和碎碎念。任务完成、待回答和待审批时以气泡提醒。支持 SSH 远程只读模式和可选的本机 Hooks。提供 Windows x64 安装程序、便携包、更新器、离线预览和校验文件。
