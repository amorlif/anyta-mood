import { bearer, handleOptions, readBody, sendJson } from '../server/httpUtil.mjs'
import { dispatchPair } from '../server/pairHandlers.mjs'

export default async function handler(req, res) {
  try {
    if (handleOptions(req, res)) return
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
    const pathname = url.pathname.startsWith('/api/')
      ? url.pathname
      : `/api/${(req.query?.path || []).join('/')}`
    const body = ['POST', 'PUT', 'PATCH'].includes(req.method || '') ? await readBody(req) : {}
    const result = await dispatchPair(req, pathname, bearer(req), body)
    return sendJson(res, result.status, result.body)
  } catch (error) {
    console.error(error)
    if (!res.headersSent) sendJson(res, 500, { error: 'server_error' })
  }
}
