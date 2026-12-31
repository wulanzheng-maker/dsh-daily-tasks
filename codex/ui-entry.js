import React from 'react'
import { createRoot } from 'react-dom/client'
import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps/app-with-deps'

const APP_NAME = 'daily-tasks-ui'
const APP_VERSION = '0.5.4'
const BRIDGE_TIMEOUT_MS = 12_000

function pickLanguage(context) {
  const raw = typeof context?.locale === 'string' ? context.locale : navigator.language ?? ''
  return /^zh/i.test(raw) ? 'zh' : 'en'
}

let currentLang = pickLanguage({})
let renderMountedApp = null
let refreshAgentEntry = null

function updateDocument() {
  document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en'
  document.title = currentLang === 'zh' ? '日常任务' : 'Daily Tasks'
  refreshAgentEntry?.()
}

function applyHostContext(context, app) {
  if (!context) return
  if (context.theme) applyDocumentTheme(context.theme)
  if (context.styles?.variables) applyHostStyleVariables(context.styles.variables)
  if (context.styles?.css?.fonts) applyHostFonts(context.styles.css.fonts)
  const nextLang = pickLanguage(context)
  if (nextLang !== currentLang) {
    currentLang = nextLang
    updateDocument()
    renderMountedApp?.()
  }
}

function waitForConnect(app) {
  if (window.parent === window) {
    return Promise.reject(new Error('daily-tasks UI is not running inside an MCP Apps host'))
  }
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('MCP Apps host handshake timed out')), BRIDGE_TIMEOUT_MS)
  })
  return Promise.race([app.connect(), timeout]).finally(() => clearTimeout(timer))
}

function createBridge() {
  const app = new App(
    { name: APP_NAME, version: APP_VERSION },
    { availableDisplayModes: ['fullscreen'] },
    { autoResize: true },
  )
  app.addEventListener('hostcontextchanged', (context) => applyHostContext(context, app))

  const connectPromise = waitForConnect(app)
    .then(() => {
      applyHostContext(app.getHostContext(), app)
    })
    .catch((error) => {
      console.warn('[daily-tasks] MCP Apps bridge unavailable', error)
    })

  let latestState = null
  let latestToday = null

  async function callTool(name, args = {}) {
    await connectPromise
    const result = await app.callServerTool({ name, arguments: args })
    let payload
    if (result?.structuredContent !== undefined) {
      payload = result.structuredContent
    } else {
      const text = Array.isArray(result?.content)
        ? result.content.find((item) => item?.type === 'text')?.text
        : undefined
      if (typeof text === 'string') {
        try {
          payload = JSON.parse(text)
        } catch {
          payload = { ok: result?.isError !== true, text }
        }
      } else {
        throw new Error('日常任务服务返回了空结果')
      }
    }
    if (payload && typeof payload === 'object') {
      if (payload.state && typeof payload.state === 'object') latestState = payload.state
      if (typeof payload.today === 'string' && payload.today !== '') latestToday = payload.today
    }
    return payload
  }

  return {
    app,
    callTool,
    ready: connectPromise,
    getLatestState: () => latestState,
    getLatestToday: () => latestToday,
  }
}

function localTodayKey() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function summarizeTask(task) {
  const parts = [task.done ? '[已完成]' : '[待办]', task.title]
  if (task.startTime && task.endTime) parts.push(`${task.startTime}–${task.endTime}`)
  if (task.progress && task.progress.total > 0) parts.push(`子任务 ${task.progress.done}/${task.progress.total}`)
  return parts.join(' ')
}

