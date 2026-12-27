// Local preview of the bundled app. Keep network access on loopback.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const host = '127.0.0.1'
const port = 5173
const base = 'http://' + host + ':' + port
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const app = createServer(async (req, res) => {
  const fail = (status, detail) => {
    res.writeHead(status, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ detail }))
  }
  if (
    req.headers.host !== host + ':' + port ||
    (req.headers.origin && req.headers.origin !== base)
  )
    return fail(403, 'Local access only')
  const path = req.url.split('?')[0]
  if (
    (path === '/api/chat' && req.method === 'POST') ||
    (path === '/health' && req.method === 'GET')
  ) {
    try {
      let body
      if (req.method === 'POST') {
        if (!req.headers['content-type']?.startsWith('application/json'))
          return fail(415, 'JSON required')
        req.setEncoding('utf8')
        body = ''
        for await (const chunk of req) {
          body += chunk
          if (body.length > 16384) return fail(413, 'Request too large')
        }
      }
      const response = await fetch('http://127.0.0.1:8000' + path, {
        method: req.method,
        body,
        headers: { 'content-type': 'application/json' },
        signal: AbortSignal.timeout(path === '/health' ? 4000 : 89000),
        redirect: 'error',
      })
      const data = await response.text()
      res.writeHead(response.status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      })
      return res.end(data)
    } catch {
      return fail(502, 'FastAPI is unavailable')
    }
  }
  if (
    req.method !== 'GET' ||
    !/^\/(?:index\.html|finbase\.svg|assets\/[\w-]+\.(?:woff2|js|css))?$/.test(path)
  )
    return fail(404, 'Unknown route')
  const file = path === '/' ? '/index.html' : path
  try {
    const data = await readFile(new URL('./dist' + file, import.meta.url))
    res.writeHead(200, {
      'Content-Type': mime[extname(file)],
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    })
    res.end(data)
  } catch {
    fail(404, 'Missing asset. Run npm.cmd ci and npm.cmd run build in frontend.')
  }
})
app.on('error', (e) => {
  console.error(
    e.code === 'EADDRINUSE' ? 'Port 5173 is busy. Stop the old frontend first.' : e.message,
  )
  process.exitCode = 1
})
app.listen(port, host, () =>
  console.log('Open ' + base + ' in your browser. Use Ctrl+C to stop.'),
)
