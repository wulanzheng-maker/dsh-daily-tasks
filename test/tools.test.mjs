import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { TaskService } from '../lib/task-service.js'
import { createDailyTaskTools } from '../lib/tools.js'

async function makeTools(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-daily-tasks-tools-test-'))
  const service = new TaskService({
    dataDir: dir,
    now: () => new Date('2026-12-24T04:00:00.000Z'),
  })
  t.after(async () => rm(dir, { recursive: true, force: true }))
  const tools = Object.fromEntries(createDailyTaskTools(service).map((tool) => [tool.name, tool]))
  return { tools, service }
}

test('agent tools create, list, update, complete, and delete linked tasks with time ranges', async (t) => {
  const { tools } = await makeTools(t)
  assert.deepEqual(Object.keys(tools).sort(), [
    'daily_tasks_complete',
    'daily_tasks_create',
    'daily_tasks_delete',
    'daily_tasks_list',
    'daily_tasks_reschedule',
    'daily_tasks_restore',
    'daily_tasks_skip',
    'daily_tasks_update',
  ])

  const week = await tools.daily_tasks_create.execute({
    kind: 'weekly',
    title: '发布版本',
    date: '2026-12-24',
  })
  assert.equal(week.ok, true)
  assert.equal(week.task.weekStart, '2026-12-21')

  const child = await tools.daily_tasks_create.execute({
    title: '写说明',
    date: '2026-12-24',
    parentId: week.task.id,
    startTime: '09:00',
    endTime: '10:15',
  })
  assert.equal(child.ok, true)
  assert.equal(child.task.startTime, '09:00')
  assert.equal(child.task.endTime, '10:15')

  const listing = await tools.daily_tasks_list.execute({ date: '2026-12-24' })
  assert.equal(listing.ok, true)
  assert.equal(listing.daily.length, 1)
  assert.equal(listing.daily[0].startTime, '09:00')
  assert.equal(listing.weekly.length, 1)
  assert.equal(listing.weekly[0].progress.total, 1)
  assert.match(tools.daily_tasks_list.output.render({}, listing)[0].text, /写说明/)
  assert.match(tools.daily_tasks_list.output.render({}, listing)[0].text, /09:00–10:15/)

  const edited = await tools.daily_tasks_update.execute({
    id: child.task.id,
    title: '写清发布说明',
    startTime: '09:30',
    endTime: '11:00',
  })
  assert.equal(edited.ok, true)
  assert.equal(edited.task.title, '写清发布说明')
  assert.equal(edited.task.startTime, '09:30')
  assert.equal(edited.task.endTime, '11:00')

  const cleared = await tools.daily_tasks_update.execute({ id: child.task.id, clearTime: true })
  assert.equal(cleared.ok, true)
  assert.equal(cleared.task.startTime, undefined)
  assert.equal(cleared.task.endTime, undefined)

  const retimed = await tools.daily_tasks_update.execute({
    id: child.task.id,
    startTime: '08:00',
    endTime: '09:00',
  })
  assert.equal(retimed.ok, true)
  const clearedByEmpty = await tools.daily_tasks_update.execute({
    id: child.task.id,
    startTime: '',
  })
  assert.equal(clearedByEmpty.ok, true)
  assert.equal(clearedByEmpty.task.startTime, undefined)
  assert.equal(clearedByEmpty.task.endTime, undefined)

  const done = await tools.daily_tasks_complete.execute({ id: child.task.id })
  assert.equal(done.ok, true)
  assert.equal(done.task.done, true)
  const after = await tools.daily_tasks_list.execute({ date: '2026-12-24' })
  assert.equal(after.weekly[0].done, true)
  assert.equal(after.weekly[0].progress.done, 1)

  const removed = await tools.daily_tasks_delete.execute({ id: week.task.id })
  assert.equal(removed.ok, true)
  assert.equal(removed.deletedIds.length, 2)
})

test('agent tools return ordinary error values', async (t) => {
  const { tools } = await makeTools(t)
  assert.equal((await tools.daily_tasks_list.execute({ date: '2026-99-99' })).ok, false)
  assert.equal((await tools.daily_tasks_complete.execute({ id: 'missing' })).ok, false)
  assert.equal((await tools.daily_tasks_create.execute({ title: '' })).ok, false)
  assert.equal((await tools.daily_tasks_delete.execute({ id: 'missing' })).ok, false)
  const created = await tools.daily_tasks_create.execute({ title: '测试', date: '2026-12-24' })
  assert.equal((await tools.daily_tasks_update.execute({
    id: created.task.id, startTime: '09:00',
  })).ok, false)
  assert.equal((await tools.daily_tasks_update.execute({ id: created.task.id })).ok, false)
})

