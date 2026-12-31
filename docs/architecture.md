# 通信与隐私

## 联动模式

桌角小队只跟随 Codex。回答问题、批准操作和中断任务都在 Codex 内进行。[连接管理器](../plugins/codex-pet/app/monitor.cjs) 按 `pet.config.json` 的 `mode` 选择来源。

| 模式 | 读取范围 |
| --- | --- |
| `auto`（默认） | Codex 桌面广播中的本机和远程会话，辅以本机索引。不会主动启动 SSH |
| `observer` | 本机广播、本机索引和 `sshHost` 指定的一台主机。屏蔽广播里的远程任务，避免重复提醒 |
| `standalone` | 独立陪伴，关闭监视和真实 Hook 接收 |
| `hooks` | 只接收预先配置的 Hooks。设置 SSH 别名后可转发远端事件 |

源码版执行 `npm run check:codex` 可检查前两种模式，只打印连接和会话数量。检测使用当前配置，不打开窗口或监听端口。看到本机索引表示可读取记录，无法据此确定桌面广播是否在线。

## 本机和 SSH

- [桌面广播](../plugins/codex-pet/app/application.cjs) 使用 Windows 命名管道或 Unix socket。仅订阅状态变化，过滤子任务和内部线程。快照可能经过聊天内容，客户端只提取状态需要的元数据。超过 16 MiB 的快照跳过，增量断档时请求重新同步。
- [本机索引](../plugins/codex-pet/app/local.cjs) 以只读方式打开 `state_5.sqlite`、`thread_history_1.sqlite`，约每 1.5 秒检查最近 128 个未归档的桌面主会话。只查询最新轮次、条目类型和时间，标题可选。没有广播时，自动模式可借助启动前 30 秒内的活动识别已经开始的任务。过期的运行标记和历史完成记录不会触发提醒。
- [SSH 观察器](../plugins/codex-pet/app/observer.cjs) 使用已验证的主机密钥和非交互登录，用 `codex app-server proxy` 连接远端已有的守护进程。禁用端口转发，不安装软件。初始化后只调用下列接口。

| 接口 | 用途 |
| --- | --- |
| `thread/loaded/list` | 分页查询已加载的会话。完成一轮后约 1.8 秒再查 |
| `thread/list` | 跨模型提供方读取名称与状态。约每 30 秒另取最近 20 条未归档记录，补充已卸载的主会话 |
| `thread/turns/list` | 只查已加载会话的最新一轮，`itemsView` 为 `notLoaded`。不请求消息条目或恢复已卸载会话 |

列表响应可能携带名称、目录和预览。程序丢弃目录和预览。面板的会话列表仅含来源、状态及可选的短标题。断开联动即清空列表。内部接口随 Codex 版本变化，断线和采样间隔可能漏掉短暂状态。

## 动作与提醒

思考、编辑、执行命令、整理上下文各有动作。切换工作阶段前保留当前动作的前 62%（最多 5.2 秒），并等待新阶段稳定 0.7 秒。等待审批或回答优先显示黄色气泡。只有明确完成才显示绿色气泡并庆祝一次，中断、失败和卸载不会报喜。最近八条提醒仅保存在内存。

可选 Hooks 只发送阶段和会话、轮次标识的截短摘要。启用标题时，Hook 标题查询读取 `session_index.jsonl` 末尾最多 2 MiB 的名称，远端查询需 Node.js。远端转发只允许 `POST /hook` 和 `GET /status`。隐藏标题时不会启动远端标题查询。

本机服务仅监听 `127.0.0.1`，校验 Host 和 Origin。本机其他程序仍可能读取状态或发送模拟事件。标题可能包含敏感信息，共享屏幕时建议关闭。

## 配置

环境变量优先于 `pet.config.json`。运行时设置与窗口位置单独保存在 `.runtime`。

| 环境变量 | 配置字段 | 默认值 |
| --- | --- | --- |
| `CODEX_PET_MODE` | `mode` | `auto` |
| `CODEX_PET_SSH_HOST` | `sshHost` | 空 |
| `CODEX_PET_TITLES` | `sessionTitles` | 开启，环境变量用 0 关闭 |
| `CODEX_PET_REMOTE_PORT` | `remotePort` | 47431，仅远程 Hooks 使用 |
| `CODEX_PET_PORT` | — | 本机面板和 Hook 接收端口 47431 |
| `CODEX_PET_RUNTIME` | — | 项目根目录下的 `.runtime`，连接配置取上一级目录 |
