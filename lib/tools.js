import {
  endOfWeek,
  isDateKey,
  monthOf,
  startOfWeek,
} from './dates.js'
import { recurrenceKey, TaskError } from './task-service.js'

const text = (value) => [{ type: 'text', text: value }]

const TASK_OUTPUT = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    kind: { type: 'string', enum: ['daily', 'weekly', 'monthly'] },
    title: { type: 'string' },
    note: { type: 'string' },
    done: { type: 'boolean' },
    parentId: { type: 'string' },
    date: { type: 'string' },
    weekStart: { type: 'string' },
    month: { type: 'string' },
    startTime: { type: 'string' },
    endTime: { type: 'string' },
    recurrence: {
      type: 'string',
      enum: ['none', 'workdays', 'daily', 'long-workdays', 'long-daily'],
    },
    completedAt: { type: 'string' },
  },
  required: ['id', 'kind', 'title', 'done'],
}

function fail(error) {
  if (error instanceof TaskError) return { ok: false, error: error.message }
  return { ok: false, error: error?.message ?? String(error) }
}

function recurrenceModeOf(task, state) {
  if (task.kind !== 'daily' || task.seriesId === null || !state) return 'none'
  const schedule = state.recurrences.find((item) => item.id === task.seriesId)
  return schedule === undefined ? 'none' : recurrenceKey(schedule)
}

function short(task, state) {
  const out = { id: task.id, kind: task.kind, title: task.title, done: task.done }
  if (task.kind === 'daily') {
    out.date = task.date
    if (task.parentId !== null) out.parentId = task.parentId
    out.recurrence = recurrenceModeOf(task, state)
    if (task.startTime && task.endTime) {
      out.startTime = task.startTime
      out.endTime = task.endTime
    }
  } else if (task.kind === 'weekly') {
    out.weekStart = task.weekStart
    if (task.parentId !== null) out.parentId = task.parentId
  } else out.month = task.month
  if (task.note) out.note = task.note
  return out
}

function scheduleKey(task) {
  if (task.kind === 'weekly') return task.weekStart ?? ''
  if (task.kind === 'monthly') return task.month ?? ''
  return task.date ?? ''
}

function createdAtKey(task) {
  return String(task.createdAt ?? '')
}

function childrenOf(state, parentId) {
  return state.tasks
    .filter((task) => task.parentId === parentId)
    .sort((a, b) => scheduleKey(a).localeCompare(scheduleKey(b))
      || createdAtKey(a).localeCompare(createdAtKey(b)))
}

function viewGoal(state, task) {
  const children = childrenOf(state, task.id)
  const progress = goalProgress(state, task)
  return {
    ...short(task, state),
    progress: { done: progress.done, total: progress.total },
    children: children.map((child) => {
      const item = short(child, state)
      if (child.kind === 'weekly') {
        const sub = goalProgress(state, child)
        item.progress = { done: sub.done, total: sub.total }
      }
      return item
    }),
  }
}

/**
 * Progress counts actual work items. A weekly goal contributes its daily
 * tasks to the month it belongs to; a weekly goal without daily tasks counts
 * as one item so completing it still moves the month forward.
 */
function goalProgress(state, goal) {
  if (goal.kind === 'daily') return { done: goal.done ? 1 : 0, total: 1 }
  const directDaily = state.tasks.filter((item) => item.parentId === goal.id && item.kind === 'daily')
  let done = directDaily.filter((item) => item.done).length
  let total = directDaily.length
  if (goal.kind === 'weekly') return { done, total }
  for (const week of state.tasks.filter((item) => item.parentId === goal.id && item.kind === 'weekly')) {
    const sub = goalProgress(state, week)
    if (sub.total === 0) {
      total += 1
      done += week.done ? 1 : 0
    } else {
      done += sub.done
      total += sub.total
    }
  }
  return { done, total }
}

function formatTaskList(label, tasks) {
  if (tasks.length === 0) return `${label}：无`
  return [
    `${label}：`,
    ...tasks.map((task) => {
      const marker = task.done ? '[x]' : '[ ]'
      const progress = task.progress !== undefined
        ? `（子任务 ${task.progress.done}/${task.progress.total}）`
        : ''
      const parent = task.parentId ? `（父任务 ${task.parentId}）` : ''
      const time = task.startTime && task.endTime ? `  ${task.startTime}–${task.endTime}` : ''
      const recurrence = task.recurrence === 'workdays'
        ? '（工作日循环）'
        : task.recurrence === 'daily'
          ? '（每日循环）'
          : task.recurrence === 'long-workdays'
            ? '（长期工作日循环）'
            : task.recurrence === 'long-daily'
              ? '（长期每日循环）'
              : ''
      return `  ${marker} ${task.title}${time}  [id: ${task.id}]${progress}${parent}${recurrence}`
    }),
  ].join('\n')
}