test('agent tools can set, read, change, and clear a recurrence mode', async (t) => {
  const { tools } = await makeTools(t)

  const created = await tools.daily_tasks_create.execute({
    title: '巡检',
    date: '2026-12-24',
    recurrence: 'workdays',
  })
  assert.equal(created.ok, true)
  assert.equal(created.task.recurrence, 'workdays')

  const listing = await tools.daily_tasks_list.execute({ date: '2026-12-24' })
  assert.equal(listing.daily[0].recurrence, 'workdays')
  assert.match(tools.daily_tasks_list.output.render({}, listing)[0].text, /工作日循环/)

  const changed = await tools.daily_tasks_update.execute({ id: created.task.id, recurrence: 'daily' })
  assert.equal(changed.ok, true)
  assert.equal(changed.task.recurrence, 'daily')
  assert.match(tools.daily_tasks_update.output.render({}, changed)[0].text, /已更新/)

  const cleared = await tools.daily_tasks_update.execute({ id: created.task.id, recurrence: 'none' })
  assert.equal(cleared.ok, true)
  assert.equal(cleared.task.recurrence, 'none')

  const invalid = await tools.daily_tasks_create.execute({
    title: '周目标',
    kind: 'weekly',
    date: '2026-12-24',
    recurrence: 'daily',
  })
  assert.equal(invalid.ok, false)
  assert.equal((await tools.daily_tasks_update.execute({
    id: created.task.id,
    recurrence: 'sometimes',
  })).ok, false)
})

test('agent tools expose long-term recurrence modes and month-aware listing', async (t) => {
  const { tools, service } = await makeTools(t)

  const weekly = await tools.daily_tasks_create.execute({
    kind: 'weekly',
    title: '学完模块一',
    date: '2026-12-24',
  })
  assert.equal(weekly.ok, true)

  const monthly = await tools.daily_tasks_create.execute({
    kind: 'monthly',
    title: '本月目标',
    date: '2026-12-01',
  })
  assert.equal(monthly.ok, true)

  // A weekly goal created standalone can be attached to an overlapping month.
  const attached = await tools.daily_tasks_update.execute({
    id: weekly.task.id,
    parentId: monthly.task.id,
  })
  assert.equal(attached.ok, true)
  assert.equal(attached.task.parentId, monthly.task.id)

  // A future daily task may start a long-term series; the tool reads it back.
  // (It links straight to the month: a weekly goal only accepts its own week.)
  const future = await tools.daily_tasks_create.execute({
    title: '每天背单词',
    date: '2026-12-28',
    parentId: monthly.task.id,
    startTime: '20:30',
    endTime: '21:00',
    recurrence: 'long-daily',
  })
  assert.equal(future.ok, true)
  assert.equal(future.task.recurrence, 'long-daily')
  assert.equal(future.task.date, '2026-12-28')
  assert.equal(future.task.parentId, monthly.task.id)
  assert.match(tools.daily_tasks_create.output.render({}, future)[0].text, /长期每日循环/)

  // A weekly goal still refuses daily tasks outside its own week.
  const outOfWeek = await tools.daily_tasks_create.execute({
    title: '下周日才做',
    date: '2026-12-28',
    parentId: weekly.task.id,
  })
  assert.equal(outOfWeek.ok, false)

  // The same series can be switched between long-term modes by id.
  const switched = await tools.daily_tasks_update.execute({
    id: future.task.id,
    recurrence: 'long-workdays',
  })
  assert.equal(switched.ok, true)
  assert.equal(switched.task.recurrence, 'long-workdays')
  assert.match(tools.daily_tasks_update.output.render({}, switched)[0].text, /长期工作日循环/)

  // Next week the long-term series materialises the next occurrence.
  service.now = () => new Date('2026-12-29T04:00:00.000Z')
  await service.getState()
  const nextWeek = await tools.daily_tasks_list.execute({ date: '2026-12-29' })
  assert.equal(nextWeek.ok, true)
  const generated = nextWeek.daily.find((task) => task.title === '每天背单词')
  assert.ok(generated, 'long-term occurrence should exist next week')
  assert.equal(generated.startTime, '20:30')
  assert.equal(generated.parentId, monthly.task.id)
  assert.equal(generated.recurrence, 'long-workdays')

  // The month rolls up the weekly goal and its daily tasks.
  const monthListing = await tools.daily_tasks_list.execute({ date: '2026-12-24' })
  assert.equal(monthListing.monthly.length, 1)
  const monthDaily = monthListing.monthly[0].children.filter((child) => child.kind === 'daily')
  assert.ok(monthDaily.length >= 2, 'month counts the materialised daily occurrences')
  const activeMonthDaily = monthDaily.filter((child) => !child.skipped)
  // The missed 12-28 occurrence is skipped and no longer counts toward progress.
  assert.equal(activeMonthDaily.length, 1)
  assert.equal(monthDaily.length - activeMonthDaily.length, 1)
  // The standalone weekly goal has no daily tasks yet, so it counts as one;
  // each active materialised daily occurrence counts one.
  assert.equal(monthListing.monthly[0].progress.total, activeMonthDaily.length + 1)
  const monthWeek = monthListing.monthly[0].children.find((child) => child.kind === 'weekly')
  assert.ok(monthWeek, 'month should list its weekly subgoals')
  assert.equal(monthWeek.parentId, monthly.task.id)

  // Weekly goals still refuse a recurrence mode.
  const invalid = await tools.daily_tasks_create.execute({
    title: '不合法',
    kind: 'weekly',
    date: '2026-12-24',
    recurrence: 'long-daily',
  })
  assert.equal(invalid.ok, false)

  // Long-term recurrence cannot start on a task dated in the past.
  const past = await tools.daily_tasks_create.execute({
    title: '补记',
    date: '2026-12-21',
  })
  assert.equal(past.ok, true)
  assert.equal((await tools.daily_tasks_update.execute({
    id: past.task.id,
    recurrence: 'long-daily',
  })).ok, false)
})

