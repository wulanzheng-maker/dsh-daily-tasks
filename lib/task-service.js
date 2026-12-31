import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

import {
  addDays,
  endOfWeek,
  isDateInMonth,
  isDateInWeek,
  isDateKey,
  isMonthKey,
  localDateKey,
  monthOf,
  parseDateParts,
  startOfWeek,
} from './dates.js'

export const TITLE_MAX = 160
export const NOTE_MAX = 2000
export const STATE_VERSION = 1
export const SUNDAY_RESET_HOUR = 20
export const CAPACITY_MAX_WINDOWS = 12
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/

/** A validation or state error that is safe to show to a user. */
export class TaskError extends Error {
  constructor(code, message, details) {
    super(message)
    this.name = 'TaskError'
    this.code = code
    if (details !== undefined) this.details = details
  }
}

function nowIso(now) {
  return now().toISOString()
}

function defaultDataDir() {
  const dshHome = process.env.DSH_HOME || path.join(homedir(), '.dsh')
  return path.join(dshHome, 'daily-tasks')
}

function clone(value) {
  return structuredClone(value)
}

function cleanTitle(value) {
  if (typeof value !== 'string') throw new TaskError('invalid', '任务标题不能为空')
  const title = value.replace(/\s+/g, ' ').trim()
  if (title === '') throw new TaskError('invalid', '任务标题不能为空')
  if (title.length > TITLE_MAX) throw new TaskError('invalid', `任务标题不能超过 ${TITLE_MAX} 个字`)
  return title
}

function cleanNote(value) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new TaskError('invalid', '备注必须是文字')
  const note = value.trim()
  if (note.length > NOTE_MAX) throw new TaskError('invalid', `备注不能超过 ${NOTE_MAX} 个字`)
  return note
}

export function isTimeKey(value) {
  return typeof value === 'string' && TIME_RE.test(value)
}

export function timeToMinutes(value) {
  if (!isTimeKey(value)) return null
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function cleanTime(value, label) {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') throw new TaskError('invalid', `${label}应为 HH:mm 格式`)
  const trimmed = value.trim()
  if (trimmed === '') return null
  if (!isTimeKey(trimmed)) throw new TaskError('invalid', `${label}应为 HH:mm（24 小时制）`)
  return trimmed
}

function cleanTimeRange(startValue, endValue) {
  const startTime = cleanTime(startValue, '开始时间')
  const endTime = cleanTime(endValue, '结束时间')
  if ((startTime === null) !== (endTime === null)) {
    throw new TaskError('invalid', '开始时间和结束时间要同时填写')
  }
  if (startTime === null) return { startTime: null, endTime: null }
  if (startTime >= endTime) throw new TaskError('invalid', '结束时间必须晚于开始时间')
  return { startTime, endTime }
}

export const RECURRENCE_MODES = ['none', 'workdays', 'daily', 'long-workdays', 'long-daily']
export const SKIP_KINDS = ['missed', 'dropped']

function cleanRecurrence(value) {
  if (value === undefined || value === null || value === '') return 'none'
  if (!RECURRENCE_MODES.includes(value)) {
    throw new TaskError('invalid', '循环方式只能是 none、workdays、daily、long-workdays 或 long-daily')
  }
  return value
}

function cleanSequential(value) {
  if (value === undefined || value === null) return false
  if (typeof value !== 'boolean') throw new TaskError('invalid', 'sequential 必须是 true 或 false')
  return value
}

const DEFAULT_CAPACITY_WINDOWS = {
  workday: [
    { start: '09:00', end: '12:00' },
    { start: '14:30', end: '18:00' },
    { start: '20:15', end: '23:00' },
  ],
  weekend: [
    { start: '09:00', end: '12:00' },
    { start: '14:00', end: '18:00' },
    { start: '20:15', end: '23:00' },
  ],
}

/** Default available hours: weekdays and weekends each keep their own ranges. */
export function defaultCapacity() {
  return {
    workday: DEFAULT_CAPACITY_WINDOWS.workday.map((window) => ({ ...window })),
    weekend: DEFAULT_CAPACITY_WINDOWS.weekend.map((window) => ({ ...window })),
  }
}

/**
 * Validate and canonicalise available-hour windows. Each group is sorted by
 * start and overlapping or touching windows are merged, so the stored shape
 * is always a list of disjoint ranges.
 */
export function normalizeCapacity(input, { strict = true } = {}) {
  if (input === undefined || input === null) {
    if (!strict) return defaultCapacity()
    throw new TaskError('invalid', '缺少可用时段设置')
  }
  if (typeof input !== 'object' || Array.isArray(input)) {
    throw new TaskError('invalid', '可用时段必须是对象')
  }
  const labels = { workday: '工作日', weekend: '周末' }
  const result = {}
  for (const group of ['workday', 'weekend']) {
    let list = input[group]
    if (list === undefined || list === null) {
      if (strict) throw new TaskError('invalid', `缺少${labels[group]}的可用时段`)
      list = DEFAULT_CAPACITY_WINDOWS[group]
    }
    if (!Array.isArray(list)) throw new TaskError('invalid', `${labels[group]}的可用时段必须是数组`)
    if (list.length > CAPACITY_MAX_WINDOWS) {
      throw new TaskError('invalid', `${labels[group]}最多设置 ${CAPACITY_MAX_WINDOWS} 个时段`)
    }
    const ranges = list.map((item, index) => {
      const where = `${labels[group]}第 ${index + 1} 个时段`
      if (item === null || typeof item !== 'object' || Array.isArray(item)) {
        throw new TaskError('invalid', `${where}不是有效的时段`)
      }
      const start = typeof item.start === 'string' ? item.start.trim() : item.start
      const end = typeof item.end === 'string' ? item.end.trim() : item.end
      if (!isTimeKey(start) || !isTimeKey(end)) {
        throw new TaskError('invalid', `${where}的开始和结束时间应为 HH:mm（24 小时制）`)
      }
      if (timeToMinutes(end) <= timeToMinutes(start)) {
        throw new TaskError('invalid', `${where}的结束时间必须晚于开始时间`)
      }
      return { start, end }
    })
    ranges.sort((a, b) =>
      timeToMinutes(a.start) - timeToMinutes(b.start) || timeToMinutes(a.end) - timeToMinutes(b.end))
    const merged = []
    for (const range of ranges) {
      const last = merged[merged.length - 1]
      if (last !== undefined && timeToMinutes(range.start) <= timeToMinutes(last.end)) {
        if (timeToMinutes(range.end) > timeToMinutes(last.end)) last.end = range.end
      } else {
        merged.push({ ...range })
      }
    }
    result[group] = merged
  }
  return result
}

/** Windows that apply to a calendar date: Saturday and Sunday use `weekend`. */
export function capacityWindowsForDate(capacity, dateKey) {
  const weekday = weekdayOfKey(dateKey)
  const group = weekday === 0 || weekday === 6 ? 'weekend' : 'workday'
  return (capacity?.[group] ?? DEFAULT_CAPACITY_WINDOWS[group]).map((window) => ({ ...window }))
}

/**
 * Scheduled time is the part of each timed daily task that overlaps the
 * available windows of that date. Time outside the windows adds nothing and
 * completed tasks still count, because their time was booked either way.
 */
export function summarizeCapacity(capacity, dateKey, tasks) {
  const windows = capacityWindowsForDate(capacity, dateKey)
  let available = 0
  for (const window of windows) {
    available += timeToMinutes(window.end) - timeToMinutes(window.start)
  }
  let scheduled = 0
  for (const task of tasks) {
    if (task.kind !== 'daily' || task.date !== dateKey || !task.startTime || !task.endTime) continue
    const start = timeToMinutes(task.startTime)
    const end = timeToMinutes(task.endTime)
    if (start === null || end === null || end <= start) continue
    for (const window of windows) {
      const windowStart = timeToMinutes(window.start)
      const windowEnd = timeToMinutes(window.end)
      const overlap = Math.min(end, windowEnd) - Math.max(start, windowStart)
      if (overlap > 0) scheduled += overlap
    }
  }
  return {
    windows,
    available,
    scheduled,
    overflow: Math.max(0, scheduled - available),
    remaining: Math.max(0, available - scheduled),
  }
}

/** Split a public recurrence mode into the stored schedule's frequency + lifetime. */
export function splitRecurrence(value) {
  if (value === 'workdays') return { mode: 'workdays', ongoing: false }
  if (value === 'daily') return { mode: 'daily', ongoing: false }
  if (value === 'long-workdays') return { mode: 'workdays', ongoing: true }
  if (value === 'long-daily') return { mode: 'daily', ongoing: true }
  return null
}

/** Public recurrence key for a stored schedule ('workdays', 'long-daily', ...). */
export function recurrenceKey(schedule) {
  return schedule.ongoing ? `long-${schedule.mode}` : schedule.mode
}

function weekOverlapsMonth(weekStart, month) {
  return monthOf(weekStart) === month || monthOf(addDays(weekStart, 6)) === month
}

function dayDiff(fromDate, toDate) {
  const from = parseDateParts(fromDate)
  const to = parseDateParts(toDate)
  if (from === null || to === null) throw new TaskError('invalid', '日期应为 YYYY-MM-DD')
  return Math.round((Date.UTC(to.year, to.month - 1, to.day) - Date.UTC(from.year, from.month - 1, from.day)) / 86_400_000)
}

function chainCompare(a, b) {
  return (a.order ?? 0) - (b.order ?? 0)
    || String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''))
    || String(a.id).localeCompare(String(b.id))
}

