---
name: daily-tasks
description: 管理「日常任务」中的每日任务、周目标和月目标。用户提到今天/本周/本月的任务、目标拆解、完成情况、循环任务或可用时段时使用。
---

# 日常任务

使用 `daily_tasks_*` 工具读取和修改本地任务数据。图形界面和这些工具共用同一份 `plan.json`，所以任一入口的修改都会反映到另一入口。

## 工作流程

1. 先调用 `daily_tasks_list` 获取指定日期及其所属周、月的任务和任务 `id`，不要在未确认 `id` 时更新或删除。
2. 新建任务或目标用 `daily_tasks_create`：
   - 每日任务传 `kind: "daily"` 和 `date`；可设置 `startTime` / `endTime` 与 `recurrence`。
   - 周目标传 `kind: "weekly"` 和 `weekStart`。
   - 月目标传 `kind: "monthly"` 和 `month`。
   - 拆解子任务时传 `parentId`，日期必须落在目标所属的周或月内。
3. 修改标题、备注、时间段、循环或父目标用 `daily_tasks_update`；完成或重新打开用 `daily_tasks_complete`。
4. 删除目标会同时删除其子任务；删除循环任务中的任意一条会停止整组循环。执行删除前先向用户确认标题和 `id`。
5. 需要调整工作日/周末可用时段时调用 `daily_tasks_set_capacity`。

## 图形界面

需要让用户直接操作时，调用 `daily_tasks_open` 打开「日常任务」界面。安装插件后，也可以从 Codex 左侧主导航直接进入。

## 约束

- 日期使用本地日历日 `YYYY-MM-DD`，周从周一开始，月份使用 `YYYY-MM`。
- 时间段必须同时提供开始和结束，格式为 24 小时制 `HH:mm`，结束必须晚于开始。
- 不要猜测任务 `id`；不确定时先调用 `daily_tasks_list`。
- 不要覆盖损坏的 `plan.json`；遇到读取错误时告知用户原数据未被覆盖。
