#!/usr/bin/env node
// Tiny zero-dependency local save API for the seed form (dev only).
import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.DEV_API_PORT ?? 3001)
const ORIGIN = process.env.DEV_API_ORIGIN ?? 'http://localhost:3000'
const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data')
const ARTEN = path.join(DATA, 'arten')
const ID_RE = /^[a-z0-9-]+$/

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x')
  const send = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' })
    res.end(JSON.stringify(obj))
  }
  if (req.method === 'OPTIONS') return send(204, {})
  if (req.method === 'GET' && url.pathname === '/api/ping') return send(200, { ok: true })
  if (req.method === 'GET' && url.pathname === '/api/arten') {
    try {
      const out = []
      for (const f of (await fs.readdir(ARTEN)).filter((x) => x.endsWith('.json')).sort())
        out.push(JSON.parse(await fs.readFile(path.join(ARTEN, f), 'utf8')))
      return send(200, out)
    } catch (e) {
      return send(500, { error: String(e?.message ?? e) })
    }
  }
  if (req.method === 'POST' && url.pathname === '/api/arten') {
    try {
      let body = ''
      for await (const c of req) { body += c; if (body.length > 2e6) return send(413, { error: 'zu groß' }) }
      const rec = JSON.parse(body)
      if (!rec || typeof rec.art !== 'string' || !ID_RE.test(rec.art)) return send(400, { error: 'Ungültige art' })
      await fs.mkdir(ARTEN, { recursive: true })
      const file = path.join(ARTEN, `${rec.art}.json`)
      const overwrite = url.searchParams.get('overwrite') === '1'
      const exists = await fs.access(file).then(() => true, () => false)
      if (exists && !overwrite) return send(409, { error: `arten/${rec.art}.json existiert bereits` })
      const tmp = `${file}.${process.pid}.tmp`
      await fs.writeFile(tmp, JSON.stringify(rec, null, 1) + '\n')
      await fs.rename(tmp, file)
      return send(200, { ok: true, art: rec.art })
    } catch (e) {
      return send(400, { error: String(e?.message ?? e) })
    }
  }
  if (req.method === 'POST' && url.pathname === '/api/seeds') {
    try {
      let body = ''
      for await (const c of req) { body += c; if (body.length > 2e6) return send(413, { error: 'zu groß' }) }
      const rec = JSON.parse(body)
      if (!rec || typeof rec.id !== 'string' || !ID_RE.test(rec.id)) return send(400, { error: 'Ungültige id' })
      const file = path.join(DATA, `${rec.id}.json`)
      const overwrite = url.searchParams.get('overwrite') === '1'
      const exists = await fs.access(file).then(() => true, () => false)
      if (exists && !overwrite) return send(409, { error: `${rec.id}.json existiert bereits` })
      const tmp = `${file}.${process.pid}.tmp`
      await fs.writeFile(tmp, JSON.stringify(rec, null, 1) + '\n')
      await fs.rename(tmp, file)
      return send(200, { ok: true, id: rec.id })
    } catch (e) {
      return send(400, { error: String(e?.message ?? e) })
    }
  }
  send(404, { error: 'not found' })
})
server.listen(PORT, () => console.log(`dev-api listening on http://localhost:${PORT} -> ${DATA}`))
