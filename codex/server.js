import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListPromptsRequestSchema,
  ListResourcesRequestSchema,
  ListResourceTemplatesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'

import { TaskError, TaskService } from '../lib/task-service.js'
import { createDailyTaskTools } from '../lib/tools.js'

export const SERVER_NAME = 'dsh-daily-tasks'
export const UI_URI = 'ui://daily-tasks/app.html'

const TOOL_TITLES = {
  daily_tasks_list: '查看日常任务',
  daily_tasks_create: '新建日常任务',
  daily_tasks_update: '更新日常任务',
  daily_tasks_complete: '完成日常任务',
  daily_tasks_reschedule: '顺延日常任务',
  daily_tasks_skip: '跳过或放弃日常任务',
  daily_tasks_restore: '恢复日常任务',
  daily_tasks_delete: '删除日常任务',
}

const TOOL_ANNOTATIONS = {
  daily_tasks_list: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  daily_tasks_create: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  daily_tasks_update: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  daily_tasks_complete: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  daily_tasks_reschedule: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  daily_tasks_skip: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  daily_tasks_restore: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  daily_tasks_delete: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  daily_tasks_open: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  daily_tasks_ui_state: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  daily_tasks_ui_action: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  daily_tasks_set_capacity: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
}

const MODEL_AND_APP = ['model', 'app']
const APP_ONLY = ['app']

function findPluginRoot(start = path.dirname(fileURLToPath(import.meta.url))) {
  let directory = path.resolve(start)
  for (let depth = 0; depth < 6; depth += 1) {
    if (existsSync(path.join(directory, '.codex-plugin', 'plugin.json'))) return directory
    const parent = path.dirname(directory)
    if (parent === directory) break
    directory = parent
  }
  return process.cwd()
}

function readPluginVersion(pluginRoot) {
  for (const relative of ['.codex-plugin/plugin.json', 'package.json']) {
    try {
      const value = JSON.parse(readFileSync(path.join(pluginRoot, relative), 'utf8'))
      if (typeof value.version === 'string' && value.version !== '') return value.version
    } catch {
      // try the next manifest
    }
  }
  return '0.5.4'
}

function readUiHtml(pluginRoot) {
  const filePath = path.join(pluginRoot, 'codex', 'dist', 'ui.html')
  if (!existsSync(filePath)) {
    throw new Error('缺少 codex/dist/ui.html，请先运行 npm run build:codex')
  }
  return readFileSync(filePath, 'utf8')
}

function readIconDataUrl(pluginRoot) {
  try {
    const sidebarPath = path.join(pluginRoot, 'assets', 'sidebar.svg')
    const svg = readFileSync(existsSync(sidebarPath) ? sidebarPath : path.join(pluginRoot, 'icon.svg'))
    return `data:image/svg+xml;base64,${svg.toString('base64')}`
  } catch {
    return undefined
  }
}

function uiToolMeta(resourceUri, visibility = MODEL_AND_APP, entrypoints) {
  const ui = { resourceUri, visibility: [...visibility] }
  const meta = {
    ui,
    'ui/resourceUri': resourceUri,
    'openai/outputTemplate': resourceUri,
    'openai/widgetAccessible': true,
  }
  if (Array.isArray(entrypoints) && entrypoints.length > 0) {
    ui.entrypoints = entrypoints.map((entrypoint) => ({ ...entrypoint }))
    meta['openai/ui'] = { entrypoints: entrypoints.map((entrypoint) => ({ ...entrypoint })) }
  }
  return meta
}

function appOnlyToolMeta() {
  return {
    ui: { visibility: [...APP_ONLY] },
    'openai/widgetAccessible': true,
  }
}

function widgetResourceMeta() {
  return {
    ui: {
      prefersBorder: false,
      csp: { connectDomains: [], resourceDomains: [], frameDomains: [] },
    },
    'openai/widgetDescription': '日常任务：管理今天、本周和本月的任务与目标。',
    'openai/widgetPrefersBorder': false,
    'openai/widgetCSP': { connect_domains: [], resource_domains: [], frame_domains: [] },
    'openai/ui': {
      availableDisplayModes: ['fullscreen'],
      preferredDisplayMode: 'fullscreen',
    },
  }
}

function jsonContent(value) {
  return [{ type: 'text', text: JSON.stringify(value) }]
}

function toolResult(value, text, isError = false) {
  return {
    content: text === undefined ? jsonContent(value) : text,
    structuredContent: value,
    isError,
  }
}

function failResult(error) {
  if (error instanceof TaskError) {
    return toolResult({ ok: false, error: { code: error.code, message: error.message } }, undefined, true)
  }
  const message = error?.message ?? String(error)
  return toolResult({ ok: false, error: { code: 'internal', message } }, undefined, true)
}

