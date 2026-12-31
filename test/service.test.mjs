import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { TaskError, TaskService } from '../lib/task-service.js'

const fixedNow = () => new Date('2026-12-24T04:00:00.000Z')

async function makeService(t, overrides = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-daily-tasks-test-'))
  t.after(async () => {
    const { rm } = await import('node:fs/promises')
    await rm(dir, { recursive: true, force: true })
  })
  let next = 0
  return {
    dir,
    service: new TaskService({
      dataDir: dir,
      now: fixedNow,
      newId: () => `test_${++next}`,
      ...overrides,
    }),
  }
}

async function expectCode(promise, code) {
  await assert.rejects(promise, (error) => {
    assert.equal(error instanceof TaskError, true)
    assert.equal(error.code, code)
    return true
  })
}

test('weekly goal and daily subtask stay linked and auto-complete', async (t) => {
  const { service } = await makeService(t)
  const weekly = await service.createTask({
    kind: 'weekly',
    title: '发布 0.2',
    weekStart: '2026-12-21',
  })
  const first = await service.createTask({
    kind: 'daily',
    title: '写发布说明',
    date: '2026-12-24',
    parentId: weekly.task.id,
  })
  const second = await service.createTask({
    kind: 'daily',
    title: '发测试包',
    date: '2026-12-25',
    parentId: weekly.task.id,
  })

  let state = await service.getState()
  let parent = state.tasks.find((task) => task.id === weekly.task.id)
  let child = state.tasks.find((task) => task.id === first.task.id)
  assert.equal(child.parentId, weekly.task.id)
  assert.equal(parent.done, false)

  await service.setDone(first.task.id, true)
  state = await service.getState()
  parent = state.tasks.find((task) => task.id === weekly.task.id)
  assert.equal(parent.done, false)

  await service.setDone(second.task.id, true)
  state = await service.getState()
  parent = state.tasks.find((task) => task.id === weekly.task.id)
  assert.equal(parent.done, true)
  assert.ok(parent.completedAt)

  await service.setDone(weekly.task.id, false)
  state = await service.getState()
  assert.equal(state.tasks.find((task) => task.id === first.task.id).done, false)
  assert.equal(state.tasks.find((task) => task.id === second.task.id).done, false)
  assert.equal(state.tasks.find((task) => task.id === weekly.task.id).done, false)

  await service.setDone(weekly.task.id, true)
  state = await service.getState()
  assert.equal(state.tasks.find((task) => task.id === first.task.id).done, true)
  assert.equal(state.tasks.find((task) => task.id === second.task.id).done, true)

  await service.createTask({
    kind: 'daily',
    title: '补一条',
    date: '2026-12-26',
    parentId: weekly.task.id,
  })
  state = await service.getState()
  parent = state.tasks.find((task) => task.id === weekly.task.id)
  assert.equal(parent.done, false)
  assert.equal(parent.completedAt, null)
})

test('monthly goals enforce month bounds and mirror child completion', async (t) => {
  const { service } = await makeService(t)
  const monthly = await service.createTask({
    kind: 'monthly',
    title: '整理年度复盘',
    month: '2026-12',
  })
  const child = await service.createTask({
    kind: 'daily',
    title: '收集数据',
    date: '2026-12-31',
    parentId: monthly.task.id,
  })
  await expectCode(service.createTask({
    kind: 'daily',
    title: '越界',
    date: '2027-01-01',
    parentId: monthly.task.id,
  }), 'invalid')

  await service.setDone(child.task.id, true)
  let state = await service.getState()
  assert.equal(state.tasks.find((task) => task.id === monthly.task.id).done, true)

  await service.setDone(child.task.id, false)
  state = await service.getState()
  assert.equal(state.tasks.find((task) => task.id === monthly.task.id).done, false)
})

test('standalone daily tasks can be created, edited, completed, deleted', async (t) => {
  const { service, dir } = await makeService(t)
  const created = await service.createTask({ title: '  买牛奶  ', date: '2026-12-24' })
  assert.equal(created.task.title, '买牛奶')
  const updated = await service.updateTask(created.task.id, { title: '买低脂牛奶', note: '两盒' })
  assert.equal(updated.task.title, '买低脂牛奶')
  assert.equal(updated.task.note, '两盒')
  await service.setDone(created.task.id, true)

  let state = await service.getState()
  assert.equal(state.tasks[0].done, true)
  const deleted = await service.deleteTask(created.task.id)
  assert.deepEqual(deleted.deletedIds, [created.task.id])
  state = await service.getState()
  assert.equal(state.tasks.length, 0)

  const raw = JSON.parse(await readFile(path.join(dir, 'plan.json'), 'utf8'))
  assert.deepEqual(raw.tasks, [])
  assert.deepEqual((await readdir(dir)).filter((name) => name.includes('.tmp')), [])
})