function goalDailyChildren(state, goalId) {
  return state.tasks.filter((item) => item.kind === 'daily' && item.parentId === goalId)
}

function nextOrderFor(state, goalId) {
  let max = 0
  for (const child of goalDailyChildren(state, goalId)) {
    if (typeof child.order === 'number' && child.order > max) max = child.order
  }
  return max + 1
}

/** Give a new step the next position when its parent goal is sequential. */
function allocateOrder(state, parentId) {
  if (parentId === null || parentId === undefined) return null
  const parent = state.tasks.find((item) => item.id === parentId)
  if (parent === undefined || parent.kind === 'daily' || parent.sequential !== true) return null
  return nextOrderFor(state, parentId)
}

/** When a goal becomes sequential, existing daily children keep their date order as step order. */
function assignSequentialOrders(state, goalId) {
  const children = goalDailyChildren(state, goalId).slice().sort((a, b) =>
    String(a.date ?? '').localeCompare(String(b.date ?? ''))
    || String(a.startTime ?? '').localeCompare(String(b.startTime ?? ''))
    || String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? ''))
    || String(a.id).localeCompare(String(b.id)))
  children.forEach((child, index) => {
    child.order = index + 1
  })
}

/** The earlier unfinished step that keeps a sequential task locked, if any. */
function blockingStep(state, task) {
  if (task.kind !== 'daily' || task.parentId === null || task.done || task.skipped) return undefined
  const parent = state.tasks.find((item) => item.id === task.parentId)
  if (parent === undefined || parent.kind === 'daily' || parent.sequential !== true || parent.skipped) return undefined
  return goalDailyChildren(state, parent.id)
    .filter((item) => item.id !== task.id && !item.done && !item.skipped && chainCompare(item, task) < 0)
    .sort(chainCompare)[0]
}

/**
 * After a daily task moves to a new date, keep it in a goal that still covers
 * that date: the same goal first, then another goal of the same month/week,
 * and finally detach when nothing matches.
 */
function resolveParentForDate(state, task, date) {
  if (task.parentId === null || task.parentId === undefined) return null
  const current = state.tasks.find((item) => item.id === task.parentId)
  if (current === undefined || current.kind === 'daily' || current.skipped) return null
  if (current.kind === 'weekly') {
    if (isDateInWeek(date, current.weekStart)) return current.id
    const weekStart = startOfWeek(date)
    const candidates = state.tasks.filter((item) =>
      item.kind === 'weekly' && !item.skipped && item.weekStart === weekStart)
    if (candidates.length > 0) {
      const preferred = current.parentId === null
        ? candidates.find((item) => item.parentId === null)
        : candidates.find((item) => item.parentId === current.parentId)
      return (preferred ?? candidates[0]).id
    }
    if (current.parentId !== null) {
      const monthly = state.tasks.find((item) => item.id === current.parentId)
      if (monthly !== undefined && monthly.kind === 'monthly' && !monthly.skipped && isDateInMonth(date, monthly.month)) {
        return monthly.id
      }
    }
    return null
  }
  if (isDateInMonth(date, current.month)) return current.id
  const monthly = state.tasks.filter((item) =>
    item.kind === 'monthly' && !item.skipped && item.month === monthOf(date))
  return monthly.length > 0 ? monthly[0].id : null
}

function markSkipped(task, kind, stamp) {
  task.skipped = true
  task.skipKind = kind
  task.skippedAt = stamp
  task.updatedAt = stamp
}

