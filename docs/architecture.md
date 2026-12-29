# 通信与隐私

## 远程只读模式

有 SSH 别名时，默认由 [observer.cjs](../plugins/codex-pet/app/observer.cjs) 运行固定的 `codex app-server proxy` 命令。它通过 SSH 标准输入输出承载 WebSocket 帧，直接连接该用户正在运行的 [Codex App Server](https://learn.chatgpt.com/docs/app-server)。连接使用已知主机密钥和免交互登录，明确关闭端口转发。桌宠关闭时终止 SSH 子进程。

客户端初始化后只调用以下三个接口。不会创建、恢复、修改或接管对话，不会回复服务端的审批请求。

1. `thread/loaded/list` 分页取已加载会话。每 1.8 秒左右开始下一轮检查，避免并发堆积。
2. `thread/list` 按 ID 批量取状态和名称，显式传入 `modelProviders: []`，以免漏掉使用非默认模型提供方的主会话。范围仍限于已加载的交互会话，排除子代理。列表可能附带第一条消息预览、工作目录等字段，这些字段会经过 SSH 到达客户端。程序忽略这些字段，不记日志或写入历史。关闭标题只控制显示，协议仍可能返回名称。
3. `thread/turns/list` 使用 `limit: 1`、倒序和 `itemsView: "notLoaded"` 检查最新一轮，不请求消息条目。活跃会话会持续核对。空闲且未变更的会话最多约每 10 秒复查一次。

初次连接以当前状态为基准，保留未处理的等待，跳过旧完成记录。`waitingOnApproval` 和 `waitingOnUserInput` 分别提示审批和回答。只有轮次状态变成 `completed` 才提示完成。失败、中断、仅变为空闲、卸载会话均不会被当作完成。普通文字提问没有专门的等待标记。只检查最新一轮，采样间隔或断线期间的短暂状态可能被跳过。该模式依赖当前版本的 Codex 接口和共享守护进程，已在 CLI 0.180.0 上核对。

## 可选的 Hooks 路径

1. 本机模式下，Codex 通过 `hooks/relay.cjs` 将事件送到 `127.0.0.1:47431/hook`。桌宠的本机 HTTP 服务同时提供面板和视频文件。浏览器模式用 `npm run web` 启动。
2. 远程 Hooks 模式下，Windows 端为控制面板和事件接收器分别绑定随机回环端口。SSH 将远程主机上的回环端口转发到受限接收器。该端口只接受 `POST /hook` 和 `GET /status`，没有设置、历史、动作和自定义消息接口。远端无需启动 Electron 或浏览器。连接期间仅由一个客户端占用对应的远程端口。

本机服务校验请求的 Host、Origin 与请求头，限制请求大小。端口是本机进程共享的，未提供用户级身份验证。其他本机进程可能读取控制面板或发送模拟事件。请在可信主机使用，实际审批始终回到 Codex 操作。

## Hooks 提醒与标题

Hook 只转发 `phase`、`sid`、`tid`。后两者是会话和轮次标识的截短摘要，不包含聊天内容、路径、命令、工具参数或输出。Hook 不返回审批指令，无法连接时静默跳过。

| 事件 | 表现 |
| --- | --- |
| `PreToolUse` 调用请求输入工具，或 `PermissionRequest` | 黄色气泡和一次等待动作。等待中保留气泡，工具立即返回时至少保留约 3 秒，完成或中断可提前结束 |
| `Stop` | 绿色气泡保留 10 秒，庆祝一次。相同轮次去重 |
| 其余进度 | 只维护任务状态。没有工具气泡，也不强制切换动作 |
| `Interrupt` 和 `SessionEnd` | 清理等待状态，无新提示 |

`sessionTitles` 开启时，[标题查询](../plugins/codex-pet/app/titles.cjs) 按摘要从 `$CODEX_HOME/session_index.jsonl` 末尾最多 2 MiB 里找对应的最新 `thread_name`。未设置时使用用户目录下的 `.codex`。仅取首句，限制为约 12 个中文字符或 24 个半角字符，排除部分路径、网址和疑似凭据。名称本身也可能包含敏感信息。不会用第一条消息、聊天记录或工作目录补齐缺失名称。

远程 Hooks 模式下，启用标题会让 SSH 使用固定的只读 Node.js 查询程序。请求通过标准输入交给程序，每次仅发送一个通过格式校验的会话摘要。输出只含摘要和缩短的对应标题，经过 SSH 回到当前客户端。程序随连接退出，不写入远程文件。远程系统需有 POSIX shell 和 Node.js。如果远端无法运行标题程序，客户端会尝试切换到纯转发。超时或索引缺失则只显示提醒。关闭标题后使用 `ssh -N -T`，不运行查询。SSH 配置不包含密码，不会接受未知主机密钥。

## 配置优先级

优先读取环境变量，再使用安装目录的 `pet.config.json`，最后用默认值。本机窗口的位置和偏好保存在 `.runtime`，离线预览使用浏览器存储。最近八条提示仅保存在内存。

| 环境变量 | 文件字段 | 默认值 |
| --- | --- | --- |
| `CODEX_PET_MODE` | `mode` | `auto` 根据 SSH 别名选择远程只读或本机 Hooks，也可显式设置 `observer` 或 `hooks` |
| `CODEX_PET_SSH_HOST` | `sshHost` | 留空，本机模式 |
| `CODEX_PET_REMOTE_PORT` | `remotePort` | 47431，需对应远端 Hook 目标 |
| `CODEX_PET_TITLES` | `sessionTitles` | 启用，环境变量设 0 关闭、1 启用 |
| `CODEX_PET_PORT` | 无 | 本机服务和 Hook 目标均为 47431 |
| `CODEX_PET_RUNTIME` | 无 | 项目根目录的 `.runtime`，改变时连接文件取其上一级目录 |

调整远端端口时，要让远端 Codex 启动的 Hook 继承相同数值的 `CODEX_PET_PORT`。浏览器单独运行时用 `CODEX_PET_TITLES=0` 关闭标题。

## 播放器

每只桌宠有独立的透明窗口、计时、动作队列和两个视频元素。新视频的第一帧解码完成后切换可见层，再暂停原视频。窗口隐藏时两层都释放。播放失败、透明通道不可用或使用离线预览时，切到 Canvas。视频直接使用打包的本机素材，无需联网生成或下载。

[参考实现](https://github.com/PC2005-cloud/dsh-pet/blob/e80878acfd76699e8af06a20b78b19236d18ef6c/dsh-pet/runtime/electron-helper/sprite/playback.js)使用透明视频和前后台切换。这里的动画由本项目的轨迹、角色素材、整件衣袖的曲线和道具握持位置生成。
