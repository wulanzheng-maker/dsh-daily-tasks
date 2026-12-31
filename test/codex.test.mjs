import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

import { TaskService } from '../lib/task-service.js'
import { createCodexServer, UI_URI } from '../codex/server.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

async function makeService(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-daily-tasks-codex-test-'))
  const service = new TaskService({
    dataDir: dir,
    now: () => new Date('2026-12-24T04:00:00.000Z'),
  })
  t.after(async () => rm(dir, { recursive: true, force: true }))
  return { dir, service }
}

function startServer(t, dataDir) {
  const child = spawn(process.execPath, [path.join(root, 'codex', 'dist', 'server.mjs')], {
    cwd: root,
    env: { ...process.env, DAILY_TASKS_DATA_DIR: dataDir },
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  const lines = []
  const waiters = []
  let stderr = ''
  child.stderr.setEncoding('utf8')
  child.stderr.on('data', (chunk) => { stderr += chunk })
  const reader = createInterface({ input: child.stdout })
  reader.on('line', (line) => {
    const message = JSON.parse(line)
    const waiter = waiters.shift()
    if (waiter) waiter(message)
    else lines.push(message)
  })
  t.after(async () => {
    reader.close()
    child.kill()
    await new Promise((resolve) => child.once('exit', resolve))
  })

  function nextMessage() {
    if (lines.length > 0) return Promise.resolve(lines.shift())
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`MCP server timed out. stderr: ${stderr}`))
      }, 5_000)
      waiters.push((message) => {
        clearTimeout(timer)
        resolve(message)
      })
    })
  }

  async function request(method, params = {}, id = undefined) {
    const messageId = id ?? request.nextId++
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: messageId, method, params })}\n`)
    return nextMessage()
  }

  request.nextId = 1
  function notify(method, params = {}) {
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`)
  }

  return { child, request, notify, nextMessage, getStderr: () => stderr }
}