function clearSkipped(task) {
  if (task.skipped) {
    task.skipped = false
    task.skipKind = null
    task.skippedAt = null
  }
}

function cleanId(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TaskError('invalid', '缺少任务 id')
  }
  return value
}

function ensureStateShape(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new TaskError('corrupt', '任务数据不是有效的对象')
  }
  if (raw.version !== STATE_VERSION) {
    throw new TaskError('corrupt', `不支持的任务数据版本：${String(raw.version)}`)
  }
  if (!Array.isArray(raw.tasks)) throw new TaskError('corrupt', '任务数据里的 tasks 不是数组')
  if (raw.recurrences !== undefined && !Array.isArray(raw.recurrences)) {
    throw new TaskError('corrupt', '任务数据里的 recurrences 不是数组')
  }

  const recurrenceIds = new Set()
  const recurrences = []
  for (let index = 0; index < (raw.recurrences ?? []).length; index += 1) {
    const recurrence = raw.recurrences[index]
    const where = `第 ${index + 1} 条循环`
    if (recurrence === null || typeof recurrence !== 'object' || Array.isArray(recurrence)) {
      throw new TaskError('corrupt', `${where}不是对象`)
    }
    if (typeof recurrence.id !== 'string' || recurrence.id === '') {
      throw new TaskError('corrupt', `${where}缺少 id`)
    }
    if (recurrenceIds.has(recurrence.id)) {
      throw new TaskError('corrupt', `循环 id 重复：${recurrence.id}`)
    }
    recurrenceIds.add(recurrence.id)
    if (recurrence.mode !== 'workdays' && recurrence.mode !== 'daily') {
      throw new TaskError('corrupt', `${where}的 mode 无效`)
    }
    if (!isDateKey(recurrence.weekStart) || startOfWeek(recurrence.weekStart) !== recurrence.weekStart) {
      throw new TaskError('corrupt', `${where}的周起始日无效`)
    }
    if (!isDateKey(recurrence.startDate)) throw new TaskError('corrupt', `${where}的开始日期无效`)
    if (recurrence.createdAt !== undefined && typeof recurrence.createdAt !== 'string') {
      throw new TaskError('corrupt', `${where}的 createdAt 无效`)
    }
    if (recurrence.updatedAt !== undefined && typeof recurrence.updatedAt !== 'string') {
      throw new TaskError('corrupt', `${where}的 updatedAt 无效`)
    }
    if (recurrence.ongoing !== undefined && typeof recurrence.ongoing !== 'boolean') {
      throw new TaskError('corrupt', `${where}的 ongoing 无效`)
    }
    recurrences.push({
      id: recurrence.id,
      mode: recurrence.mode,
      weekStart: recurrence.weekStart,
      startDate: recurrence.startDate,
      ongoing: recurrence.ongoing === true,
      createdAt: recurrence.createdAt ?? '',
      updatedAt: recurrence.updatedAt ?? '',
    })
  }

  const ids = new Set()
  for (let index = 0; index < raw.tasks.length; index += 1) {
    const task = raw.tasks[index]
    const where = `第 ${index + 1} 条任务`
    if (task === null || typeof task !== 'object' || Array.isArray(task)) {
      throw new TaskError('corrupt', `${where}不是对象`)
    }
    if (typeof task.id !== 'string' || task.id === '') throw new TaskError('corrupt', `${where}缺少 id`)
    if (ids.has(task.id)) throw new TaskError('corrupt', `任务 id 重复：${task.id}`)
    ids.add(task.id)
    if (task.kind !== 'daily' && task.kind !== 'weekly' && task.kind !== 'monthly') {
      throw new TaskError('corrupt', `${where}的 kind 无效`)
    }
    if (typeof task.title !== 'string' || task.title.trim() === '') {
      throw new TaskError('corrupt', `${where}缺少标题`)
    }
    if (typeof task.done !== 'boolean') throw new TaskError('corrupt', `${where}的 done 不是布尔值`)
    if (task.note !== undefined && typeof task.note !== 'string') {
      throw new TaskError('corrupt', `${where}的 note 无效`)
    }
    if (task.skipped !== undefined && typeof task.skipped !== 'boolean') {
      throw new TaskError('corrupt', `${where}的 skipped 无效`)
    }
    if (task.skipKind !== undefined && task.skipKind !== null && !SKIP_KINDS.includes(task.skipKind)) {
      throw new TaskError('corrupt', `${where}的 skipKind 无效`)
    }
    if (task.skippedAt !== undefined && task.skippedAt !== null && typeof task.skippedAt !== 'string') {
      throw new TaskError('corrupt', `${where}的 skippedAt 无效`)
    }
    if (task.kind === 'daily') {
      if (!isDateKey(task.date)) throw new TaskError('corrupt', `${where}的日期无效`)
      if (task.parentId !== null && task.parentId !== undefined && typeof task.parentId !== 'string') {
        throw new TaskError('corrupt', `${where}的 parentId 无效`)
      }
      if (task.seriesId !== null && task.seriesId !== undefined && typeof task.seriesId !== 'string') {
        throw new TaskError('corrupt', `${where}的 seriesId 无效`)
      }
      if (task.parentId !== null && task.parentId !== undefined && typeof task.parentId !== 'string') {
        throw new TaskError('corrupt', `${where}的 parentId 无效`)
      }
      let range
      try {
        range = cleanTimeRange(task.startTime ?? null, task.endTime ?? null)
      } catch (error) {
        throw new TaskError('corrupt', `${where}的时间段无效：${error?.message ?? error}`)
      }
      task.startTime = range.startTime
      task.endTime = range.endTime
      if (task.originalDate !== undefined && task.originalDate !== null && !isDateKey(task.originalDate)) {
        throw new TaskError('corrupt', `${where}的 originalDate 无效`)
      }
      if (task.deferredCount !== undefined && task.deferredCount !== null &&
        (!Number.isInteger(task.deferredCount) || task.deferredCount < 0)) {
        throw new TaskError('corrupt', `${where}的 deferredCount 无效`)
      }
      if (task.order !== undefined && task.order !== null &&
        (typeof task.order !== 'number' || !Number.isFinite(task.order))) {
        throw new TaskError('corrupt', `${where}的 order 无效`)
      }
    } else {
      if (task.startTime != null || task.endTime != null) {
        throw new TaskError('corrupt', `${where}不是每日任务，不能带时间段`)
      }
      if (task.seriesId != null) {
        throw new TaskError('corrupt', `${where}不是每日任务，不能带循环`)
      }
      if (task.sequential !== undefined && typeof task.sequential !== 'boolean') {
        throw new TaskError('corrupt', `${where}的 sequential 无效`)
      }
      if (task.kind === 'weekly') {
        if (!isDateKey(task.weekStart) || startOfWeek(task.weekStart) !== task.weekStart) {
          throw new TaskError('corrupt', `${where}的周起始日无效`)
        }
        if (task.parentId !== null && task.parentId !== undefined && typeof task.parentId !== 'string') {
          throw new TaskError('corrupt', `${where}的 parentId 无效`)
        }
      } else if (!isMonthKey(task.month)) {
        throw new TaskError('corrupt', `${where}的月份无效`)
      } else if (task.parentId !== null && task.parentId !== undefined) {
        throw new TaskError('corrupt', `${where}是月目标，不能带 parentId`)
      }
    }
  }

  // Parent references are validated after all tasks are known, so order is not important.
  const byId = new Map(raw.tasks.map((task) => [task.id, task]))
  for (const task of raw.tasks) {
    if (task.kind === 'daily' && task.seriesId !== null && task.seriesId !== undefined && !recurrenceIds.has(task.seriesId)) {
      throw new TaskError('corrupt', `任务引用了不存在的循环：${task.seriesId}`)
    }
    if (task.parentId === null || task.parentId === undefined) continue
    const parent = byId.get(task.parentId)
    if (parent === undefined) throw new TaskError('corrupt', `子任务引用了不存在的父任务：${task.parentId}`)
    if (task.kind === 'weekly') {
      if (parent.kind !== 'monthly') {
        throw new TaskError('corrupt', `周目标只能归入月目标：${task.id}`)
      }
      if (!weekOverlapsMonth(task.weekStart, parent.month)) {
        throw new TaskError('corrupt', `周目标与所属月目标的时间范围不重叠：${task.id}`)
      }
      continue
    }
    if (parent.kind === 'weekly' && !isDateInWeek(task.date, parent.weekStart)) {
      throw new TaskError('corrupt', `子任务日期不在周任务范围内：${task.id}`)
    }
    if (parent.kind === 'monthly' && !isDateInMonth(task.date, parent.month)) {
      throw new TaskError('corrupt', `子任务日期不在月任务范围内：${task.id}`)
    }
    if (parent.kind !== 'weekly' && parent.kind !== 'monthly') {
      throw new TaskError('corrupt', `子任务引用的父任务类型无效：${task.parentId}`)
    }
  }

  let capacity
  try {
    if (raw.settings !== undefined && raw.settings !== null &&
      (typeof raw.settings !== 'object' || Array.isArray(raw.settings))) {
      throw new TaskError('invalid', 'settings 不是对象')
    }
    capacity = normalizeCapacity(raw.settings?.capacity, { strict: false })
  } catch (error) {
    throw new TaskError('corrupt', `任务数据里的可用时段无效：${error?.message ?? error}`)
  }

  return {
    version: STATE_VERSION,
    settings: { capacity },
    recurrences,
    tasks: raw.tasks.map((task) => ({
      ...task,
      note: task.note ?? '',
      parentId: task.parentId ?? null,
      completedAt: task.completedAt ?? null,
      startTime: task.startTime ?? null,
      endTime: task.endTime ?? null,
      seriesId: task.kind === 'daily' ? (task.seriesId ?? null) : null,
      skipped: task.skipped ?? false,
      skipKind: task.skipped ? (task.skipKind ?? 'dropped') : null,
      skippedAt: task.skipped ? (task.skippedAt ?? null) : null,
      ...(task.kind === 'daily'
        ? {
            originalDate: task.originalDate ?? null,
            deferredCount: task.deferredCount ?? 0,
            order: task.order ?? null,
          }
        : { sequential: task.sequential ?? false }),
    })),
  }
}

function weekdayOfKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

/**
 * Weekly recurrence (workdays / daily) belongs to the current week, so it can
 * only start on a task in that week while the window is open. Long-term
 * recurrence (long-workdays / long-daily) has no window and never expires.
 */
function assertCanStartRecurrence(task, now, ongoing) {
  if (ongoing) return
  const todayKey = localDateKey(now)
  if (startOfWeek(task.date) !== startOfWeek(todayKey)) {
    throw new TaskError('recurrence-outside-week', '本周循环只能设在本周的任务上；长期循环可以设在今天及以后的任务上')
  }
  if (weekdayOfKey(todayKey) === 0 && now.getHours() * 60 + now.getMinutes() >= SUNDAY_RESET_HOUR * 60) {
    throw new TaskError('recurrence-window-closed', '本周循环时段已结束，请周一重新设置；也可以选择长期循环')
  }
}

/** Long-term recurrence can only start today or later, never on a past task. */
function assertCanStartOngoing(task, now) {
  if (task.date < localDateKey(now)) {
    throw new TaskError('recurrence-past', '长期循环不能设在过去日期的任务上，请选今天或以后的任务')
  }
}

function nextRecurrenceDate(dateKey, mode) {
  let next = addDays(dateKey, 1)
  if (mode === 'workdays') {
    while (weekdayOfKey(next) === 0 || weekdayOfKey(next) === 6) next = addDays(next, 1)
  }
  return next
}

function attachSeries(state, task, mode, todayKey, stamp, nextId, ongoing = false) {
  const schedule = {
    id: `series_${nextId()}`,
    mode,
    ongoing,
    weekStart: startOfWeek(todayKey),
    startDate: task.date >= todayKey ? task.date : todayKey,
    createdAt: stamp,
    updatedAt: stamp,
  }
  state.recurrences.push(schedule)
  task.seriesId = schedule.id
  task.updatedAt = stamp
  return schedule
}

function stopSeries(state, seriesId) {
  state.recurrences = state.recurrences.filter((item) => item.id !== seriesId)
  for (const task of state.tasks) {
    if (task.seriesId === seriesId) task.seriesId = null
  }
}

/**
 * Apply the automatic rules before any read or write:
 *  - A weekly recurrence belongs to the week in which it was set. At Sunday
 *    20:00 local time that schedule has ended and every task loses its
 *    recurrence. Next Monday the user can set a fresh one.
 *  - A long-term recurrence never expires and keeps materialising dates.
 *  - Scheduled dates up to today are materialised regardless of whether
 *    earlier occurrences were completed. Future dates are not created until
 *    their day arrives.
 *  - A recurring occurrence that is still unfinished after its own day is
 *    marked as missed and excluded from goal progress, so a missed day never
 *    piles up. One-off tasks are left overdue until the user reschedules or
 *    drops them.
 */
