import { createDailyTaskRoutes, API_PREFIX } from './lib/routes.js'
import { TaskService } from './lib/task-service.js'
import { createDailyTaskTools } from './lib/tools.js'

const VERSION = '0.5.1'

export function apply(ctx) {
  const service = new TaskService()

  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => {
      const dispose = webCtx.webServer.register(createDailyTaskRoutes(service, webCtx.logger, { version: VERSION }))
      webCtx.logger?.info?.(`dsh-daily-tasks: 注册了 ${API_PREFIX} 路由`)
      return dispose
    }, 'dsh-daily-tasks: web route')
  })

  ctx.inject(['tools'], (toolCtx) => {
    toolCtx.effect(() => {
      const tools = createDailyTaskTools(service)
      const disposers = tools.map((tool) => toolCtx.tools.register(tool))
      toolCtx.logger?.info?.(`dsh-daily-tasks: 注册了 ${tools.length} 个 Agent 工具`)
      return () => {
        for (const dispose of disposers) {
          try {
            dispose?.()
          } catch {
            /* unloading must not throw */
          }
        }
      }
    }, 'dsh-daily-tasks: agent tools')
  })
}