test('Codex package manifest exposes a local MCP server and the sidebar app', async () => {
  const manifest = JSON.parse(await readFile(path.join(root, '.codex-plugin', 'plugin.json'), 'utf8'))
  const mcp = JSON.parse(await readFile(path.join(root, '.mcp.json'), 'utf8'))
  const html = await readFile(path.join(root, 'codex', 'dist', 'ui.html'), 'utf8')
  const skill = await readFile(path.join(root, 'skills', 'daily-tasks', 'SKILL.md'), 'utf8')

  assert.equal(manifest.name, 'dsh-daily-tasks')
  assert.equal(manifest.mcpServers, './.mcp.json')
  assert.equal(manifest.skills, './skills/')
  assert.equal(manifest.interface.displayName, '日常任务')
  assert.equal(mcp.mcpServers['daily-tasks'].command, 'node')
  assert.deepEqual(mcp.mcpServers['daily-tasks'].args, ['./codex/dist/server.mjs'])
  assert.equal(mcp.mcpServers['daily-tasks'].icons[0].src, './assets/sidebar.svg')
  assert.match(html, /<title>日常任务<\/title>/)
  assert.match(html, /id="root"/)
  assert.match(html, /daily_tasks_ui_state/)
  assert.match(html, /dt-agent-entry/)
  assert.match(html, /--dsw-alias-state-error-primary: #ff6b6b/)
  assert.match(html, /--dsw-alias-state-warn-primary: #f5c451/)
  assert.match(html, /--dsw-alias-state-success-primary: #4ade80/)
  assert.match(skill, /daily_tasks_list/)
  assert.match(skill, /daily_tasks_open/)
})

test('Codex server registers model tools, UI tools, and the global entrypoint', async (t) => {
  const { dir, service } = await makeService(t)
  const { toolDefinitions, resourceDefinition, callTool } = createCodexServer(service, { pluginRoot: root })

  const names = toolDefinitions.map((tool) => tool.name)
  for (const name of [
    'daily_tasks_list',
    'daily_tasks_create',
    'daily_tasks_update',
    'daily_tasks_complete',
    'daily_tasks_reschedule',
    'daily_tasks_skip',
    'daily_tasks_restore',
    'daily_tasks_delete',
    'daily_tasks_open',
    'daily_tasks_ui_state',
    'daily_tasks_ui_action',
    'daily_tasks_set_capacity',
  ]) {
    assert.ok(names.includes(name), `missing tool ${name}`)
  }

  const open = toolDefinitions.find((tool) => tool.name === 'daily_tasks_open')
  assert.equal(open._meta.ui.resourceUri, UI_URI)
  assert.deepEqual(open._meta.ui.entrypoints, [{ type: 'global' }])
  assert.deepEqual(open._meta['openai/ui'].entrypoints, [{ type: 'global' }])
  assert.equal(open._meta['openai/outputTemplate'], UI_URI)
  assert.equal(resourceDefinition.uri, UI_URI)
  assert.equal(resourceDefinition.mimeType, 'text/html;profile=mcp-app')

  const created = await callTool('daily_tasks_ui_action', {
    action: 'create',
    task: { kind: 'daily', title: '写 Codex 适配', date: '2026-12-24' },
  })
  assert.equal(created.structuredContent.ok, true)
  assert.equal(created.structuredContent.state.tasks.length, 1)
  const id = created.structuredContent.task.id

  const state = await callTool('daily_tasks_ui_state')
  assert.equal(state.structuredContent.ok, true)
  assert.equal(state.structuredContent.state.tasks[0].title, '写 Codex 适配')

  const capacity = await callTool('daily_tasks_set_capacity', {
    capacity: {
      workday: [{ start: '09:00', end: '12:00' }],
      weekend: [],
    },
  })
  assert.equal(capacity.structuredContent.ok, true)
  assert.deepEqual(capacity.structuredContent.capacity.workday, [{ start: '09:00', end: '12:00' }])

  const rescheduled = await callTool('daily_tasks_ui_action', {
    action: 'reschedule',
    id,
    date: '2026-12-25',
  })
  assert.equal(rescheduled.structuredContent.ok, true)
  assert.equal(rescheduled.structuredContent.task.date, '2026-12-25')

  const skipped = await callTool('daily_tasks_ui_action', { action: 'skip', id })
  assert.equal(skipped.structuredContent.ok, true)
  assert.equal(skipped.structuredContent.task.skipped, true)

  const restored = await callTool('daily_tasks_ui_action', { action: 'restore', id })
  assert.equal(restored.structuredContent.ok, true)
  assert.equal(restored.structuredContent.task.skipped, false)

  const completed = await callTool('daily_tasks_ui_action', { action: 'setDone', id, done: true })
  assert.equal(completed.structuredContent.task.done, true)
  assert.equal(completed.structuredContent.state.tasks[0].done, true)

  const deleted = await callTool('daily_tasks_ui_action', { action: 'delete', id })
  assert.deepEqual(deleted.structuredContent.deletedIds, [id])
  assert.equal(deleted.structuredContent.state.tasks.length, 0)

  const invalid = await callTool('daily_tasks_create', { title: '坏日期', date: '2026-02-30' })
  assert.equal(invalid.structuredContent.ok, false)
  assert.equal(invalid.isError, true)
  assert.equal((await service.getState()).tasks.length, 0)
  assert.ok(dir)
})

test('bundled MCP server speaks stdio and serves the UI resource', async (t) => {
  const { dir } = await makeService(t)
  const rpc = startServer(t, dir)

  const init = await rpc.request('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'codex-test', version: '1.0.0' },
  })
  assert.equal(init.result.serverInfo.name, 'dsh-daily-tasks')
  rpc.notify('notifications/initialized')

  const listed = await rpc.request('tools/list')
  const open = listed.result.tools.find((tool) => tool.name === 'daily_tasks_open')
  assert.equal(open._meta['openai/ui'].entrypoints[0].type, 'global')

  const resource = await rpc.request('resources/read', { uri: UI_URI })
  assert.equal(resource.result.contents[0].mimeType, 'text/html;profile=mcp-app')
  assert.match(resource.result.contents[0].text, /id="root"/)

  const create = await rpc.request('tools/call', {
    name: 'daily_tasks_create',
    arguments: { kind: 'daily', title: '通过 MCP 创建', date: '2026-12-24' },
  })
  assert.equal(create.result.structuredContent.ok, true)
  assert.equal(create.result.structuredContent.task.title, '通过 MCP 创建')
  assert.match(create.result.content[0].text, /通过 MCP 创建/)

  const state = await rpc.request('tools/call', { name: 'daily_tasks_ui_state', arguments: {} })
  assert.equal(state.result.structuredContent.state.tasks.length, 1)
  assert.equal(rpc.getStderr(), '')
})