function reconcileAutomatic(state, now, stamp, newId) {
  let changed = false
  const todayKey = localDateKey(now)
  const currentWeekStart = startOfWeek(todayKey)
  const sundayEvening = weekdayOfKey(todayKey) === 0 &&
    now.getHours() * 60 + now.getMinutes() >= SUNDAY_RESET_HOUR * 60
  const expired = new Set(
    state.recurrences
      .filter((item) => !item.ongoing &&
        (item.weekStart < currentWeekStart || (sundayEvening && item.weekStart === currentWeekStart)))
      .map((item) => item.id),
  )

  for (const schedule of [...state.recurrences]) {
    if (!schedule.ongoing && schedule.weekStart > currentWeekStart) continue
    const series = state.tasks.filter((task) => task.kind === 'daily' && task.seriesId === schedule.id)
    if (series.length === 0) {
      state.recurrences = state.recurrences.filter((item) => item.id !== schedule.id)
      changed = true
      continue
    }

    let template = series[0]
    for (const task of series) {
      if (
        task.date > template.date ||
        (task.date === template.date && String(task.createdAt).localeCompare(String(template.createdAt)) > 0)
      ) {
        template = task
      }
    }

    let cursor = template.date > schedule.startDate ? template.date : schedule.startDate
    const weekEnd = endOfWeek(schedule.weekStart)
    // An active series stops at today. A long-term series does too, no matter
    // how many weeks it has been running. An expired weekly one fills the
    // remaining dates of its own week before its recurrence marker is removed.
    const targetEnd = schedule.ongoing
      ? todayKey
      : schedule.weekStart === currentWeekStart
        ? (todayKey < weekEnd ? todayKey : weekEnd)
        : weekEnd
    let added = false
    while (true) {
      const nextDate = nextRecurrenceDate(cursor, schedule.mode)
      if (nextDate > targetEnd) break

      const parent = template.parentId === null
        ? undefined
        : state.tasks.find((task) => task.id === template.parentId)
      let parentId = null
      if (parent !== undefined) {
        if (parent.kind === 'weekly') {
          if (isDateInWeek(nextDate, parent.weekStart)) parentId = parent.id
          else if (parent.parentId !== null) {
            // The week is over but the weekly goal belongs to a month that
            // still contains this date: keep the series in the monthly goal.
            const monthly = state.tasks.find((task) => task.id === parent.parentId)
            if (monthly !== undefined && monthly.kind === 'monthly' && isDateInMonth(nextDate, monthly.month)) {
              parentId = monthly.id
            }
          }
        } else if (parent.kind === 'monthly' && isDateInMonth(nextDate, parent.month)) {
          parentId = parent.id
        }
      }

      const copy = {
        ...template,
        id: newId(),
        date: nextDate,
        parentId,
        done: false,
        completedAt: null,
        createdAt: stamp,
        updatedAt: stamp,
        seriesId: schedule.id,
        skipped: false,
        skipKind: null,
        skippedAt: null,
        originalDate: null,
        deferredCount: 0,
        order: allocateOrder(state, parentId),
      }
      state.tasks.push(copy)
      if (parentId !== null) syncParent(state, parentId, stamp)
      template = copy
      cursor = nextDate
      added = true
      changed = true
    }
    if (added) schedule.updatedAt = stamp
  }

  // Recurring occurrences become "missed" once their own day is over. This
  // runs after materialising so a newly reachable past occurrence is covered
  // in the same pass; today's occurrence stays open until the day ends.
  const missedParents = new Set()
  for (const task of state.tasks) {
    if (task.kind !== 'daily' || task.seriesId === null || task.done || task.skipped) continue
    if (task.date >= todayKey) continue
    markSkipped(task, 'missed', stamp)
    if (task.parentId !== null) missedParents.add(task.parentId)
    changed = true
  }
  for (const parentId of missedParents) syncParent(state, parentId, stamp)

  if (expired.size > 0) {
    state.recurrences = state.recurrences.filter((item) => !expired.has(item.id))
    const expiredParents = new Set()
    for (const task of state.tasks) {
      if (task.seriesId !== null && expired.has(task.seriesId)) {
        if (task.kind === 'daily' && !task.done && !task.skipped && task.date < todayKey) {
          markSkipped(task, 'missed', stamp)
          if (task.parentId !== null) expiredParents.add(task.parentId)
        }
        task.seriesId = null
      }
    }
    for (const parentId of expiredParents) syncParent(state, parentId, stamp)
    changed = true
  }
  return changed
}

export class TaskService {
  constructor(options = {}) {
    this.dataDir = options.dataDir || defaultDataDir()
    this.filePath = path.join(this.dataDir, 'plan.json')
    this.now = typeof options.now === 'function' ? options.now : () => new Date()
    this.newId = typeof options.newId === 'function'
      ? options.newId
      : () => `task_${randomUUID()}`
    this._state = null
    this._loading = null
    this._queue = Promise.resolve()
  }

  todayKey() {
    return localDateKey(this.now())
  }

  _enqueue(work) {
    const next = this._queue.then(work, work)
    this._queue = next.then(() => undefined, () => undefined)
    return next
  }

  async _ensureLoaded() {
    if (this._state !== null) return this._state
    if (this._loading === null) {
      this._loading = (async () => {
        let text
        try {
          text = await readFile(this.filePath, 'utf8')
        } catch (error) {
          if (error?.code === 'ENOENT') {
            return { version: STATE_VERSION, settings: { capacity: defaultCapacity() }, recurrences: [], tasks: [] }
          }
          throw error
        }
        let raw
        try {
          raw = JSON.parse(text)
        } catch (error) {
          throw new TaskError('corrupt', `任务文件不是合法 JSON：${error?.message ?? error}`)
        }
        return ensureStateShape(raw)
      })()
        .then((state) => {
          this._state = state
          return state
        })
        .finally(() => {
          this._loading = null
        })
    }
    return this._loading
  }

  async _write(state) {
    await mkdir(this.dataDir, { recursive: true })
    const temp = `${this.filePath}.${process.pid}.${randomUUID()}.tmp`
    const payload = `${JSON.stringify(state, null, 2)}\n`
    try {
      await writeFile(temp, payload, 'utf8')
      await rename(temp, this.filePath)
    } catch (error) {
      await unlink(temp).catch(() => {})
      throw error
    }
  }

  async _read() {
    return this._ensureLoaded()
  }