function buildAgentPrompt(state, today) {
  const lines = []
  const date = today || localTodayKey()
  lines.push('我在 Codex 中使用「日常任务」。请先调用 daily_tasks_list 查看完整数据，再结合下面的快照帮我整理优先级和下一步安排。')
  lines.push('如果需要新增、拆解或调整任务，请直接调用 daily_tasks_* 工具完成（顺延/改期用 daily_tasks_reschedule，跳过或放弃用 daily_tasks_skip，恢复用 daily_tasks_restore），并在结束后简要告诉我改了什么。')
  lines.push('')
  lines.push(`今天：${date}`)
  if (state && Array.isArray(state.tasks)) {
    const daily = state.tasks
      .filter((task) => task.kind === 'daily' && task.date === date)
      .slice(0, 20)
    const weekly = state.tasks
      .filter((task) => task.kind === 'weekly' && !task.done)
      .slice(0, 12)
    const monthly = state.tasks
      .filter((task) => task.kind === 'monthly' && !task.done)
      .slice(0, 8)
    const overdue = state.tasks
      .filter((task) => task.kind === 'daily' && task.date < date && !task.done && !task.skipped)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .slice(0, 10)
    lines.push(`逾期待处理：${overdue.length === 0 ? '无' : overdue.map((task) =>
      `${summarizeTask(task)}（原定 ${task.date}${task.deferredCount > 0 ? `，已顺延 ${task.deferredCount} 次` : ''}）`).join('；')}`)
    lines.push(`今日任务：${daily.length === 0 ? '无' : daily.map(summarizeTask).join('；')}`)
    lines.push(`未完成周目标：${weekly.length === 0 ? '无' : weekly.map(summarizeTask).join('；')}`)
    lines.push(`未完成月目标：${monthly.length === 0 ? '无' : monthly.map(summarizeTask).join('；')}`)
  } else {
    lines.push('当前任务快照尚未加载，请直接读取后开始。')
  }
  return lines.join('\n')
}

function installAgentEntry(app, getLatestState, getLatestToday) {
  if (typeof document === 'undefined' || document.getElementById('dt-agent-entry') !== null) return
  const capabilities = app.getHostCapabilities()
  const canMessage = capabilities?.message?.text !== undefined
  const canUpdateContext = capabilities?.updateModelContext?.text !== undefined
    || capabilities?.updateModelContext?.structuredContent !== undefined
  if (!canMessage && !canUpdateContext) return

  const button = document.createElement('button')
  button.id = 'dt-agent-entry'
  button.type = 'button'
  button.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5 11.5 7l4.5 1.5-4.5 1.5L10 14.5 8.5 10 4 8.5 8.5 7 10 2.5Z"/><path d="m15.2 13 .6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6.6-1.7Z"/></svg><span></span>'

  const toast = document.createElement('div')
  toast.id = 'dt-agent-toast'
  toast.setAttribute('role', 'status')
  toast.hidden = true
  let toastTimer

  function refresh() {
    button.querySelector('span').textContent = currentLang === 'zh' ? '交给 Agent' : 'Ask Agent'
    button.title = currentLang === 'zh'
      ? '把当前任务快照发送到 Codex 当前会话'
      : 'Send the current task snapshot to this Codex conversation'
    button.setAttribute('aria-label', currentLang === 'zh'
      ? `交给 Agent：${button.title}`
      : `Ask Agent: ${button.title}`)
  }

  function showToast(message, isError = false) {
    clearTimeout(toastTimer)
    toast.textContent = message
    toast.dataset.error = isError ? '1' : '0'
    toast.hidden = false
    toastTimer = setTimeout(() => { toast.hidden = true }, 4200)
  }

  button.addEventListener('click', async () => {
    if (button.disabled) return
    button.disabled = true
    const prompt = buildAgentPrompt(getLatestState(), getLatestToday())
    try {
      if (canMessage) {
        await app.sendMessage({ role: 'user', content: [{ type: 'text', text: prompt }] })
      } else {
        await app.updateModelContext({ content: [{ type: 'text', text: prompt }] })
      }
      showToast(currentLang === 'zh' ? '已发送到当前 Agent 会话' : 'Sent to the current agent conversation')
    } catch (error) {
      showToast(currentLang === 'zh'
        ? '当前没有可用的 Agent 会话，请先在 Codex 中打开一个会话'
        : 'No agent conversation is available yet', true)
      console.warn('[daily-tasks] agent handoff failed', error)
    } finally {
      button.disabled = false
    }
  })

  document.body.append(toast, button)
  refreshAgentEntry = refresh
  refresh()
}

