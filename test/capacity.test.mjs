import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import http from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { createDailyTaskRoutes } from '../lib/routes.js'
import {
  CAPACITY_MAX_WINDOWS,
  TaskError,
  TaskService,
  capacityWindowsForDate,
  defaultCapacity,
  normalizeCapacity,
  summarizeCapacity,
} from '../lib/task-service.js'

const fixedNow = () => new Date('2026-12-24T04:00:00.000Z')

async function makeService(t, overrides = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-daily-tasks-capacity-'))
  t.after(async () => {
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

test('normalizeCapacity sorts, merges touching windows, and rejects bad input', () => {
  const normalized = normalizeCapacity({
    workday: [
      { start: '14:00', end: '16:00' },
      { start: '09:00', end: '12:00' },
      { start: '12:00', end: '13:00' },
      { start: '10:00', end: '11:00' },
    ],
    weekend: [],
  })
  assert.deepEqual(normalized.workday, [
    { start: '09:00', end: '13:00' },
    { start: '14:00', end: '16:00' },
  ])
  assert.deepEqual(normalized.weekend, [])

  const missing = { workday: [{ start: '09:00', end: '10:00' }], weekend: [] }
  assert.deepEqual(normalizeCapacity({ ...missing, weekend: undefined }, { strict: false }).weekend, defaultCapacity().weekend)
  assert.deepEqual(normalizeCapacity(undefined, { strict: false }), defaultCapacity())
  assert.deepEqual(normalizeCapacity({ workday: [], weekend: [] }), { workday: [], weekend: [] })

  assert.throws(() => normalizeCapacity(null), (error) => error instanceof TaskError && error.code === 'invalid')
  assert.throws(() => normalizeCapacity({ workday: [] }), /缺少周末的可用时段/)
  assert.throws(() => normalizeCapacity({ workday: 'nope', weekend: [] }), /必须是数组/)
  assert.throws(() => normalizeCapacity({ weekend: [], workday: [{ start: '10:00', end: '10:00' }] }), /结束时间必须晚于开始时间/)
  assert.throws(() => normalizeCapacity({ weekend: [], workday: [{ start: '9:00', end: '10:00' }] }), /HH:mm/)
  assert.throws(
    () => normalizeCapacity({
      workday: [],
      weekend: Array.from({ length: CAPACITY_MAX_WINDOWS + 1 }, () => ({ start: '09:00', end: '10:00' })),
    }),
    /最多设置 12 个时段/,
  )
})

test('capacityWindowsForDate picks workday or weekend and summarizeCapacity counts overlap only', () => {
  assert.deepEqual(capacityWindowsForDate(null, '2026-12-24'), defaultCapacity().workday)
  assert.deepEqual(capacityWindowsForDate(null, '2026-12-26'), defaultCapacity().weekend)

  const capacity = {
    workday: [{ start: '09:00', end: '12:00' }],
    weekend: [{ start: '10:00', end: '12:00' }],
  }
  const tasks = [
    { kind: 'daily', date: '2026-12-24', startTime: '08:00', endTime: '10:00' }, // 60 inside (09–10)
    { kind: 'daily', date: '2026-12-24', startTime: '11:00', endTime: '13:00' }, // 60 inside (11–12)
    { kind: 'daily', date: '2026-12-24', startTime: '07:00', endTime: '08:00' }, // outside, ignored
    { kind: 'daily', date: '2026-12-25', startTime: '09:00', endTime: '12:00' }, // other day
    { kind: 'weekly', date: '2026-12-24', weekStart: '2026-12-21' }, // not daily
    { kind: 'daily', date: '2026-12-24' }, // no time range
  ]
  const summary = summarizeCapacity(capacity, '2026-12-24', tasks)
  assert.equal(summary.available, 180)
  assert.equal(summary.scheduled, 120)
  assert.equal(summary.overflow, 0)
  assert.equal(summary.remaining, 60)

  const over = summarizeCapacity(
    { workday: [{ start: '09:00', end: '10:00' }], weekend: [] },
    '2026-12-24',
    [{ kind: 'daily', date: '2026-12-24', startTime: '09:00', endTime: '11:30' }],
  )
  assert.equal(over.available, 60)
  assert.equal(over.scheduled, 60)
  assert.equal(over.remaining, 0)
})

test('updateCapacity persists canonical settings and keeps them on reload', async (t) => {
  const { service, dir } = await makeService(t)
  const stored = await service.updateCapacity({
    workday: [{ start: '09:30', end: '11:30' }],
    weekend: [{ start: '10:00', end: '12:00' }],
  })
  assert.deepEqual(stored.capacity.workday, [{ start: '09:30', end: '11:30' }])

  const reloaded = new TaskService({ dataDir: dir, now: fixedNow })
  const state = await reloaded.getState()
  assert.deepEqual(state.settings.capacity.weekend, [{ start: '10:00', end: '12:00' }])

  const state2 = await service.updateCapacity({
    workday: [{ start: '12:00', end: '13:00' }],
    weekend: [],
  })
  assert.deepEqual(state2.state.settings.capacity.workday, [{ start: '12:00', end: '13:00' }])

  const disk = JSON.parse(await readFile(path.join(dir, 'plan.json'), 'utf8'))
  assert.deepEqual(disk.settings.capacity.workday, [{ start: '12:00', end: '13:00' }])
})

test('legacy state file without settings still loads with default capacity', async (t) => {
  const { service, dir } = await makeService(t)
  await service.createTask({ title: '旧数据', date: '2026-12-24' })
  const file = path.join(dir, 'plan.json')
  const raw = JSON.parse(await readFile(file, 'utf8'))
  delete raw.settings
  await (await import('node:fs/promises')).writeFile(file, JSON.stringify(raw), 'utf8')
  const state = await new TaskService({ dataDir: dir, now: fixedNow }).getState()
  assert.deepEqual(state.settings.capacity, defaultCapacity())
})

test('setCapacity HTTP action saves and state carries the new settings', async (t) => {
  const { service } = await makeService(t)
  const route = createDailyTaskRoutes(service, undefined, { version: 'test' })
  const server = http.createServer((request, response) => {
    void route.handler(request, response)
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve))
  })
  const base = `http://127.0.0.1:${server.address().port}/api/daily-tasks`
  const post = async (body) => {
    const response = await fetch(`${base}/action`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    return { status: response.status, body: await response.json() }
  }

  const saved = await post({
    action: 'setCapacity',
    capacity: { workday: [{ start: '08:00', end: '11:00' }], weekend: [] },
  })
  assert.equal(saved.status, 200)
  assert.equal(saved.body.ok, true)
  assert.deepEqual(saved.body.capacity.workday, [{ start: '08:00', end: '11:00' }])
  assert.deepEqual(saved.body.state.settings.capacity.workday, [{ start: '08:00', end: '11:00' }])

  const fetched = await fetch(`${base}/state`)
  const body = await fetched.json()
  assert.deepEqual(body.state.settings.capacity.weekend, [])

  const bad = await post({ action: 'setCapacity', capacity: { workday: [{ start: '12:00', end: '09:00' }], weekend: [] } })
  assert.equal(bad.status, 400)
  assert.equal(bad.body.ok, false)
  const afterBad = await (await fetch(`${base}/state`)).json()
  assert.deepEqual(afterBad.state.settings.capacity.workday, [{ start: '08:00', end: '11:00' }])
})