test('monthly goal lists several weekly children sorted by week start', async (t) => {
  const { tools } = await makeTools(t)

  const monthly = await tools.daily_tasks_create.execute({
    kind: 'monthly',
    title: '十二月目标',
    date: '2026-12-01',
  })
  assert.equal(monthly.ok, true)

  const later = await tools.daily_tasks_create.execute({
    kind: 'weekly',
    title: '本周目标',
    date: '2026-12-24',
  })
  const earlier = await tools.daily_tasks_create.execute({
    kind: 'weekly',
    title: '上周目标',
    date: '2026-12-10',
  })
  for (const weekly of [later, earlier]) {
    const attached = await tools.daily_tasks_update.execute({
      id: weekly.task.id,
      parentId: monthly.task.id,
    })
    assert.equal(attached.ok, true)
  }

  const listing = await tools.daily_tasks_list.execute({ date: '2026-12-24' })
  assert.equal(listing.ok, true, listing.error)
  assert.equal(listing.monthly.length, 1)
  const weeklyChildren = listing.monthly[0].children.filter((child) => child.kind === 'weekly')
  assert.deepEqual(weeklyChildren.map((child) => child.weekStart), ['2026-12-07', '2026-12-21'])
  const rendered = tools.daily_tasks_list.output.render({}, listing)[0].text
  assert.doesNotMatch(rendered, /操作失败/)
  assert.match(rendered, /本周目标/)
})