test('daily tasks support a validated optional time range that can be edited and cleared', async (t) => {
  const { service } = await makeService(t)
  const created = await service.createTask({
    title: '巡检',
    date: '2026-12-24',
    startTime: '09:00',
    endTime: '10:30',
  })
  assert.equal(created.task.startTime, '09:00')
  assert.equal(created.task.endTime, '10:30')

  await expectCode(service.createTask({ title: 'x', date: '2026-12-24', startTime: '09:00' }), 'invalid')
  await expectCode(service.createTask({ title: 'x', date: '2026-12-24', endTime: '10:00' }), 'invalid')
  await expectCode(service.createTask({
    title: 'x', date: '2026-12-24', startTime: '10:00', endTime: '09:00',
  }), 'invalid')
  await expectCode(service.createTask({
    title: 'x', date: '2026-12-24', startTime: '24:00', endTime: '25:00',
  }), 'invalid')
  await expectCode(service.createTask({
    kind: 'weekly', title: 'x', weekStart: '2026-12-21', startTime: '09:00', endTime: '10:00',
  }), 'invalid')

  let updated = await service.updateTask(created.task.id, { title: '早间巡检', endTime: '12:00' })
  assert.equal(updated.task.title, '早间巡检')
  assert.equal(updated.task.startTime, '09:00')
  assert.equal(updated.task.endTime, '12:00')

  updated = await service.updateTask(created.task.id, { startTime: '08:15', endTime: '09:00' })
  assert.equal(updated.task.startTime, '08:15')
  assert.equal(updated.task.endTime, '09:00')

  updated = await service.updateTask(created.task.id, { startTime: null, endTime: null })
  assert.equal(updated.task.startTime, null)
  assert.equal(updated.task.endTime, null)
  await expectCode(service.updateTask(created.task.id, { startTime: '09:00' }), 'invalid')
})

test('v1 files created before time ranges still load and upgrade on the next write', async (t) => {
  const { service, dir } = await makeService(t)
  const legacy = {
    version: 1,
    tasks: [{
      id: 'legacy_1',
      kind: 'daily',
      title: '大运维大安全每日巡检',
      note: '',
      done: false,
      parentId: null,
      createdAt: '2026-12-24T01:14:14.076Z',
      updatedAt: '2026-12-24T01:14:14.076Z',
      completedAt: null,
      date: '2026-12-24',
    }],
  }
  await writeFile(path.join(dir, 'plan.json'), JSON.stringify(legacy), 'utf8')
  const loaded = await service.getState()
  assert.equal(loaded.tasks[0].title, '大运维大安全每日巡检')
  assert.equal(loaded.tasks[0].startTime, null)
  assert.equal(loaded.tasks[0].endTime, null)

  await service.updateTask('legacy_1', { startTime: '09:00', endTime: '10:00' })
  const raw = JSON.parse(await readFile(path.join(dir, 'plan.json'), 'utf8'))
  assert.equal(raw.tasks[0].startTime, '09:00')
  assert.equal(raw.tasks[0].endTime, '10:00')
})

