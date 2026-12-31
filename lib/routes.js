import { TaskError } from './task-service.js'

export const API_PREFIX = '/api/daily-tasks'
export const ROUTE_AUTH = 'anonymous'

const MAX_BODY_BYTES = 1024 * 1024

function isLoopbackAddress(address) {
  return address === '::1' || /^127\./.test(address) || /^::ffff:127\./i.test(address)
}

/**
 * The data is deliberately local. The DSH connection fence still checks the
 * trusted Host/Origin before anonymous routes; this is the second, explicit
 * check for a non-loopback caller.
 */
export function isLocalRequest(request) {
  if (!isLoopbackAddress(request.socket?.remoteAddress ?? '')) return false
  if (request.headers['sec-fetch-site'] === 'cross-site') return false

  let host
  try {
    host = new URL(`http://${request.headers.host ?? ''}`).hostname
  } catch {
    return false
  }
  if (!(host === 'localhost' || host === '::1' || host === '[::1]' || /^127\./.test(host))) return false

  const origin = request.headers.origin
  if (typeof origin === 'string' && origin !== '') {
    try {
      const originUrl = new URL(origin)
      if (originUrl.host !== request.headers.host) return false
    } catch {
      return false
    }
  }
  return true
}

function sendJson(response, status, payload, headOnly = false) {
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  if (headOnly) {
    response.end()
    return
  }
  response.end(JSON.stringify(payload))
}

function statusForCode(code) {
  if (code === 'not-found') return 404
  if (code === 'conflict') return 409
  if (code === 'payload-too-large') return 413
  return 400
}

async function readJsonBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      throw new TaskError('payload-too-large', `请求体不能超过 ${MAX_BODY_BYTES} 字节`)
    }
    chunks.push(chunk)
  }
  if (size === 0) return {}
  let parsed
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch (error) {
    throw new TaskError('invalid', `请求体不是合法 JSON：${error?.message ?? error}`)
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TaskError('invalid', '请求体必须是 JSON 对象')
  }
  return parsed
}

function sendError(response, error, headOnly = false) {
  if (error instanceof TaskError) {
    sendJson(response, statusForCode(error.code), {
      ok: false,
      error: { code: error.code, message: error.message },
    }, headOnly)
    return
  }
  sendJson(response, 500, {
    ok: false,
    error: { code: 'internal', message: '日常任务保存失败，请查看宿主日志' },
  }, headOnly)
}

/**
 * One prefix route owns both `/state` (GET) and `/action` (POST), so there is
 * only one path in the webServer route table.
 */
export function createDailyTaskRoutes(service, logger, options = {}) {
  const version = options.version ?? '0.5.3'
  return {
    kind: 'prefix',
    path: API_PREFIX,
    auth: ROUTE_AUTH,
    async handler(request, response) {
      const headOnly = request.method === 'HEAD'
      try {
        if (!isLocalRequest(request)) {
          sendJson(response, 403, {
            ok: false,
            error: { code: 'forbidden', message: '日常任务只接受本机页面请求' },
          }, headOnly)
          return
        }

        const url = new URL(request.url ?? API_PREFIX, 'http://localhost')
        const path = url.pathname

        if (request.method === 'GET' || request.method === 'HEAD') {
          if (path === `${API_PREFIX}/state`) {
            sendJson(response, 200, {
              ok: true,
              state: await service.getState(),
              today: service.todayKey(),
            }, headOnly)
            return
          }
          if (path === `${API_PREFIX}/health`) {
            sendJson(response, 200, {
              ok: true,
              plugin: 'dsh-daily-tasks',
              version,
              today: service.todayKey(),
            }, headOnly)
            return
          }
        }

        if (request.method === 'POST' && path === `${API_PREFIX}/action`) {
          const body = await readJsonBody(request)
          let result
          if (body.action === 'create') {
            result = await service.createTask(body.task ?? {})
          } else if (body.action === 'update') {
            result = await service.updateTask(body.id, body.patch ?? {})
          } else if (body.action === 'setDone') {
            result = await service.setDone(body.id, body.done)
          } else if (body.action === 'reschedule') {
            result = await service.rescheduleTask(body.id, { date: body.date, shiftChain: body.shiftChain })
          } else if (body.action === 'skip') {
            result = await service.skipTask(body.id)
          } else if (body.action === 'restore') {
            result = await service.restoreTask(body.id)
          } else if (body.action === 'delete') {
            result = await service.deleteTask(body.id)
          } else if (body.action === 'setCapacity') {
            result = await service.updateCapacity(body.capacity)
          } else {
            throw new TaskError('invalid', '未知的任务操作')
          }
          sendJson(response, 200, { ok: true, ...result })
          return
        }

        sendJson(response, 404, {
          ok: false,
          error: { code: 'not-found', message: '未知的日常任务接口' },
        })
      } catch (error) {
        if (!(error instanceof TaskError)) {
          logger?.warn?.(`dsh-daily-tasks: ${request.method} ${request.url} 失败：${error?.stack ?? error}`)
        }
        sendError(response, error, headOnly)
      }
    },
  }
}