test('daily_tasks_list surfaces overdue tasks and reschedule/skip/restore fix them', async (t) => {
  const { tools, service } = await makeTools(t)
  const overdue = await tools.daily_tasks_create.execute({ title: '过期任务', date: '2026-12-22' })
  const recurring = await tools.daily_tasks_create.execute({
    title: '每天跑步',
    date: '2026-12-24',
    recurrence: 'long-daily',
  })

  service.now = () => new Date('2026-12-25T04:00:00.000Z')
  const listing = await tools.daily_tasks_list.execute({ date: '2026-12-25' })
  assert.equal(listing.ok, true)
  assert.deepEqual(listing.overdue.map((task) => task.id), [overdue.task.id])
  assert.match(tools.daily_tasks_list.output.render({}, listing)[0].text, /逾期待处理/)

  const yesterday = await tools.daily_tasks_list.execute({ date: '2026-12-24' })
  const missed = yesterday.daily.find((task) => task.id === recurring.task.id)
  assert.equal(missed.skipped, true)
  assert.equal(missed.skipKind, 'missed')

  const moved = await tools.daily_tasks_reschedule.execute({ id: overdue.task.id, date: '2026-12-25' })
  assert.equal(moved.ok, true)
  assert.equal(moved.task.date, '2026-12-25')
  assert.equal(moved.task.originalDate, '2026-12-22')
  assert.equal(moved.task.deferredCount, 1)
  assert.match(tools.daily_tasks_reschedule.output.render({}, moved)[0].text, /已顺延/)
  const after = await tools.daily_tasks_list.execute({ date: '2026-12-25' })
  assert.equal(after.overdue.length, 0)
  assert.ok(after.daily.some((task) => task.id === overdue.task.id))

  const skipped = await tools.daily_tasks_skip.execute({ id: overdue.task.id })
  assert.equal(skipped.ok, true)
  assert.equal(skipped.task.skipped, true)
  assert.equal(skipped.task.skipKind, 'dropped')
  assert.match(tools.daily_tasks_skip.output.render({}, skipped)[0].text, /已跳过/)
  const restored = await tools.daily_tasks_restore.execute({ id: overdue.task.id })
  assert.equal(restored.ok, true)
  assert.equal(restored.task.skipped, undefined)
  assert.match(tools.daily_tasks_restore.output.render({}, restored)[0].text, /已恢复/)
})

test('sequential weekly goals expose order, block later steps, and shift the chain', async (t) => {
  const { tools } = await makeTools(t)
  const weekly = await tools.daily_tasks_create.execute({
    kind: 'weekly',
    title: '顺序周目标',
    date: '2026-12-24',
    sequential: true,
  })
  assert.equal(weekly.ok, true)
  assert.equal(weekly.task.sequential, true)
  const step1 = await tools.daily_tasks_create.execute({ title: '第一步', date: '2026-12-23', parentId: weekly.task.id })
  const step2 = await tools.daily_tasks_create.execute({ title: '第二步', date: '2026-12-24', parentId: weekly.task.id })
  const step3 = await tools.daily_tasks_create.execute({ title: '第三步', date: '2026-12-25', parentId: weekly.task.id })
  assert.deepEqual([step1.task.order, step2.task.order, step3.task.order], [1, 2, 3])

  const listing = await tools.daily_tasks_list.execute({ date: '2026-12-24' })
  const weekGoal = listing.weekly.find((goal) => goal.id === weekly.task.id)
  assert.equal(weekGoal.sequential, true)
  assert.deepEqual(weekGoal.children.map((child) => child.order), [1, 2, 3])
  assert.equal(weekGoal.children[0].blocked, undefined)
  assert.equal(weekGoal.children[1].blocked, true)
  assert.equal(weekGoal.children[2].blocked, true)
  assert.ok(listing.overdue.some((task) => task.id === step1.task.id))

  const tooEarly = await tools.daily_tasks_complete.execute({ id: step2.task.id })
  assert.equal(tooEarly.ok, false)
  assert.match(tooEarly.error, /上一步/)

  const shifted = await tools.daily_tasks_reschedule.execute({
    id: step1.task.id,
    date: '2026-12-24',
    shiftChain: true,
  })
  assert.equal(shifted.ok, true)
  assert.deepEqual(shifted.shifted.map((task) => task.date), ['2026-12-25', '2026-12-26'])
  assert.match(tools.daily_tasks_reschedule.output.render({}, shifted)[0].text, /同步顺延后续 2 步/)

  assert.equal((await tools.daily_tasks_complete.execute({ id: step1.task.id })).ok, true)
  const skipped = await tools.daily_tasks_skip.execute({ id: step2.task.id })
  assert.equal(skipped.ok, true)
  assert.equal((await tools.daily_tasks_complete.execute({ id: step3.task.id })).ok, true)
  const doneListing = await tools.daily_tasks_list.execute({ date: '2026-12-24' })
  const doneWeek = doneListing.weekly.find((goal) => goal.id === weekly.task.id)
  assert.equal(doneWeek.done, true)
  assert.deepEqual(doneWeek.progress, { done: 2, total: 2 })
})