test('workday recurrence creates upcoming weekdays even when unfinished, then clears at Sunday 20:00', async (t) => {
  const clock = { value: new Date(2026, 11, 21, 8, 0, 0) }
  const { service } = await makeService(t, { now: () => new Date(clock.value) })
  const created = await service.createTask({
    title: '每日巡检',
    date: '2026-12-21',
    startTime: '09:00',
    endTime: '10:00',
    recurrence: 'workdays',
  })
  assert.ok(created.task.seriesId)
  assert.equal(created.state.recurrences.length, 1)
  assert.equal(created.state.recurrences[0].mode, 'workdays')

  // Finishing a task is optional: Tuesday still appears even when Monday was completed.
  await service.setDone(created.task.id, true)
  clock.value = new Date(2026, 11, 24, 8, 0, 0) // Thursday
  let state = await service.getState()
  let series = state.tasks.filter((task) => task.seriesId === created.task.seriesId)
  assert.deepEqual(series.map((task) => task.date).sort(), ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'])
  assert.ok(series.filter((task) => task.date !== '2026-12-21').every((task) =>
    task.done === false && task.startTime === '09:00' && task.endTime === '10:00'))

  clock.value = new Date(2026, 11, 27, 8, 0, 0) // Sunday: the missed Friday is filled, no weekend copy
  state = await service.getState()
  series = state.tasks.filter((task) => task.seriesId === created.task.seriesId)
  assert.deepEqual(series.map((task) => task.date).sort(), [
    '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25',
  ])
  assert.equal(state.recurrences.length, 1)

  clock.value = new Date(2026, 11, 27, 19, 59, 0) // still active just before the Sunday evening cutoff
  state = await service.getState()
  assert.equal(state.recurrences.length, 1)
  assert.ok(state.tasks.every((task) => task.seriesId === created.task.seriesId))

  clock.value = new Date(2026, 11, 27, 20, 0, 0) // Sunday evening: every recurrence marker is cleared
  state = await service.getState()
  assert.equal(state.recurrences.length, 0)
  assert.ok(state.tasks.every((task) => task.seriesId === null))
  assert.equal(state.tasks.length, 5)

  await expectCode(service.createTask({
    title: '周日晚再试',
    date: '2026-12-27',
    recurrence: 'daily',
  }), 'recurrence-window-closed')
  await expectCode(service.updateTask(created.task.id, { recurrence: 'daily' }), 'recurrence-window-closed')

  clock.value = new Date(2026, 11, 28, 0, 5, 0) // next Monday, recurrence window ended
  state = await service.getState()
  assert.equal(state.tasks.some((task) => task.date === '2026-12-28'), false)
})

test('daily recurrence includes the weekend, clears after Sunday, and can be turned off or deleted', async (t) => {
  const clock = { value: new Date(2026, 11, 24, 8, 0, 0) } // Thursday
  const { service } = await makeService(t, { now: () => new Date(clock.value) })
  const created = await service.createTask({
    title: '数据备份',
    date: '2026-12-24',
    recurrence: 'daily',
  })

  clock.value = new Date(2026, 11, 27, 8, 0, 0) // Sunday
  let state = await service.getState()
  let series = state.tasks.filter((task) => task.seriesId === created.task.seriesId)
  assert.deepEqual(series.map((task) => task.date).sort(), [
    '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27',
  ])

  // Turning recurrence off clears the marker on every task in that series.
  const latest = series.find((task) => task.date === '2026-12-27')
  await service.updateTask(latest.id, { recurrence: 'none' })
  state = await service.getState()
  assert.equal(state.recurrences.length, 0)
  assert.ok(state.tasks.every((task) => task.seriesId === null))

  // A fresh series created on Monday 28th starts generating on the 29th.
  clock.value = new Date(2026, 11, 28, 8, 0, 0)
  const mondayTask = await service.createTask({
    title: '周一任务',
    date: '2026-12-28',
    recurrence: 'daily',
  })
  clock.value = new Date(2026, 11, 29, 8, 0, 0)
  state = await service.getState()
  const tuesdayTask = state.tasks.find((task) => task.date === '2026-12-29')
  assert.ok(tuesdayTask)
  assert.equal(tuesdayTask.seriesId, mondayTask.task.seriesId)

  await service.deleteTask(tuesdayTask.id)
  state = await service.getState()
  assert.equal(state.recurrences.length, 0)
  assert.ok(state.tasks.every((task) => task.seriesId === null))

  clock.value = new Date(2026, 11, 30, 8, 0, 0)
  state = await service.getState()
  assert.equal(state.tasks.some((task) => task.date === '2026-12-30'), false)
})

test('an unopened recurring week is materialised once before its settings expire', async (t) => {
  const clock = { value: new Date(2026, 11, 21, 8, 0, 0) } // Monday
  const { service } = await makeService(t, { now: () => new Date(clock.value) })
  const created = await service.createTask({
    title: '周报数据检查',
    date: '2026-12-21',
    recurrence: 'workdays',
  })
  assert.ok(created.task.seriesId)

  clock.value = new Date(2026, 11, 28, 8, 0, 0) // next Monday; no calls happened during the week
  const state = await service.getState()
  assert.equal(state.recurrences.length, 0)
  assert.ok(state.tasks.every((task) => task.seriesId === null))
  assert.deepEqual(state.tasks.map((task) => task.date).sort(), [
    '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25',
  ])
  assert.equal(state.tasks.some((task) => task.date === '2026-12-28'), false)
})

test('recurrence can only be started on tasks in the current week', async (t) => {
  const { service } = await makeService(t) // Thursday 2026-12-24
  await expectCode(service.createTask({
    title: '下周任务',
    date: '2026-12-28',
    recurrence: 'workdays',
  }), 'recurrence-outside-week')
  await expectCode(service.createTask({
    title: '上周任务',
    date: '2026-12-18',
    recurrence: 'daily',
  }), 'recurrence-outside-week')

  const nextWeek = await service.createTask({ title: '下周普通任务', date: '2026-12-28' })
  await expectCode(service.updateTask(nextWeek.task.id, { recurrence: 'daily' }), 'recurrence-outside-week')

  const current = await service.createTask({
    title: '本周任务',
    date: '2026-12-27',
    recurrence: 'daily',
  })
  assert.ok(current.task.seriesId)
  assert.equal(current.state.recurrences[0].mode, 'daily')
})

test('deleting a goal removes its children; deleting a child re-syncs the parent', async (t) => {
  const { service } = await makeService(t)
  const weekly = await service.createTask({ kind: 'weekly', title: '周目标', weekStart: '2026-12-21' })
  const a = await service.createTask({ kind: 'daily', title: 'A', date: '2026-12-22', parentId: weekly.task.id })
  const b = await service.createTask({ kind: 'daily', title: 'B', date: '2026-12-23', parentId: weekly.task.id })
  await service.setDone(a.task.id, true)
  await service.setDone(b.task.id, true)
  assert.equal((await service.getState()).tasks.find((task) => task.id === weekly.task.id).done, true)

  await service.deleteTask(b.task.id)
  assert.equal((await service.getState()).tasks.some((task) => task.id === b.task.id), false)
  const removed = await service.deleteTask(weekly.task.id)
  assert.deepEqual(new Set(removed.deletedIds), new Set([weekly.task.id, a.task.id]))
  assert.equal((await service.getState()).tasks.length, 0)
})

test('invalid references, names and dates are rejected without writing state', async (t) => {
  const { service } = await makeService(t)
  const weekly = await service.createTask({ kind: 'weekly', title: '周目标', weekStart: '2026-12-21' })
  await expectCode(service.createTask({ kind: 'daily', title: '', date: '2026-12-24' }), 'invalid')
  await expectCode(service.createTask({ title: 'x', date: '2026-02-30' }), 'invalid')
  await expectCode(service.createTask({ title: 'x', date: '2026-12-20', parentId: weekly.task.id }), 'invalid')
  await expectCode(service.createTask({ title: 'x', date: '2026-12-24', parentId: 'missing' }), 'not-found')
  await expectCode(service.createTask({ kind: 'weekly', title: 'x', weekStart: '2026-12-22' }), 'invalid')
  await expectCode(service.updateTask('missing', { title: 'x' }), 'not-found')
  await expectCode(service.setDone('missing', true), 'not-found')
  await expectCode(service.setDone(weekly.task.id, 'yes'), 'invalid')
  assert.equal((await service.getState()).tasks.length, 1)
})

test('state survives a fresh service instance and concurrent writes serialize', async (t) => {
  const { service, dir } = await makeService(t)
  await Promise.all(Array.from({ length: 16 }, (_, index) =>
    service.createTask({ title: `任务 ${index}`, date: '2026-12-24' })))
  assert.equal((await service.getState()).tasks.length, 16)

  let next = 100
  const fresh = new TaskService({
    dataDir: dir,
    now: fixedNow,
    newId: () => `test_${++next}`,
  })
  assert.equal((await fresh.getState()).tasks.length, 16)
  await expectCode(fresh.updateTask('missing', { title: 'x' }), 'not-found')
})

test('a corrupt file is reported and never replaced by an empty state', async (t) => {
  const { service, dir } = await makeService(t)
  await writeFile(path.join(dir, 'plan.json'), '{not json', 'utf8')
  await expectCode(service.getState(), 'corrupt')
  assert.equal(await readFile(path.join(dir, 'plan.json'), 'utf8'), '{not json')
})

test('a weekly goal can roll up into an overlapping monthly goal and a month follows its weekly goals', async (t) => {
  const { service } = await makeService(t)
  // 2026-12-24 is Thursday; the week 2026-12-28..2027-01-03 overlaps January 2027.
  const january = await service.createTask({ kind: 'monthly', title: '一月目标', month: '2027-01' })
  const week = await service.createTask({
    kind: 'weekly', title: '跨年月的一周', weekStart: '2026-12-28', parentId: january.task.id,
  })
  assert.equal(week.task.parentId, january.task.id)

  const week2 = await service.createTask({
    kind: 'weekly', title: '一月第一周', weekStart: '2027-01-04', parentId: january.task.id,
  })
  const direct = await service.createTask({
    kind: 'daily', title: '直接挂月目标', date: '2027-01-10', parentId: january.task.id,
  })
  const february = await service.createTask({ kind: 'monthly', title: '二月目标', month: '2027-02' })
  // A week that does not touch February cannot be attached to it.
  await expectCode(service.createTask({
    kind: 'weekly', title: '不重叠', weekStart: '2027-01-04', parentId: february.task.id,
  }), 'invalid')
  // Without a monthly goal a weekly goal stays standalone.
  const standalone = await service.createTask({ kind: 'weekly', title: '独立周目标', weekStart: '2027-01-04' })
  assert.equal(standalone.task.parentId, null)

  const a = await service.createTask({
    kind: 'daily', title: '周一一', date: '2026-12-28', parentId: week.task.id,
  })
  const b = await service.createTask({
    kind: 'daily', title: '周二二', date: '2026-12-29', parentId: week.task.id,
  })
  const find = (state, id) => state.tasks.find((task) => task.id === id)
  let state = await service.getState()
  assert.equal(find(state, january.task.id).done, false)

  await service.setDone(a.task.id, true)
  state = await service.getState()
  assert.equal(find(state, january.task.id).done, false)
  assert.equal(find(state, week.task.id).done, false)

  await service.setDone(b.task.id, true)
  state = await service.getState()
  // The weekly goal rolls into the month: only its daily tasks count, not the weekly goal itself.
  assert.equal(find(state, week.task.id).done, true)
  assert.equal(find(state, january.task.id).done, false) // direct daily + empty January week still open

  await service.setDone(direct.task.id, true)
  state = await service.getState()
  assert.equal(find(state, january.task.id).done, false) // the childless January week counts as one open unit
  assert.equal(find(state, week2.task.id).done, false)

  await service.setDone(week2.task.id, true)
  state = await service.getState()
  assert.equal(find(state, january.task.id).done, true)

  // Reopening one weekly goal reopens the month; completing the month ticks its whole tree.
  await service.setDone(week.task.id, false)
  state = await service.getState()
  assert.equal(find(state, january.task.id).done, false)
  assert.equal(find(state, a.task.id).done, false)
  assert.equal(find(state, direct.task.id).done, true)
  assert.equal(find(state, week2.task.id).done, true)

  await service.setDone(january.task.id, true)
  state = await service.getState()
  assert.ok([week.task.id, a.task.id, b.task.id, week2.task.id, direct.task.id]
    .every((id) => find(state, id).done === true))

  // A weekly goal spanning a month boundary can move between the two months it overlaps.
  const march = await service.createTask({ kind: 'monthly', title: '三月目标', month: '2027-03' })
  const april = await service.createTask({ kind: 'monthly', title: '四月目标', month: '2027-04' })
  const crossing = await service.createTask({
    kind: 'weekly', title: '跨三、四月的一周', weekStart: '2027-03-29', parentId: march.task.id,
  })
  await service.updateTask(crossing.task.id, { parentId: april.task.id })
  state = await service.getState()
  assert.equal(find(state, crossing.task.id).parentId, april.task.id)
  await service.updateTask(crossing.task.id, { parentId: null })
  state = await service.getState()
  assert.equal(find(state, crossing.task.id).parentId, null)
  // A weekly goal can never be put under another weekly goal or under itself.
  await expectCode(service.updateTask(week.task.id, { parentId: week2.task.id }), 'invalid')
  await expectCode(service.updateTask(week.task.id, { parentId: week.task.id }), 'invalid')
  // Weeks that do not touch the selected month are rejected on update too.
  await expectCode(service.updateTask(week2.task.id, { parentId: february.task.id }), 'invalid')

  // Deleting the month removes its weekly goals and their daily tasks; unmatched siblings survive.
  const dec = await service.createTask({ kind: 'monthly', title: '十二月', month: '2026-12' })
  const aug = await service.createTask({ kind: 'weekly', title: '错配的周', weekStart: '2026-12-21' })
  const { state: removed } = await service.deleteTask(january.task.id)
  assert.equal(removed.tasks.some((task) =>
    [january.task.id, week.task.id, week2.task.id, a.task.id, b.task.id, direct.task.id].includes(task.id)), false)
  assert.ok(removed.tasks.some((task) => task.id === february.task.id))
  assert.ok(removed.tasks.some((task) => task.id === dec.task.id))
  assert.ok(removed.tasks.some((task) => task.id === aug.task.id))
  assert.ok(removed.tasks.some((task) => task.id === standalone.task.id))
})

test('long-term recurrence never expires and can start on future tasks; past tasks are rejected', async (t) => {
  const clock = { value: new Date(2026, 11, 24, 8, 0, 0) } // Thursday 2026-12-24
  const { service } = await makeService(t, { now: () => new Date(clock.value) })
  const find = (state, id) => state.tasks.find((task) => task.id === id)

  // 2027-01-04 is a Monday. Long-term recurrence may start on a future date today.
  const future = await service.createTask({
    title: '下月长期任务', date: '2027-01-04', recurrence: 'long-workdays',
  })
  assert.ok(future.task.seriesId)
  assert.equal(future.task.date, '2027-01-04')
  const futureSchedule = future.state.recurrences.find((item) => item.id === future.task.seriesId)
  assert.equal(futureSchedule.mode, 'workdays')
  assert.equal(futureSchedule.ongoing, true)

  // Sunday 20:30: the short weekly window is closed, but a long-term series still starts.
  clock.value = new Date(2026, 11, 27, 20, 30, 0)
  await expectCode(service.createTask({ title: '周日晚短期', date: '2026-12-27', recurrence: 'daily' }),
    'recurrence-window-closed')
  const daily = await service.createTask({
    title: '每天长期任务', date: '2026-12-27', recurrence: 'long-daily',
  })
  assert.equal(daily.state.recurrences.find((item) => item.id === daily.task.seriesId).mode, 'daily')
  assert.equal(daily.state.recurrences.find((item) => item.id === daily.task.seriesId).ongoing, true)

  clock.value = new Date(2026, 11, 29, 8, 0, 0) // Tuesday
  let state = await service.getState()
  assert.deepEqual(state.tasks.filter((task) => task.seriesId === future.task.seriesId).map((task) => task.date), ['2027-01-04'])
  assert.deepEqual(state.tasks.filter((task) => task.seriesId === daily.task.seriesId).map((task) => task.date).sort(), [
    '2026-12-27', '2026-12-28', '2026-12-29',
  ])
  assert.ok(state.recurrences.some((item) => item.id === daily.task.seriesId && item.ongoing === true))

  // Next month the long-term schedule is still alive and materialises its weekdays only.
  clock.value = new Date(2027, 0, 5, 8, 0, 0) // Tuesday 2027-01-05
  state = await service.getState()
  const latter = state.tasks.filter((task) => task.seriesId === future.task.seriesId)
  assert.deepEqual(latter.map((task) => task.date).sort(), ['2027-01-04', '2027-01-05'])
  assert.equal(state.recurrences.find((item) => item.id === future.task.seriesId).ongoing, true)
  const dailyAfter = state.tasks.filter((task) => task.seriesId === daily.task.seriesId)
  assert.equal(dailyAfter.length, 10)
  assert.deepEqual(dailyAfter.map((task) => task.date).sort().slice(-2), ['2027-01-04', '2027-01-05'])

  // Updating any occurrence of a long-term series keeps its schedule alive.
  await service.updateTask(latter.at(-1).id, { recurrence: 'long-daily' })
  state = await service.getState()
  const updated = state.recurrences.find((item) => item.id === future.task.seriesId)
  assert.equal(updated.mode, 'daily')
  assert.equal(updated.ongoing, true)
  clock.value = new Date(2027, 0, 9, 8, 0, 0) // Saturday
  state = await service.getState()
  assert.deepEqual(state.tasks.filter((task) => task.seriesId === future.task.seriesId).map((task) => task.date).sort(), [
    '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09',
  ])

  // A long-term series can only start from today or a future date, never a past task.
  await expectCode(service.createTask({
    title: '补记长期', date: '2026-12-20', recurrence: 'long-daily',
  }), 'recurrence-past')
  const past = await service.createTask({ title: '补记普通', date: '2026-12-20' })
  await expectCode(service.updateTask(past.task.id, { recurrence: 'long-daily' }), 'recurrence-past')
  // A future task still cannot use the short, weekly recurrence until its week arrives.
  await expectCode(service.createTask({
    title: '下周短期循环', date: '2027-01-11', recurrence: 'daily',
  }), 'recurrence-outside-week')

  // Turning the long-term series off stops the old occurrences from creating more copies.
  const before = state.tasks.filter((task) => task.title === '下月长期任务').length
  await service.updateTask(latter.at(-1).id, { recurrence: 'none' })
  clock.value = new Date(2027, 0, 10, 8, 0, 0)
  state = await service.getState()
  assert.equal(state.tasks.filter((task) => task.title === '下月长期任务').length, before)
  assert.equal(state.recurrences.some((item) => item.id === future.task.seriesId), false)
  assert.ok(state.tasks.filter((task) => task.title === '下月长期任务').every((task) => task.seriesId === null))
  // The daily long-term series is untouched by stopping the other one.
  assert.equal(state.recurrences.some((item) => item.id === daily.task.seriesId), true)
  assert.ok(state.tasks.some((task) => task.seriesId === daily.task.seriesId && task.date === '2027-01-10'))
})

test('missed recurring occurrences are skipped while one-off overdue tasks stay pending', async (t) => {
  const { service } = await makeService(t)
  const oneOff = await service.createTask({ title: '一次性逾期', date: '2026-12-23' })
  const recurring = await service.createTask({
    title: '每天喝水',
    date: '2026-12-24',
    recurrence: 'long-daily',
  })

  // Move two days ahead: the 12-24 and 12-25 occurrences were never finished.
  service.now = () => new Date('2026-12-26T04:00:00.000Z')
  const state = await service.getState()
  const series = state.tasks.filter((task) => task.seriesId === recurring.task.seriesId)
  const byDate = new Map(series.map((task) => [task.date, task]))
  for (const date of ['2026-12-24', '2026-12-25']) {
    assert.equal(byDate.get(date).skipped, true, `${date} should be missed`)
    assert.equal(byDate.get(date).skipKind, 'missed')
    assert.equal(typeof byDate.get(date).skippedAt, 'string')
  }
  assert.equal(byDate.get('2026-12-26').skipped, false)
  assert.equal(byDate.get('2026-12-26').done, false)
  // A one-off task is never auto-skipped; it stays overdue for the user to handle.
  const past = state.tasks.find((task) => task.id === oneOff.task.id)
  assert.equal(past.skipped, false)
  assert.equal(past.done, false)

  // Completing a missed occurrence counts as a late make-up and clears the skip.
  const late = await service.setDone(byDate.get('2026-12-25').id, true)
  assert.equal(late.task.done, true)
  assert.equal(late.task.skipped, false)
  assert.equal(late.task.skipKind, null)
})

test('rescheduling records original date and deferred count, and re-homes across weeks', async (t) => {
  const { service } = await makeService(t)
  const weekly = await service.createTask({ kind: 'weekly', title: '本周', weekStart: '2026-12-21' })
  const task = await service.createTask({
    title: '写报告',
    date: '2026-12-23',
    parentId: weekly.task.id,
  })

  const moved = await service.rescheduleTask(task.task.id, { date: '2026-12-24' })
  assert.equal(moved.task.date, '2026-12-24')
  assert.equal(moved.task.originalDate, '2026-12-23')
  assert.equal(moved.task.deferredCount, 1)
  assert.equal(moved.task.parentId, weekly.task.id)

  const movedAgain = await service.rescheduleTask(task.task.id, { date: '2026-12-25' })
  assert.equal(movedAgain.task.originalDate, '2026-12-23')
  assert.equal(movedAgain.task.deferredCount, 2)

  // A weekly goal for the new week adopts the moved task.
  const followingWeek = await service.createTask({
    kind: 'weekly',
    title: '下周',
    weekStart: '2026-12-28',
  })
  const adopted = await service.rescheduleTask(task.task.id, { date: '2026-12-29' })
  assert.equal(adopted.task.parentId, followingWeek.task.id)
  assert.equal(adopted.task.date, '2026-12-29')

  // Without a matching goal the task is detached instead of breaking its old parent.
  const second = await service.createTask({
    title: '整理资料',
    date: '2026-12-29',
    parentId: followingWeek.task.id,
  })
  const detached = await service.rescheduleTask(second.task.id, { date: '2027-01-05' })
  assert.equal(detached.task.parentId, null)
  const state = await service.getState()
  const oldGoal = state.tasks.find((item) => item.id === followingWeek.task.id)
  assert.equal(oldGoal.done, false)
  assert.equal(state.tasks.find((item) => item.id === second.task.id).parentId, null)
  assert.equal(state.tasks.find((item) => item.id === task.task.id).parentId, followingWeek.task.id)

  await service.setDone(task.task.id, true)
  await expectCode(service.rescheduleTask(task.task.id, { date: '2026-12-30' }), 'invalid')
})

test('sequential goals enforce step order and shift the chain together', async (t) => {
  const { service } = await makeService(t)
  const weekly = await service.createTask({
    kind: 'weekly',
    title: '论文',
    weekStart: '2026-12-21',
    sequential: true,
  })
  const first = await service.createTask({ title: '选题', date: '2026-12-23', parentId: weekly.task.id })
  const second = await service.createTask({ title: '查资料', date: '2026-12-24', parentId: weekly.task.id })
  const third = await service.createTask({ title: '写提纲', date: '2026-12-25', parentId: weekly.task.id })

  let state = await service.getState()
  let byId = new Map(state.tasks.map((item) => [item.id, item]))
  assert.deepEqual(
    [first.task.id, second.task.id, third.task.id].map((id) => byId.get(id).order),
    [1, 2, 3],
  )

  // Later steps stay locked until the previous step is done or skipped.
  await expectCode(service.setDone(second.task.id, true), 'blocked')
  await expectCode(service.setDone(third.task.id, true), 'blocked')
  await service.setDone(first.task.id, true)
  await expectCode(service.setDone(third.task.id, true), 'blocked')

  // Skip the overdue second step: this unlocks the third immediately.
  const skipped = await service.skipTask(second.task.id)
  assert.equal(skipped.task.skipped, true)
  assert.deepEqual(skipped.skippedIds, [second.task.id])
  await service.setDone(third.task.id, true)
  state = await service.getState()
  const goal = state.tasks.find((item) => item.id === weekly.task.id)
  assert.equal(goal.done, true, 'all active steps are done, so the sequential goal completes')
  byId = new Map(state.tasks.map((item) => [item.id, item]))
  assert.equal(byId.get(second.task.id).skipped, true)

  // A fresh sequential goal: shifting the overdue first step moves the whole chain.
  const chain = await service.createTask({
    kind: 'weekly',
    title: '毕设',
    weekStart: '2026-12-21',
    sequential: true,
  })
  const step1 = await service.createTask({ title: '第一步', date: '2026-12-23', parentId: chain.task.id })
  const step2 = await service.createTask({ title: '第二步', date: '2026-12-24', parentId: chain.task.id })
  const step3 = await service.createTask({ title: '第三步', date: '2026-12-25', parentId: chain.task.id })
  const shifted = await service.rescheduleTask(step1.task.id, { date: '2026-12-25', shiftChain: true })
  assert.deepEqual(shifted.shifted, [step2.task.id, step3.task.id])
  state = await service.getState()
  byId = new Map(state.tasks.map((item) => [item.id, item]))
  assert.equal(byId.get(step1.task.id).date, '2026-12-25')
  assert.equal(byId.get(step2.task.id).date, '2026-12-26')
  assert.equal(byId.get(step3.task.id).date, '2026-12-27')
  assert.ok([step1, step2, step3].every((step) => byId.get(step.task.id).parentId === chain.task.id))
  assert.equal(byId.get(step1.task.id).deferredCount, 1)

  // Shifting further than the week can hold re-homes or detaches the later steps.
  const beyond = await service.rescheduleTask(step1.task.id, { date: '2026-12-26', shiftChain: true })
  assert.deepEqual(beyond.shifted, [step2.task.id, step3.task.id])
  state = await service.getState()
  byId = new Map(state.tasks.map((item) => [item.id, item]))
  assert.equal(byId.get(step2.task.id).date, '2026-12-27')
  assert.equal(byId.get(step3.task.id).date, '2026-12-28')
  assert.equal(byId.get(step3.task.id).parentId, null, 'a step pushed outside the week detaches')
})

test('turning a goal sequential orders existing children and skipping a goal stops recurrence', async (t) => {
  const { service } = await makeService(t)
  const weekly = await service.createTask({ kind: 'weekly', title: '本周目标', weekStart: '2026-12-21' })
  const later = await service.createTask({ title: '后做', date: '2026-12-25', parentId: weekly.task.id })
  const earlier = await service.createTask({ title: '先做', date: '2026-12-23', parentId: weekly.task.id })
  const updated = await service.updateTask(weekly.task.id, { sequential: true })
  assert.equal(updated.task.sequential, true)
  let state = await service.getState()
  const byId = new Map(state.tasks.map((item) => [item.id, item]))
  assert.equal(byId.get(earlier.task.id).order, 1)
  assert.equal(byId.get(later.task.id).order, 2)
  await expectCode(service.setDone(later.task.id, true), 'blocked')
  await service.setDone(earlier.task.id, true)
  await service.setDone(later.task.id, true)
  state = await service.getState()
  assert.equal(state.tasks.find((item) => item.id === weekly.task.id).done, true)

  const dropGoal = await service.createTask({
    kind: 'weekly',
    title: '要放弃的周目标',
    weekStart: '2026-12-21',
    sequential: true,
  })
  const recurring = await service.createTask({
    title: '每天背单词',
    date: '2026-12-24',
    parentId: dropGoal.task.id,
    recurrence: 'long-daily',
  })
  const dropped = await service.skipTask(dropGoal.task.id)
  assert.ok(dropped.skippedIds.includes(dropGoal.task.id))
  assert.ok(dropped.skippedIds.includes(recurring.task.id))
  state = await service.getState()
  const goal = state.tasks.find((item) => item.id === dropGoal.task.id)
  const child = state.tasks.find((item) => item.id === recurring.task.id)
  assert.equal(goal.skipped, true)
  assert.equal(child.skipped, true)
  assert.equal(child.skipKind, 'dropped')
  assert.equal(child.seriesId, null)
  assert.equal(state.recurrences.some((item) => item.id === recurring.task.seriesId), false)
  service.now = () => new Date('2026-12-27T04:00:00.000Z')
  state = await service.getState()
  assert.equal(state.tasks.some((task) => task.parentId === dropGoal.task.id && task.date === '2026-12-27'), false)
})