function formatOverview(value) {
  if (value.ok !== true) return `日常任务操作失败：${value.error ?? '未知原因'}`
  const lines = [
    `日期：${value.date}（所属周从 ${value.weekStart} 开始，月份 ${value.month}）`,
    `每日任务 ${value.totals.dailyDone}/${value.totals.daily} 已完成；周任务 ${value.totals.weeklyDone}/${value.totals.weekly}；月任务 ${value.totals.monthlyDone}/${value.totals.monthly}`,
    '',
    formatTaskList('当天每日任务', value.daily),
    '',
    formatTaskList('本周周任务', value.weekly),
    '',
    formatTaskList('本月月任务', value.monthly),
  ]
  return lines.join('\n')
}

export function createDailyTaskTools(service) {
  return [
    {
      name: 'daily_tasks_list',
      description:
        '查看「日常任务」中某天的每日任务，以及它所属这一周和这一个月的周/月目标与每日子任务进度。'
        + '适合用户问“今天/本周/本月有什么任务”或要你接着拆解任务时调用；返回任务 id、标题、时间段、完成状态和循环方式，后续编辑、完成或删除时使用。',
      parameters: {
        type: 'object',
        properties: {
          date: {
            type: 'string',
            description: '本地日期 YYYY-MM-DD，缺省为今天',
          },
        },
        additionalProperties: false,
      },
      timeoutMs: 5000,
      isConcurrencySafe: () => true,
      output: {
        schema: {
          type: 'object',
          properties: { ok: { type: 'boolean' } },
          required: ['ok'],
          additionalProperties: true,
        },
        render: (_args, value) => text(formatOverview(value)),
      },
      async execute(args = {}) {
        try {
          const date = args.date ?? service.todayKey()
          if (!isDateKey(date)) return { ok: false, error: '日期应为 YYYY-MM-DD' }
          const state = await service.getState()
          const weekStart = startOfWeek(date)
          const weekEnd = endOfWeek(date)
          const month = monthOf(date)
          const daily = state.tasks
            .filter((task) => task.kind === 'daily' && task.date === date)
            .sort((a, b) => Number(a.done) - Number(b.done) || createdAtKey(a).localeCompare(createdAtKey(b)))
          const weekly = state.tasks
            .filter((task) => task.kind === 'weekly' && task.weekStart === weekStart)
            .map((task) => viewGoal(state, task))
          const monthly = state.tasks
            .filter((task) => task.kind === 'monthly' && task.month === month)
            .map((task) => viewGoal(state, task))
          return {
            ok: true,
            date,
            weekStart,
            weekEnd,
            month,
            daily: daily.map((task) => short(task, state)),
            weekly,
            monthly,
            totals: {
              daily: daily.length,
              dailyDone: daily.filter((task) => task.done).length,
              weekly: weekly.length,
              weeklyDone: weekly.filter((task) => task.done).length,
              monthly: monthly.length,
              monthlyDone: monthly.filter((task) => task.done).length,
            },
          }
        } catch (error) {
          return fail(error)
        }
      },
    },

    {
      name: 'daily_tasks_create',
      description:
        '在「日常任务」里新建每日任务，或新建周目标/月目标，或把每日任务关联成周/月目标的子任务。'
        + '新增子任务不会改动已有任务；周/月目标会根据子任务进度自动完成或重新打开。'
        + '用户只说“加个任务”时用 kind=daily。',
      parameters: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: ['daily', 'weekly', 'monthly'],
            description: 'daily 是每日任务（默认），weekly 是周任务，monthly 是月任务',
          },
          title: { type: 'string', description: '任务标题' },
          date: {
            type: 'string',
            description: '本地日期 YYYY-MM-DD。daily 的日期；weekly 的所属周内任意一天（缺省今天）；monthly 的所属月内任意一天（缺省今天）',
          },
          parentId: {
            type: 'string',
            description: 'daily 关联到的周/月目标 id（日期须在该目标范围内）；weekly 关联到的月目标 id（该周须与月份重叠）。月目标不能有 parentId',
          },
          note: { type: 'string', description: '可选备注' },
          startTime: {
            type: 'string',
            description: '仅 daily 使用：开始时间 HH:mm（24 小时制），与 endTime 同时提供',
          },
          endTime: {
            type: 'string',
            description: '仅 daily 使用：结束时间 HH:mm，必须晚于 startTime 且与 startTime 同时提供',
          },
          recurrence: {
            type: 'string',
            enum: ['none', 'workdays', 'daily', 'long-workdays', 'long-daily'],
            description: '仅 daily 使用：none 不循环（默认）；workdays 工作日循环、daily 每日循环，只在设置当周有效、周日 20:00 自动清除（任务须在本周）；long-workdays 长期工作日循环、long-daily 长期每日循环，不会到期，可从今天或以后的日期开始',
          },
        },
        required: ['title'],
        additionalProperties: false,
      },
      timeoutMs: 5000,
      isConcurrencySafe: () => false,
      output: {
        schema: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            task: TASK_OUTPUT,
            error: { type: 'string' },
          },
          required: ['ok'],
          additionalProperties: false,
        },
        render: (_args, value) => {
          if (value.ok !== true) return text(`没有创建成功：${value.error ?? '未知原因'}`)
          const task = value.task
          const where = task.kind === 'daily'
            ? (task.date ?? '')
            : task.kind === 'weekly'
              ? `周 ${task.weekStart ?? ''}`
              : `月 ${task.month ?? ''}`
          const time = task.startTime && task.endTime ? `，${task.startTime}–${task.endTime}` : ''
          const recurrence = task.recurrence === 'workdays'
            ? '，工作日循环'
            : task.recurrence === 'daily'
              ? '，每日循环'
              : task.recurrence === 'long-workdays'
                ? '，长期工作日循环'
                : task.recurrence === 'long-daily'
                  ? '，长期每日循环'
                  : ''
          return text(`已创建：${task.title}（${where}${time}${recurrence}，id: ${task.id}）`)
        },
      },
      async execute(args = {}) {
        try {
          const kind = args.kind ?? 'daily'
          const date = args.date ?? service.todayKey()
          if (!isDateKey(date)) return { ok: false, error: '日期应为 YYYY-MM-DD' }
          const input = { kind, title: args.title, note: args.note }
          if (args.recurrence !== undefined) input.recurrence = args.recurrence
          if (kind === 'daily') {
            input.date = date
            if (args.parentId) input.parentId = args.parentId
            if (args.startTime !== undefined) input.startTime = args.startTime
            if (args.endTime !== undefined) input.endTime = args.endTime
          } else if (kind === 'weekly') {
            input.weekStart = startOfWeek(date)
            if (args.parentId) input.parentId = args.parentId
          } else if (kind === 'monthly') {
            input.month = monthOf(date)
          }
          const result = await service.createTask(input)
          return { ok: true, task: short(result.task, result.state) }
        } catch (error) {
          return fail(error)
        }
      },
    },

    {
      name: 'daily_tasks_update',
      description:
        '编辑「日常任务」里的任务：改标题、备注，或给每日任务设置 / 修改 / 清除时间段和循环方式。'
        + '也可以给周目标调整所属的月目标（parentId 传月目标 id，传 null 取消归属）。'
        + '时段只对每日任务有效，开始与结束要一起提供，结束必须晚于开始。'
        + 'workdays/daily 只在设置当周有效，周日 20:00 自动清除；long-workdays/long-daily 长期有效，不会到期。把循环设为 none 会停止这一组任务的后续循环。',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: '任务 id，可从 daily_tasks_list 获得' },
          title: { type: 'string', description: '新的任务标题；不传则不修改' },
          note: { type: 'string', description: '新的备注；不传则不修改' },
          startTime: {
            type: 'string',
            description: '仅每日任务：新的开始时间 HH:mm；要与 endTime 一起提供。传空字符串会清空整个时间段',
          },
          endTime: {
            type: 'string',
            description: '仅每日任务：新的结束时间 HH:mm；要与 startTime 一起提供。传空字符串会清空整个时间段',
          },
          clearTime: {
            type: 'boolean',
            description: '设为 true 时清除这个每日任务的时间段，忽略 startTime 和 endTime',
          },
          recurrence: {
            type: 'string',
            enum: ['none', 'workdays', 'daily', 'long-workdays', 'long-daily'],
            description: '仅每日任务可用：none 清除并停止整组后续循环；workdays 工作日循环、daily 每日循环仅在设置当周有效（周日 20:00 自动清除）；long-workdays 长期工作日循环、long-daily 长期每日循环，不会到期',
          },
          parentId: {
            description: '仅 weekly 使用：要归入的月目标 id；传 null 或空字符串取消归属。周目标须与该月有重叠日期',
          },
        },
        required: ['id'],
        additionalProperties: false,
      },
      timeoutMs: 5000,
      isConcurrencySafe: () => false,
      output: {
        schema: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            task: TASK_OUTPUT,
            error: { type: 'string' },
          },
          required: ['ok'],
          additionalProperties: false,
        },
        render: (_args, value) => {
          if (value.ok !== true) return text(`没有更新成功：${value.error ?? '未知原因'}`)
          const task = value.task
          const time = task.startTime && task.endTime ? `，时间段 ${task.startTime}–${task.endTime}` : ''
          const recurrence = task.recurrence === 'workdays'
            ? '，工作日循环'
            : task.recurrence === 'daily'
              ? '，每日循环'
              : task.recurrence === 'long-workdays'
                ? '，长期工作日循环'
                : task.recurrence === 'long-daily'
                  ? '，长期每日循环'
                  : ''
          return text(`已更新：${task.title}${time}${recurrence}（id: ${task.id}）`)
        },
      },
      async execute(args = {}) {
        try {
          const patch = {}
          if (args.title !== undefined) patch.title = args.title
          if (args.note !== undefined) patch.note = args.note
          if (args.clearTime === true || args.startTime === '' || args.endTime === '') {
            patch.startTime = null
            patch.endTime = null
          } else {
            if (args.startTime !== undefined) patch.startTime = args.startTime === '' ? null : args.startTime
            if (args.endTime !== undefined) patch.endTime = args.endTime === '' ? null : args.endTime
          }
          if (args.recurrence !== undefined) patch.recurrence = args.recurrence
          if (Object.prototype.hasOwnProperty.call(args, 'parentId')) patch.parentId = args.parentId
          if (Object.keys(patch).length === 0) {
            throw new TaskError('invalid', '请至少提供 title、note、startTime、endTime、clearTime、recurrence 或 parentId 中的一项')
          }
          const result = await service.updateTask(args.id, patch)
          return { ok: true, task: short(result.task, result.state) }
        } catch (error) {
          return fail(error)
        }
      },
    },

    {
      name: 'daily_tasks_complete',
      description:
        '把「日常任务」里的任务标记为完成或重新打开。完成周目标会同时完成它的每日子任务；'
        + '完成月目标会同时完成它下面的周目标及其子任务。完成最后一个子项也会把父目标自动标为完成，'
        + '周目标完成或重新打开时会自动带动所属月目标的状态。',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: '任务 id，可从 daily_tasks_list 获得' },
          done: { type: 'boolean', description: 'true 标为完成，false 重新打开；缺省为 true' },
        },
        required: ['id'],
        additionalProperties: false,
      },
      timeoutMs: 5000,
      isConcurrencySafe: () => false,
      output: {
        schema: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            task: TASK_OUTPUT,
            error: { type: 'string' },
          },
          required: ['ok'],
          additionalProperties: false,
        },
        render: (_args, value) => value.ok !== true
          ? text(`没有更新成功：${value.error ?? '未知原因'}`)
          : text(`${value.task.done ? '已完成' : '已重新打开'}：${value.task.title}（id: ${value.task.id}）`),
      },
      async execute(args = {}) {
        try {
          const result = await service.setDone(args.id, args.done ?? true)
          return { ok: true, task: short(result.task, result.state) }
        } catch (error) {
          return fail(error)
        }
      },
    },

    {
      name: 'daily_tasks_delete',
      description:
        '删除「日常任务」里的任务。删除周目标会同时删除它的所有每日子任务，删除月目标会同时删除它下面的周目标及其每日子任务；'
        + '删除每日循环任务中的任意一条，会停止这一组任务以后的所有循环并清除同组任务的循环标记。'
        + '只在用户明确要求删除时使用，执行前确认标题与 id。',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: '任务 id，可从 daily_tasks_list 获得' },
        },
        required: ['id'],
        additionalProperties: false,
      },
      timeoutMs: 5000,
      isConcurrencySafe: () => false,
      output: {
        schema: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            deletedIds: { type: 'array', items: { type: 'string' } },
            error: { type: 'string' },
          },
          required: ['ok'],
          additionalProperties: false,
        },
        render: (_args, value) => value.ok !== true
          ? text(`没有删除成功：${value.error ?? '未知原因'}`)
          : text(`已删除 ${value.deletedIds.length} 条任务`),
      },
      async execute(args = {}) {
        try {
          const result = await service.deleteTask(args.id)
          return { ok: true, deletedIds: result.deletedIds }
        } catch (error) {
          return fail(error)
        }
      },
    },
  ]
}