const CAPACITY_SCHEMA = {
  type: 'object',
  description: '工作日和周末的可用时段，每组最多 12 个 HH:mm 时间段。',
  properties: {
    workday: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          start: { type: 'string', description: 'HH:mm' },
          end: { type: 'string', description: 'HH:mm' },
        },
        required: ['start', 'end'],
        additionalProperties: false,
      },
    },
    weekend: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          start: { type: 'string', description: 'HH:mm' },
          end: { type: 'string', description: 'HH:mm' },
        },
        required: ['start', 'end'],
        additionalProperties: false,
      },
    },
  },
  required: ['workday', 'weekend'],
  additionalProperties: false,
}

function formatCapacity(capacity) {
  const format = (windows) => windows.length === 0
    ? '无'
    : windows.map((window) => `${window.start}–${window.end}`).join('、')
  return `已保存可用时段：工作日 ${format(capacity.workday)}；周末 ${format(capacity.weekend)}`
}

function createToolDefinitions(service, options) {
  const { iconDataUrl } = options
  const coreTools = createDailyTaskTools(service)
  const definitions = coreTools.map((tool) => ({
    name: tool.name,
    title: TOOL_TITLES[tool.name] ?? tool.name,
    description: tool.description,
    inputSchema: tool.parameters,
    annotations: TOOL_ANNOTATIONS[tool.name],
    ...(tool.name === 'daily_tasks_list' && iconDataUrl
      ? { icons: [{ src: iconDataUrl, mimeType: 'image/svg+xml', sizes: ['20x20'] }] }
      : {}),
  }))

  definitions.push(
    {
      name: 'daily_tasks_open',
      title: '日常任务',
      description: '打开「日常任务」图形界面，查看并操作今天、本周和本月的任务与目标。支持从 Codex 左侧主导航直接进入。',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: TOOL_ANNOTATIONS.daily_tasks_open,
      ...(iconDataUrl ? { icons: [{ src: iconDataUrl, mimeType: 'image/svg+xml', sizes: ['20x20'] }] } : {}),
      _meta: uiToolMeta(UI_URI, MODEL_AND_APP, [{ type: 'global' }]),
    },
    {
      name: 'daily_tasks_ui_state',
      title: '读取日常任务界面状态',
      description: '供日常任务图形界面读取完整状态。',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: TOOL_ANNOTATIONS.daily_tasks_ui_state,
      _meta: appOnlyToolMeta(),
    },
    {
      name: 'daily_tasks_ui_action',
      title: '执行日常任务界面操作',
      description: '供日常任务图形界面执行创建、更新、完成、顺延/改期、跳过、恢复、删除和可用时段操作。',
      inputSchema: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['create', 'update', 'setDone', 'reschedule', 'skip', 'restore', 'delete', 'setCapacity'],
          },
          id: { type: 'string' },
          task: { type: 'object', additionalProperties: true },
          patch: { type: 'object', additionalProperties: true },
          done: { type: 'boolean' },
          date: { type: 'string', description: '顺延/改期的新日期 YYYY-MM-DD' },
          shiftChain: { type: 'boolean', description: '顺序周目标的子任务：是否整链顺延' },
          capacity: CAPACITY_SCHEMA,
        },
        required: ['action'],
        additionalProperties: false,
      },
      annotations: TOOL_ANNOTATIONS.daily_tasks_ui_action,
      _meta: appOnlyToolMeta(),
    },
    {
      name: 'daily_tasks_set_capacity',
      title: '设置可用时段',
      description: '设置工作日和周末的可用时段。每组最多 12 个时段，结束必须晚于开始；相邻或重叠的时段会自动合并。',
      inputSchema: {
        type: 'object',
        properties: { capacity: CAPACITY_SCHEMA },
        required: ['capacity'],
        additionalProperties: false,
      },
      annotations: TOOL_ANNOTATIONS.daily_tasks_set_capacity,
    },
  )
  return definitions
}

function createResourceDefinition() {
  return {
    uri: UI_URI,
    name: 'daily_tasks_app',
    title: '日常任务',
    description: '日常任务的图形界面。',
    mimeType: 'text/html;profile=mcp-app',
    _meta: widgetResourceMeta(),
  }
}

async function handleUiAction(service, args) {
  let result
  if (args.action === 'create') {
    result = await service.createTask(args.task ?? {})
  } else if (args.action === 'update') {
    result = await service.updateTask(args.id, args.patch ?? {})
  } else if (args.action === 'setDone') {
    result = await service.setDone(args.id, args.done)
  } else if (args.action === 'reschedule') {
    result = await service.rescheduleTask(args.id, { date: args.date, shiftChain: args.shiftChain })
  } else if (args.action === 'skip') {
    result = await service.skipTask(args.id)
  } else if (args.action === 'restore') {
    result = await service.restoreTask(args.id)
  } else if (args.action === 'delete') {
    result = await service.deleteTask(args.id)
  } else if (args.action === 'setCapacity') {
    result = await service.updateCapacity(args.capacity)
  } else {
    throw new TaskError('invalid', '未知的任务操作')
  }
  return {
    ok: true,
    ...result,
    today: service.todayKey(),
  }
}

