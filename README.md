# ezsession-manager（会话管理）

DeepSeek Harness 会话管理插件：集中查看、筛选、批量归档、批量恢复、批量删除会话，内置回收站，并支持将未归档会话归档后删除。

English: [README_EN.md](./README_EN.md)

## 功能

- 侧边栏固定入口「会话管理」，独立管理页面。
- 多维筛选：归档状态（未归档 / 已归档 / 回收站）、工作区、时间范围（可切换按创建时间或更新时间，支持最近 24 小时 / 7 天 / 30 天与自定义日期）、关键词（标题 + 会话内容）。
- 勾选或一键全选当前筛选结果；支持批量归档、批量取消归档、批量移入回收站、从回收站恢复和永久删除。
- 操作按钮按页面显示：未归档页提供「归档所选」「归档并删除」；已归档页提供「取消归档」「删除已归档」；回收站页提供「恢复所选」「永久删除」。
- 未归档 / 已归档页提供一次性选项「不放入回收站,直接删除」：勾选后「归档并删除」「删除已归档」会跳过回收站直接永久删除，仍需在弹窗中勾选二次确认；退出会话管理页面后该选项自动关闭，不会持久化。
- 删除的会话（包括已归档页删除、归档并删除和 Agent 删除确认）会自动移入回收站，可在回收站中恢复或永久删除。
- 正在运行任务的会话会自动跳过并说明原因；归档与删除前都会检查运行状态。
- 删除前会先通过 DSH 的 Agent 生命周期卸载该会话（停止任务、关闭数据句柄并从运行中的会话列表移除），再移动或删除会话文件；不会留下重新出现在侧边栏的“僵尸会话”。
- 移入回收站和永久删除前都会展示会话清单，并要求勾选二次确认复选框后才能执行；移入回收站时会清理工作区注册 / 归档 / 置顶引用并保留会话文件与投影缓存，永久删除仅会清理回收站中的会话数据，不影响其他附件或导出文件。
- 提供 Agent 工具：`session_manager_list`、`session_manager_archive`、`session_manager_unarchive`、`session_manager_delete`。Agent 删除已归档会话时会在 DSH Web 界面弹出确认框，用户勾选确认后才会移入回收站（超时或取消不改动任何会话）。
- 页面右上角提供中文 / English 切换，仅切换会话管理插件自身的界面语言并记住选择，不会修改 DeepSeek Harness 其他界面的语言。

## 安装

发布到 npm 后可直接安装（仓库地址 https://github.com/zhenxunawa/EzSession-manager）：

```bash
dsh plugin add ezsession-manager
```

本地开发时，在 DSH profile 目录中安装本包并加入 `dsh.profile.bundles`（桌面端的插件管理或以下命令均可）：

```bash
pnpm add link:<path-to>/session-manager
```

```json
{
  "dsh": {
    "profile": {
      "bundles": ["...", "ezsession-manager"]
    }
  }
}
```

## 开发

- `lib/index.js`：Host 端服务、Typert Remote 方法、Agent 工具。
- `lib/client.js`：Web 客户端页面与确认弹层。
- `cordis.patch.yml`：bundle 插入项。

实现说明：DSH 的公开 API 目前没有“删除会话”方法。插件在移动 / 删除会话文件前，会定位并释放 `agentLoop.lifecycle(<sessionId>)` 这个 Cordis effect（即官方 `AgentHandle.dispose()` 释放的生命周期作用域），从而停止 Agent、关闭会话数据并触发 `session/disposed` / `api-session/removed`，让运行的会话列表与左侧边栏同步移除会话。之后才处理磁盘上的会话目录、投影缓存和工作区引用。
