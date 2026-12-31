# Codex Pets · Windows x64

[English](windows.md) · [项目主页](https://github.com/GxinLi/codex-pets)

## 启动和退出

1. 首次使用请核对完整安装包的 SHA-256。安装包未签名。双击安装到新目录，保留 `App`、`CodexPets.exe` 和 `pet.config.json` 在一起。
2. 双击 `App\PetRoom.exe` 手动启动。右键宠物可打开控制面板、全部归位或退出。关闭浏览器面板后宠物仍在桌面上。
3. 需要跟随 Codex 启停时，退出手动运行的桌宠，双击 `CodexPets.exe`，选「否」进入跟随设置，再选「是」添加当前用户的登录快捷方式。选「否」可取消跟随。

## 连接排查

- 在「小队设置」开启联动，展开「Codex 会话」。本机、远程的状态会分别显示。铃铛可查看最近八条提醒。「模拟任务」仅供查看效果。
- 默认 `auto` 使用 Codex 广播和本机索引。只看到本机时，先在 Codex 打开目标会话并点「重新连接」。
- 若没有桌面广播，编辑安装目录里的 `pet.config.json` 并重启。将 `devbox` 换成已验证、支持免交互登录的 SSH 别名。远端须能通过 `codex app-server proxy` 连接正在运行的 Codex。

```json
{ "mode": "observer", "sshHost": "devbox", "sessionTitles": false }
```

标题默认开启，设为 `false` 隐藏。连接只读，审批回到 Codex 处理。轮询可能漏掉短暂状态。关闭联动或设 `mode` 为 `standalone` 即可独立陪伴。

## 备份和卸载

退出后按需备份 `pet.config.json`、`.runtime\settings.json` 和 `.runtime\positions.json`。卸载时先取消跟随并退出，再删除安装目录。仅当曾手动注册 Hooks 插件时，依次执行 `codex plugin remove codex-pets@codex-pets` 和 `codex plugin marketplace remove codex-pets`。

动画参考并改编自 [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet)。大肥鱼素材适用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)，完整署名见安装目录的 `ASSETS.md`。