function statusForCode(code) {
  if (code === 'not-found') return 404
  if (code === 'conflict') return 409
  if (code === 'payload-too-large') return 413
  if (code === 'internal') return 500
  return 400
}

function installFetchBridge(callTool) {
  const originalFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null

  window.fetch = async (input, init = {}) => {
    const rawUrl = typeof input === 'string' ? input : input?.url ?? ''
    const match = /(?:^|\/)api\/daily-tasks\/(state|action)(?:[?#]|$)/.exec(rawUrl)
    if (match === null) {
      if (originalFetch !== null) return originalFetch(input, init)
      throw new Error('fetch unavailable')
    }

    const endpoint = match[1]
    let payload
    if (endpoint === 'state') {
      payload = await callTool('daily_tasks_ui_state', {})
    } else {
      let body = {}
      if (typeof init.body === 'string' && init.body.trim() !== '') body = JSON.parse(init.body)
      payload = await callTool('daily_tasks_ui_action', body)
    }

    const ok = payload?.ok === true
    const status = ok ? 200 : statusForCode(payload?.error?.code)
    return {
      ok,
      status,
      async json() {
        return payload
      },
    }
  }
}

function createPluginContext() {
  let mainComponent = null
  const noop = () => {}
  const context = {
    effect(effect) {
      const dispose = effect()
      return typeof dispose === 'function' ? dispose : noop
    },
    locale: {
      getLocale: () => currentLang,
      getSnapshot: () => currentLang,
      register: () => noop,
      subscribe: () => noop,
    },
    slots: {
      inject(_name, callback) {
        callback()
        return noop
      },
      register(metadata, component) {
        if (metadata?.name === 'main') mainComponent = component
        return noop
      },
    },
  }
  return {
    context,
    getMainComponent: () => mainComponent,
  }
}

async function boot() {
  updateDocument()
  const { app, callTool, ready, getLatestState, getLatestToday } = createBridge()
  installFetchBridge(callTool)

  let pluginDefinition = null
  window.__ModuleLoader__ = {
    load(definition) {
      pluginDefinition = definition
    },
  }

  await import('../client.js')
  if (pluginDefinition === null || typeof pluginDefinition.factory !== 'function') {
    throw new Error('无法加载日常任务界面模块')
  }

  const plugin = pluginDefinition.factory((id) => {
    if (id === 'react') return React
    throw new Error(`Unsupported UI dependency: ${id}`)
  })
  const { context, getMainComponent } = createPluginContext()
  plugin.apply(context)

  const container = document.getElementById('root')
  if (container === null) throw new Error('Missing #root container')
  const root = createRoot(container)
  renderMountedApp = () => {
    const MainComponent = getMainComponent()
    if (MainComponent === null) throw new Error('日常任务界面未注册主视图')
    root.render(React.createElement(MainComponent, { ctx: context, lang: currentLang }))
  }
  renderMountedApp()

  void ready.then(() => installAgentEntry(app, getLatestState, getLatestToday))

  if (typeof document !== 'undefined') {
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        document.dispatchEvent(new Event('visibilitychange'))
      }
    }, 5_000)
  }
}

boot().catch((error) => {
  console.error('[daily-tasks] UI failed to start', error)
  const container = document.getElementById('root')
  if (container !== null) {
    container.innerHTML = ''
    const box = document.createElement('div')
    box.setAttribute('role', 'alert')
    box.style.cssText = 'padding: 24px; font: 14px/1.6 system-ui, sans-serif; color: #b91c1c;'
    box.textContent = `日常任务界面加载失败：${error?.message ?? String(error)}`
    container.appendChild(box)
  }
})