  async _transact(mutator) {
    return this._enqueue(async () => {
      const current = await this._read()
      const draft = clone(current)
      const now = this.now()
      const stamp = now.toISOString()
      reconcileAutomatic(draft, now, stamp, () => this.newId())
      const result = await mutator(draft, stamp)
      const next = ensureStateShape(draft)
      await this._write(next)
      this._state = next
      return { ...result, state: clone(next) }
    })
  }

  async getState() {
    const state = await this._enqueue(async () => {
      const current = await this._read()
      const draft = clone(current)
      const now = this.now()
      const stamp = now.toISOString()
      const changed = reconcileAutomatic(draft, now, stamp, () => this.newId())
      if (changed) {
        const next = ensureStateShape(draft)
        await this._write(next)
        this._state = next
      }
      return this._state
    })
    return clone(state)
  }

  /** Replace the available-hour windows; returns the canonicalised settings. */
  async updateCapacity(input) {
    const capacity = normalizeCapacity(input)
    return this._transact((state) => {
      state.settings = { ...(state.settings ?? {}), capacity }
      return { capacity: clone(capacity) }
    })
  }

  async createTask(input = {}) {
    return this._transact((state, stamp) => {
      const kind = input.kind ?? 'daily'
      if (kind !== 'daily' && kind !== 'weekly' && kind !== 'monthly') {
        throw new TaskError('invalid', '任务类型只能是 daily、weekly 或 monthly')
      }
      const title = cleanTitle(input.title)
      const note = cleanNote(input.note)
      const recurrence = cleanRecurrence(input.recurrence)
      if (kind !== 'daily' && recurrence !== 'none') {
        throw new TaskError('invalid', '只有每日任务可以设置循环')
      }
      const base = {
        id: this.newId(),
        kind,
        title,
        note,
        done: false,
        parentId: null,
        createdAt: stamp,
        updatedAt: stamp,
        completedAt: null,
        startTime: null,
        endTime: null,
        seriesId: null,
        skipped: false,
        skipKind: null,
        skippedAt: null,
      }

      let task
      if (kind === 'daily') {
        const date = input.date ?? this.todayKey()
        if (!isDateKey(date)) throw new TaskError('invalid', '每日任务的日期应为 YYYY-MM-DD')
        const timeRange = cleanTimeRange(input.startTime, input.endTime)
        let parentId = typeof input.parentId === 'string' && input.parentId.trim() !== ''
          ? input.parentId.trim()
          : null
        let parent = null
        if (parentId !== null) {
          parent = state.tasks.find((item) => item.id === parentId)
          if (parent === undefined) throw new TaskError('not-found', `找不到要关联的周/月任务：${parentId}`)
          if (parent.kind === 'weekly') {
            if (!isDateInWeek(date, parent.weekStart)) {
              throw new TaskError('invalid', '子任务日期不在这个周任务的时间范围内')
            }
          } else if (parent.kind === 'monthly') {
            if (!isDateInMonth(date, parent.month)) {
              throw new TaskError('invalid', '子任务日期不在这个月任务的时间范围内')
            }
          } else {
            throw new TaskError('invalid', '每日任务只能关联到周任务或月任务')
          }
        }
        task = {
          ...base,
          date,
          parentId,
          ...timeRange,
          originalDate: null,
          deferredCount: 0,
          order: parent !== null && parent.sequential === true ? nextOrderFor(state, parentId) : null,
        }
        if (parent !== null && parent.done) {
          // A finished goal that gets a new, unfinished child is active again.
          parent.done = false
          parent.completedAt = null
          parent.updatedAt = stamp
        }
      } else if (kind === 'weekly') {
        if (input.startTime != null || input.endTime != null) {
          throw new TaskError('invalid', '只有每日任务可以设置开始和结束时间')
        }
        const weekStart = input.weekStart ?? startOfWeek(this.todayKey())
        if (!isDateKey(weekStart) || startOfWeek(weekStart) !== weekStart) {
          throw new TaskError('invalid', '周任务的 weekStart 应是所在周的周一（YYYY-MM-DD）')
        }
        let parentId = typeof input.parentId === 'string' && input.parentId.trim() !== ''
          ? input.parentId.trim()
          : null
        let parent = null
        if (parentId !== null) {
          parent = state.tasks.find((item) => item.id === parentId)
          if (parent === undefined) throw new TaskError('not-found', `找不到要关联的月任务：${parentId}`)
          if (parent.kind !== 'monthly') throw new TaskError('invalid', '周目标只能归入月目标')
          if (!weekOverlapsMonth(weekStart, parent.month)) {
            throw new TaskError('invalid', '周目标与月目标的时间范围不重叠')
          }
        }
        task = { ...base, weekStart, parentId, sequential: cleanSequential(input.sequential) }
        if (parent !== null && parent.done) {
          parent.done = false
          parent.completedAt = null
          parent.updatedAt = stamp
        }
      } else {
        if (input.startTime != null || input.endTime != null) {
          throw new TaskError('invalid', '只有每日任务可以设置开始和结束时间')
        }
        if (input.parentId !== undefined && input.parentId !== null && input.parentId !== '') {
          throw new TaskError('invalid', '月任务不能作为子任务关联到其他任务')
        }
        const month = input.month ?? this.todayKey().slice(0, 7)
        if (!isMonthKey(month)) throw new TaskError('invalid', '月任务的月份应为 YYYY-MM')
        task = { ...base, month, sequential: cleanSequential(input.sequential) }
      }

      if (state.tasks.some((item) => item.id === task.id)) {
        throw new TaskError('conflict', '新任务 id 与已有任务重复，请重试')
      }
      state.tasks.push(task)
      if (kind === 'daily' && recurrence !== 'none') {
        const schedule = splitRecurrence(recurrence)
        assertCanStartRecurrence(task, this.now(), schedule.ongoing)
        if (schedule.ongoing) assertCanStartOngoing(task, this.now())
        attachSeries(state, task, schedule.mode, this.todayKey(), stamp, () => this.newId(), schedule.ongoing)
      }
      return { task: clone(task) }
    })
  }

