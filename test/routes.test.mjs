import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import http from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { createDailyTaskRoutes, isLocalRequest } from '../lib/routes.js'
import { TaskService } from '../lib/task-service.js'

async function makeServer(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-daily-tasks-route-test-'))
  const service = new TaskService({
    dataDir: dir,
    now: () => new Date('2026-12-24T04:00:00.000Z'),
  })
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
    await rm(dir, { recursive: true, force: true })
  })
  const port = server.address().port
  return { base: `http://127.0.0.1:${port}/api/daily-tasks`, route, service }
}

async function jsonRequest(url, options = {}) {
  const response = await fetch(url, options)
  const body = await response.json()
  return { status: response.status, body }
}

test('the HTTP interface creates, links, completes, and deletes tasks', async (t) => {
  const { base, route } = await makeServer(t)
  assert.equal(route.kind, 'prefix')
  assert.equal(route.auth, 'anonymous')

  const health = await jsonRequest(`${base}/health`)
  assert.equal(health.status, 200)
  assert.equal(health.body.version, 'test')

  const before = await jsonRequest(`${base}/state`)
  assert.equal(before.status, 200)
  assert.deepEqual(before.body.state.tasks, [])

  const weekly = await jsonRequest(`${base}/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'create', task: { kind: 'weekly', title: '周目标', weekStart: '2026-12-21' } }),
  })
  assert.equal(weekly.status, 200)
  assert.equal(weekly.body.task.title, '周目标')

  const child = await jsonRequest(`${base}/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      action: 'create',
      task: { title: '子任务', date: '2026-12-24', parentId: weekly.body.task.id },
    }),
  })
  assert.equal(child.status, 200)
  assert.equal(child.body.task.parentId, weekly.body.task.id)

  const withTime = await jsonRequest(`${base}/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      action: 'update',
      id: child.body.task.id,
      patch: { startTime: '09:00', endTime: '10:30' },
    }),
  })
  assert.equal(withTime.status, 200)
  assert.equal(withTime.body.task.startTime, '09:00')
  assert.equal(withTime.body.task.endTime, '10:30')

  const completed = await jsonRequest(`${base}/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'setDone', id: child.body.task.id, done: true }),
  })
  assert.equal(completed.status, 200)
  assert.equal(completed.body.state.tasks.find((task) => task.id === weekly.body.task.id).done, true)

  const removed = await jsonRequest(`${base}/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'delete', id: weekly.body.task.id }),
  })
  assert.equal(removed.status, 200)
  assert.equal(removed.body.deletedIds.length, 2)
  assert.deepEqual(removed.body.state.tasks, [])
})

test('bad requests have real status codes and leave stored state alone', async (t) => {
  const { base } = await makeServer(t)
  const invalidJson = await fetch(`${base}/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{oops',
  })
  assert.equal(invalidJson.status, 400)
  assert.equal((await invalidJson.json()).ok, false)

  const missing = await jsonRequest(`${base}/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'setDone', id: 'missing', done: true }),
  })
  assert.equal(missing.status, 404)

  const unknownAction = await jsonRequest(`${base}/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'explode' }),
  })
  assert.equal(unknownAction.status, 400)

  const wrongPath = await jsonRequest(`${base}/missing`)
  assert.equal(wrongPath.status, 404)

  const wrongMethod = await jsonRequest(`${base}/state`, { method: 'POST' })
  assert.equal(wrongMethod.status, 404)

  assert.equal(isLocalRequest({
    socket: { remoteAddress: '127.0.0.1' },
    headers: { host: 'example.invalid' },
  }), false)
  assert.equal(isLocalRequest({
    socket: { remoteAddress: '127.0.0.1' },
    headers: { host: '127.0.0.1:64797', origin: 'http://127.0.0.1:64797' },
  }), true)
})

test('the HTTP interface reschedules, skips, and restores tasks', async (t) => {
  const { base } = await makeServer(t)
  const post = (body) => jsonRequest(`${base}/action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

  const created = await post({ action: 'create', task: { title: '过期任务', date: '2026-12-22' } })
  assert.equal(created.status, 200)
  const id = created.body.task.id

  const moved = await post({ action: 'reschedule', id, date: '2026-12-24' })
  assert.equal(moved.status, 200)
  assert.equal(moved.body.task.date, '2026-12-24')
  assert.equal(moved.body.task.originalDate, '2026-12-22')
  assert.equal(moved.body.task.deferredCount, 1)
  assert.deepEqual(moved.body.shifted, [])

  const skipped = await post({ action: 'skip', id })
  assert.equal(skipped.status, 200)
  assert.equal(skipped.body.task.skipped, true)
  assert.deepEqual(skipped.body.skippedIds, [id])

  const restored = await post({ action: 'restore', id })
  assert.equal(restored.status, 200)
  assert.equal(restored.body.task.skipped, false)
  assert.equal(restored.body.task.skipKind, null)

  const invalid = await post({ action: 'reschedule', id, date: 'not-a-date' })
  assert.equal(invalid.status, 400)
  assert.equal(invalid.body.error.code, 'invalid')
})