function createCapacityTool(service) {
  return {
    name: 'daily_tasks_set_capacity',
    async execute(args = {}) {
      try {
        const result = await service.updateCapacity(args.capacity)
        return {
          ok: true,
          capacity: result.capacity,
          text: formatCapacity(result.capacity),
        }
      } catch (error) {
        if (error instanceof TaskError) return { ok: false, error: error.message }
        return { ok: false, error: error?.message ?? String(error) }
      }
    },
  }
}

export function createCodexServer(service, options = {}) {
  if (!(service instanceof TaskService)) {
    throw new TypeError('createCodexServer requires a TaskService instance')
  }
  const pluginRoot = options.pluginRoot ?? findPluginRoot()
  const version = options.version ?? readPluginVersion(pluginRoot)
  const iconDataUrl = options.iconDataUrl ?? readIconDataUrl(pluginRoot)
  const uiHtml = options.uiHtml ?? readUiHtml(pluginRoot)
  const coreTools = new Map(createDailyTaskTools(service).map((tool) => [tool.name, tool]))
  const capacityTool = createCapacityTool(service)
  const toolDefinitions = createToolDefinitions(service, { iconDataUrl })
  const resourceDefinition = createResourceDefinition()

  const server = new Server(
    { name: SERVER_NAME, version },
    {
      capabilities: {
        tools: { listChanged: false },
        resources: { subscribe: false, listChanged: false },
        prompts: { listChanged: false },
      },
      instructions:
        '日常任务工具与图形界面共用同一份本地 plan.json。修改前先用 daily_tasks_list 获取任务 id；'
        + '删除前确认标题和 id。用户需要直接操作时，可调用 daily_tasks_open 打开图形界面。',
    },
  )

  async function callTool(name, args = {}) {
    if (name === 'daily_tasks_open') {
      return toolResult({ ok: true, opened: true }, [{ type: 'text', text: '日常任务界面已打开。' }])
    }
    if (name === 'daily_tasks_ui_state') {
      try {
        const state = await service.getState()
        return toolResult({ ok: true, state, today: service.todayKey() })
      } catch (error) {
        return failResult(error)
      }
    }
    if (name === 'daily_tasks_ui_action') {
      try {
        return toolResult(await handleUiAction(service, args))
      } catch (error) {
        return failResult(error)
      }
    }
    if (name === 'daily_tasks_set_capacity') {
      const value = await capacityTool.execute(args)
      if (value.ok !== true) return toolResult(value, [{ type: 'text', text: `设置可用时段失败：${value.error}` }], true)
      return toolResult(
        { ok: true, capacity: value.capacity },
        [{ type: 'text', text: value.text }],
      )
    }
    const tool = coreTools.get(name)
    if (tool === undefined) {
      throw new Error(`Unknown tool: ${name}`)
    }
    const value = await tool.execute(args)
    const content = typeof tool.output?.render === 'function'
      ? tool.output.render(args, value)
      : jsonContent(value)
    return toolResult(value, content, value?.ok === false)
  }

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: toolDefinitions }))
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    try {
      return await callTool(request.params.name, request.params.arguments ?? {})
    } catch (error) {
      if (error instanceof TaskError) return failResult(error)
      return toolResult(
        { ok: false, error: { code: 'internal', message: error?.message ?? String(error) } },
        [{ type: 'text', text: `日常任务工具执行失败：${error?.message ?? error}` }],
        true,
      )
    }
  })
  server.setRequestHandler(ListResourcesRequestSchema, async () => ({ resources: [resourceDefinition] }))
  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    if (request.params.uri !== UI_URI) {
      throw new Error(`Unknown resource: ${request.params.uri}`)
    }
    return {
      contents: [
        {
          uri: UI_URI,
          mimeType: 'text/html;profile=mcp-app',
          text: uiHtml,
          _meta: widgetResourceMeta(),
        },
      ],
    }
  })
  server.setRequestHandler(ListResourceTemplatesRequestSchema, async () => ({ resourceTemplates: [] }))
  server.setRequestHandler(ListPromptsRequestSchema, async () => ({ prompts: [] }))

  return { server, callTool, toolDefinitions, resourceDefinition }
}

export async function runStdio() {
  const dataDir = process.env.DAILY_TASKS_DATA_DIR || undefined
  const service = new TaskService(dataDir ? { dataDir } : {})
  const { server } = createCodexServer(service)
  const transport = new StdioServerTransport()
  await server.connect(transport)
}

const isMain = process.argv[1] !== undefined
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  runStdio().catch((error) => {
    process.stderr.write(`dsh-daily-tasks MCP server failed: ${error?.stack ?? error}\n`)
    process.exitCode = 1
  })
}