  async updateTask(id, patch = {}) {
    const taskId = cleanId(id)
    return this._transact((state, stamp) => {
      const task = state.tasks.find((item) => item.id === taskId)
      if (task === undefined) throw new TaskError('not-found', '找不到这条任务')
      const next = { ...patch }
      let sequential
      if (Object.prototype.hasOwnProperty.call(next, 'sequential')) {
        if (task.kind === 'daily') throw new TaskError('invalid', '只有周/月目标可以设置顺序执行')
        sequential = cleanSequential(next.sequential)
      }
      delete next.kind
      delete next.date
      delete next.weekStart
      delete next.month
      delete next.done
      delete next.sequential
      if (next.title !== undefined) task.title = cleanTitle(next.title)
      if (next.note !== undefined) task.note = cleanNote(next.note)
      if (sequential !== undefined && task.sequential !== sequential) {
        task.sequential = sequential
        if (sequential) assignSequentialOrders(state, task.id)
      }
      if (Object.prototype.hasOwnProperty.call(next, 'parentId')) {
        if (task.kind !== 'weekly') throw new TaskError('invalid', '只有周目标可以调整所属的月目标')
        const parentId = typeof next.parentId === 'string' && next.parentId.trim() !== ''
          ? next.parentId.trim()
          : null
        let parent = null
        if (parentId !== null) {
          parent = state.tasks.find((item) => item.id === parentId)
          if (parent === undefined) throw new TaskError('not-found', `找不到要关联的月任务：${parentId}`)
          if (parent.kind !== 'monthly') throw new TaskError('invalid', '周目标只能归入月目标')
          if (parentId === task.id) throw new TaskError('invalid', '不能把任务关联到自己')
          if (!weekOverlapsMonth(task.weekStart, parent.month)) {
            throw new TaskError('invalid', '周目标与月目标的时间范围不重叠')
          }
        }
        const oldParentId = task.parentId
        if (oldParentId !== parentId) {
          task.parentId = parentId
          if (parent !== null && parent.done) {
            // A reopened month becomes active again when a weekly goal moves in.
            parent.done = false
            parent.completedAt = null
            parent.updatedAt = stamp
          }
          if (oldParentId !== null) syncParent(state, oldParentId, stamp)
          if (parent !== null) syncParent(state, parentId, stamp)
        }
      }
      if (Object.prototype.hasOwnProperty.call(next, 'startTime') || Object.prototype.hasOwnProperty.call(next, 'endTime')) {
        if (task.kind !== 'daily') throw new TaskError('invalid', '只有每日任务可以设置开始和结束时间')
        const range = cleanTimeRange(
          Object.prototype.hasOwnProperty.call(next, 'startTime') ? next.startTime : task.startTime,
          Object.prototype.hasOwnProperty.call(next, 'endTime') ? next.endTime : task.endTime,
        )
        task.startTime = range.startTime
        task.endTime = range.endTime
      }
      if (Object.prototype.hasOwnProperty.call(next, 'recurrence')) {
        if (task.kind !== 'daily') throw new TaskError('invalid', '只有每日任务可以设置循环')
        const mode = cleanRecurrence(next.recurrence)
        const existing = task.seriesId === null
          ? undefined
          : state.recurrences.find((item) => item.id === task.seriesId)
        if (mode === 'none') {
          if (task.seriesId !== null) stopSeries(state, task.seriesId)
        } else {
          const schedule = splitRecurrence(mode)
          if (existing !== undefined) {
            if (existing.ongoing && !schedule.ongoing) {
              // A long-term series may have begun weeks ago. Going back to a
              // weekly one starts a fresh series anchored to the current week.
              assertCanStartRecurrence(task, this.now(), false)
              stopSeries(state, existing.id)
              attachSeries(state, task, schedule.mode, this.todayKey(), stamp, () => this.newId(), false)
            } else {
              if (!existing.ongoing && schedule.ongoing) assertCanStartOngoing(task, this.now())
              if (existing.mode !== schedule.mode || existing.ongoing !== schedule.ongoing) {
                existing.mode = schedule.mode
                existing.ongoing = schedule.ongoing
                existing.updatedAt = stamp
              }
            }
          } else {
            assertCanStartRecurrence(task, this.now(), schedule.ongoing)
            if (schedule.ongoing) assertCanStartOngoing(task, this.now())
            attachSeries(
              state, task, schedule.mode, this.todayKey(), stamp, () => this.newId(), schedule.ongoing,
            )
          }
        }
      }
      task.updatedAt = stamp
      return { task: clone(task) }
    })
  }

  async setDone(id, done) {
    const taskId = cleanId(id)
    if (typeof done !== 'boolean') throw new TaskError('invalid', 'done 必须是 true 或 false')
    return this._transact((state, stamp) => {
      const task = state.tasks.find((item) => item.id === taskId)
      if (task === undefined) throw new TaskError('not-found', '找不到这条任务')

      if (done && task.kind === 'daily') {
        const blocker = blockingStep(state, task)
        if (blocker !== undefined) {
          throw new TaskError('blocked', `请先完成上一步：${blocker.title}`)
        }
      }

      if (task.kind === 'daily') {
        setTreeDone(state, task, done, stamp)
        if (task.parentId !== null) syncParent(state, task.parentId, stamp)
      } else {
        setTreeDone(state, task, done, stamp)
        // A weekly goal may belong to a monthly goal; the month's state
        // depends on all of its weekly goals and direct daily tasks.
        if (task.parentId !== null) syncParent(state, task.parentId, stamp)
      }
      return { task: clone(task) }
    })
  }

  /**
   * Move a daily task to a new date. The first move remembers the original
   * date; `shiftChain` also shifts the later steps of a sequential goal by
   * the same number of days so the chain keeps its spacing.
   */
  async rescheduleTask(id, input = {}) {
    const taskId = cleanId(id)
    const date = input.date
    if (!isDateKey(date)) throw new TaskError('invalid', '新的日期应为 YYYY-MM-DD')
    const shiftChain = input.shiftChain === true
    return this._transact((state, stamp) => {
      const task = state.tasks.find((item) => item.id === taskId)
      if (task === undefined) throw new TaskError('not-found', '找不到这条任务')
      if (task.kind !== 'daily') throw new TaskError('invalid', '只有每日任务可以顺延或改期')
      if (task.done) throw new TaskError('invalid', '已完成的任务不需要顺延')
      if (task.date === date) throw new TaskError('invalid', '新的日期与当前日期相同')

      const oldDate = task.date
      const deltaDays = dayDiff(oldDate, date)
      const previousParentId = task.parentId
      const previousParent = previousParentId === null
        ? undefined
        : state.tasks.find((item) => item.id === previousParentId)
      const previousOrder = task.order

      clearSkipped(task)
      task.originalDate = task.originalDate ?? oldDate
      task.deferredCount = (task.deferredCount ?? 0) + 1
      task.date = date
      task.parentId = resolveParentForDate(state, task, date)
      task.order = task.parentId === previousParentId
        ? previousOrder
        : allocateOrder(state, task.parentId)
      task.updatedAt = stamp

      if (previousParentId !== null && previousParentId !== task.parentId) syncParent(state, previousParentId, stamp)
      if (task.parentId !== null) syncParent(state, task.parentId, stamp)

      const shifted = []
      if (
        shiftChain && previousParent !== undefined && previousParent.kind !== 'daily'
        && previousParent.sequential === true && previousParentId === task.parentId
      ) {
        const laterSteps = goalDailyChildren(state, previousParent.id)
          .filter((item) => item.id !== task.id && !item.done && !item.skipped && chainCompare(task, item) < 0)
          .sort(chainCompare)
        for (const step of laterSteps) {
          const stepParentId = step.parentId
          clearSkipped(step)
          step.originalDate = step.originalDate ?? step.date
          step.date = addDays(step.date, deltaDays)
          step.deferredCount = (step.deferredCount ?? 0) + 1
          step.parentId = resolveParentForDate(state, step, step.date)
          if (step.parentId !== stepParentId) {
            step.order = allocateOrder(state, step.parentId)
            if (stepParentId !== null) syncParent(state, stepParentId, stamp)
          }
          step.updatedAt = stamp
          shifted.push(step.id)
        }
        if (task.parentId !== null) syncParent(state, task.parentId, stamp)
      }
      return { task: clone(task), shifted, state }
    })
  }

