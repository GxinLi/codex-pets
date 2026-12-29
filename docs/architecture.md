# 通信与隐私

## 默认观察整个桌面应用

Windows 启动器只用桌面进程判断何时显示和关闭桌宠。安装包自带的 Electron 运行控制面板、窗口和本地 Node.js 代码。[Codex 远程连接](https://learn.chatgpt.com/docs/remote-connections)由 Codex 自己管理。默认的 `auto` 不启动 SSH 客户端，不读取 SSH 凭据，也不会接管现有 SSH 进程。浏览器服务与桌面版共用[监控入口](../plugins/codex-pet/app/monitor.cjs)，独立 HTML 只有模拟任务。

1. [应用连接](../plugins/codex-pet/app/application.cjs)使用 Windows 命名管道 `\\.\pipe\codex-ipc`，Unix 上使用 `$CODEX_HOME/ipc/ipc.sock`。路径和帧格式可见 [Codex 的 IPC 客户端](https://github.com/openai/codex/blob/main/codex-rs/tui/src/ide_context/ipc.rs)。桌宠用自己的身份初始化，对处理请求的能力查询回复否，仅跟随发现的会话流。不会回答审批、代发输入、启动或恢复任务。
2. [状态处理](../plugins/codex-pet/app/activity.cjs)按主机、主会话和轮次区分并行任务。读取 `thread-stream-state-changed` 快照及增量里的状态、等待标志与请求类型。已完成的首个快照作为基准，后续只有明确的 `completed` 才会庆祝。断线清理等待并重试，版本序号不连续时重新请求跟随。不同远程主机的同名会话可以独立提醒。
3. [本机补充检查](../plugins/codex-pet/app/local.cjs)以只读方式打开 Codex 目录下已有的 `state_5.sqlite` 和 `thread_history_1.sqlite`。每约两秒检查最近 128 个未归档的桌面主会话的最新轮次，过滤久未结束的旧记录。它能发现启动前正在执行的本机任务，没有审批或提问标志。数据库缺失、结构不同或运行时缺少 SQLite 支持时跳过，桌面连接继续工作。

桌面广播可能携带完整对话，包括工具输入输出。程序在本机临时解码，按字段白名单保留标识、生命周期状态和可选短标题，忽略聊天条目。超过 16 MiB 的帧跳过，不拼接内容。桌宠不请求加载完整历史。面板只接收计数、来源类别、动作和提示等信息，不接收主机名、路径或原始标识。敏感环境可选择仅使用 Hooks。

桌面通道和索引属于内部实现。参考[社区对广播协议的记录](https://github.com/ReiSuzunami/CoPets/blob/main/docs/research/codex-app-parasitic-attachment.md)。版本变化、连接前已打开且没有新广播的工作区、超大快照和断线都可能造成漏报。「已连接」只表示本机通信通道就绪，不能说明所有服务器在线。没有可用的远程广播时，请在 Codex 中打开目标对话，或手动选择下面的独立连接。

## 可选的独立 SSH 只读模式

设置 `mode: "observer"` 和 SSH 别名后，保留本机观察，由 [observer.cjs](../plugins/codex-pet/app/observer.cjs) 调用系统 OpenSSH 运行固定的 `codex app-server proxy` 命令。它通过 SSH 标准输入输出承载 WebSocket 帧，直接连接该用户正在运行的 [Codex App Server](https://learn.chatgpt.com/docs/app-server)。连接使用已知主机密钥和免交互登录，明确关闭端口转发。桌宠关闭时终止 SSH 子进程。此模式只从指定的 SSH 主机接收远程状态，避免双重提醒。

客户端初始化后只调用以下三个接口。不会创建、恢复、修改或接管对话，不会回复服务端的审批请求。

1. `thread/loaded/list` 分页取已加载会话。每 1.8 秒左右开始下一轮检查，避免并发堆积。
2. `thread/list` 按 ID 批量取状态和名称，显式传入 `modelProviders: []`，以免漏掉使用非默认模型提供方的主会话。范围仍限于已加载的交互会话，排除子代理。列表可能附带第一条消息预览、工作目录等字段，这些字段会经过 SSH 到达客户端。程序忽略这些字段，不记日志或写入历史。关闭标题只控制显示，协议仍可能返回名称。
3. `thread/turns/list` 使用 `limit: 1`、倒序和 `itemsView: "notLoaded"` 检查最新一轮，不请求消息条目。活跃会话会持续核对。空闲且未变更的会话最多约每 10 秒复查一次。

初次连接以当前状态为基准，保留未处理的等待，跳过旧完成记录。`waitingOnApproval` 和 `waitingOnUserInput` 分别提示审批和回答。只有轮次状态变成 `completed` 才提示完成。失败、中断、仅变为空闲、卸载会话均不会被当作完成。普通文字提问没有专门的等待标记。只检查最新一轮，采样间隔或断线期间的短暂状态可能被跳过。该模式依赖当前版本的 Codex 接口和共享守护进程，已在 CLI 0.180.0 上核对。

## 可选的 Hooks 路径

1. 本机模式下，Codex 通过 `hooks/relay.cjs` 将事件送到 `127.0.0.1:47431/hook`。桌宠的本机 HTTP 服务同时提供面板和视频文件。浏览器模式用 `npm run web` 启动。
2. 设置 `mode: "hooks"` 可关闭桌面通道和数据库检查。填写 SSH 别名后，另建随机回环端口转发远程事件，同时保留本机 Hooks。转发的端口只接受 `POST /hook` 和 `GET /status`，没有设置、历史、动作和自定义消息接口。远端无需启动 Electron 或浏览器。连接期间仅由一个客户端占用对应的远程端口。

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
| `CODEX_PET_MODE` | `mode` | `auto` 同时观察应用内的本地与远程任务。另有 `observer` 和 `hooks` 兼容模式 |
| `CODEX_PET_SSH_HOST` | `sshHost` | 留空，仅在兼容模式下用于独立 SSH 连接 |
| `CODEX_PET_REMOTE_PORT` | `remotePort` | 47431，需对应远端 Hook 目标 |
| `CODEX_PET_TITLES` | `sessionTitles` | 启用，环境变量设 0 关闭、1 启用 |
| `CODEX_PET_PORT` | 无 | 本机服务和 Hook 目标均为 47431 |
| `CODEX_PET_RUNTIME` | 无 | 项目根目录的 `.runtime`，改变时连接文件取其上一级目录 |

调整远端端口时，要让远端 Codex 启动的 Hook 继承相同数值的 `CODEX_PET_PORT`。浏览器单独运行时用 `CODEX_PET_TITLES=0` 关闭标题。

## 播放器

每只桌宠有独立的透明窗口、计时、动作队列和两个视频元素。新视频的第一帧解码完成后，两个视频层用约 200 毫秒平滑过渡，随后释放前一个视频源。窗口隐藏时两层都释放。播放失败、透明通道不可用或使用离线预览时，切到 Canvas。视频直接使用打包的本机素材，无需联网生成或下载。

[参考实现](https://github.com/PC2005-cloud/dsh-pet/blob/e80878acfd76699e8af06a20b78b19236d18ef6c/dsh-pet/runtime/electron-helper/sprite/playback.js)使用透明视频和前后台切换。这里的动画由本项目的轨迹、角色素材、整件衣袖的曲线和道具握持位置生成。
