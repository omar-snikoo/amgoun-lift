// Serveur de prévisualisation local. Seuls les fichiers du site sont accessibles.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const published = process.argv.includes('--dist')
const root = new URL(published ? './dist/' : './', import.meta.url)
const port = Number(process.env.PORT || (published ? 8081 : 8080))
const types = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml',
  webp: 'image/webp', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8',
  xml: 'application/xml; charset=utf-8'
}

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost')
    const name = pathname === '/' ? '/index.html' : pathname
    if (!/^\/((index|ar|en)\.html|robots\.txt|sitemap\.xml|(assets|css|js)\/[\w./-]+)$/.test(name)) {
      throw Error('Chemin inconnu')
    }
    const file = await readFile(new URL('.' + name, root))
    response.writeHead(200, { 'Content-Type': types[name.split('.').pop()] || 'application/octet-stream' })
    response.end(file)
  } catch {
    response.writeHead(404).end('404')
  }
}).listen(port, '127.0.0.1', () => console.log('AMGOUN LIFT • http://127.0.0.1:' + port))