  /**
   * Skip a daily task (dropped or missed) or an entire goal. Skipped items are
   * kept for history but no longer count toward goal progress or overdue.
   */
  async skipTask(id) {
    const taskId = cleanId(id)
    return this._transact((state, stamp) => {
      const task = state.tasks.find((item) => item.id === taskId)
      if (task === undefined) throw new TaskError('not-found', '找不到这条任务')
      if (task.done) throw new TaskError('invalid', '已完成的任务不能放弃')
      const skippedIds = []
      if (task.kind === 'daily') {
        if (!task.skipped) {
          markSkipped(task, 'dropped', stamp)
          skippedIds.push(task.id)
        }
        if (task.parentId !== null) syncParent(state, task.parentId, stamp)
        return { task: clone(task), skippedIds }
      }

      const stopIds = new Set()
      const pending = [task.id]
      while (pending.length > 0) {
        const parentId = pending.pop()
        for (const child of state.tasks) {
          if (child.parentId !== parentId) continue
          if (child.kind === 'daily' && child.seriesId !== null) stopIds.add(child.seriesId)
          if (!child.done && !child.skipped) {
            markSkipped(child, 'dropped', stamp)
            skippedIds.push(child.id)
          }
          if (child.kind !== 'daily') pending.push(child.id)
        }
      }
      for (const seriesId of stopIds) stopSeries(state, seriesId)
      if (!task.skipped) {
        markSkipped(task, 'dropped', stamp)
        skippedIds.unshift(task.id)
      }
      if (task.parentId !== null) syncParent(state, task.parentId, stamp)
      return { task: clone(task), skippedIds }
    })
  }

  /** Bring a skipped daily task back to the active list. */
  async restoreTask(id) {
    const taskId = cleanId(id)
    return this._transact((state, stamp) => {
      const task = state.tasks.find((item) => item.id === taskId)
      if (task === undefined) throw new TaskError('not-found', '找不到这条任务')
      if (task.kind !== 'daily') throw new TaskError('invalid', '只有每日任务可以恢复')
      if (task.skipped) {
        clearSkipped(task)
        task.updatedAt = stamp
        if (task.parentId !== null) syncParent(state, task.parentId, stamp)
      }
      return { task: clone(task) }
    })
  }

  async deleteTask(id) {
    const taskId = cleanId(id)
    return this._transact((state, stamp) => {
      const task = state.tasks.find((item) => item.id === taskId)
      if (task === undefined) throw new TaskError('not-found', '找不到这条任务')
      const deleted = new Set([task.id])
      const stopIds = new Set()
      if (task.kind === 'daily' && task.seriesId !== null) stopIds.add(task.seriesId)
      if (task.kind !== 'daily') {
        // Delete every descendant: a month removes its weekly goals and the
        // daily tasks under them; a week removes its daily tasks.
        const pending = [task.id]
        while (pending.length > 0) {
          const parentId = pending.pop()
          for (const child of state.tasks) {
            if (child.parentId !== parentId || deleted.has(child.id)) continue
            deleted.add(child.id)
            if (child.seriesId !== null) stopIds.add(child.seriesId)
            if (child.kind !== 'daily') pending.push(child.id)
          }
        }
      }
      for (const seriesId of stopIds) stopSeries(state, seriesId)
      state.tasks = state.tasks.filter((item) => !deleted.has(item.id))
      if (task.parentId !== null && !deleted.has(task.parentId)) syncParent(state, task.parentId, stamp)
      return { deletedIds: [...deleted] }
    })
  }
}

/** Mark a task and every task below it (month → week → day) done or open. */
function setTreeDone(state, task, done, stamp) {
  if (task.kind !== 'daily') {
    for (const child of state.tasks) {
      if (child.parentId === task.id) setTreeDone(state, child, done, stamp)
    }
  }
  if (done) clearSkipped(task)
  if (task.done !== done) {
    task.done = done
    task.completedAt = done ? stamp : null
    task.updatedAt = stamp
  }
}

/** The items a goal's completion is derived from: daily children, plus weekly goals for a month. */
function goalItems(state, goal) {
  return state.tasks.filter((item) =>
    item.parentId === goal.id && !item.skipped && (goal.kind === 'monthly' || item.kind === 'daily'))
}

/**
 * Completion rolls up. A weekly goal follows its daily tasks; a monthly goal
 * follows its direct daily tasks and its weekly goals. A goal that is inside
 * a monthly goal passes its new state on to the month.
 */
function syncParent(state, parentId, stamp) {
  const parent = state.tasks.find((item) => item.id === parentId)
  if (parent === undefined) return
  const children = goalItems(state, parent)
  if (children.length === 0) return
  const allDone = children.every((child) => child.done)
  if (parent.done !== allDone) {
    parent.done = allDone
    parent.completedAt = allDone ? stamp : null
    parent.updatedAt = stamp
  }
  // Always pass the check upward: a monthly goal's state depends on whether
  // its weekly goal is done, even when the weekly goal's own state did not change.
  if (parent.kind === 'weekly' && parent.parentId !== null) syncParent(state, parent.parentId, stamp)
}

export { ensureStateShape, endOfWeek }
