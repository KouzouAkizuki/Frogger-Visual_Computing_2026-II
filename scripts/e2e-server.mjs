// Servidor estático efímero para las pruebas E2E .

import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PUERTO = Number(process.argv[2] || process.env.E2E_PORT || 8021)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PUERTO}`)
    let ruta = decodeURIComponent(url.pathname)
    if (ruta.endsWith('/')) ruta += 'index.html'
    const archivo = path.normalize(path.join(RAIZ, ruta))

    if (!archivo.startsWith(RAIZ)) {
      res.writeHead(403).end('Forbidden')
      return
    }

    const info = await stat(archivo)
    const final = info.isDirectory() ? path.join(archivo, 'index.html') : archivo
    const contenido = await readFile(final)
    const tipo = MIME[path.extname(final).toLowerCase()] || 'application/octet-stream'
    res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-store' })
    res.end(contenido)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('404 Not Found')
  }
})

server.listen(PUERTO, () => {
  console.log(`e2e-server escuchando en http://localhost:${PUERTO}/ (raíz: ${RAIZ})`)
})