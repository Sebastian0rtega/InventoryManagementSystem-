import { createServer } from 'node:http'

const responses = new Map([
  ['/', [200, 'text/html', '<main>fixture</main>']],
  ['/healthz', [200, 'text/plain', 'ok\n']],
  ['/api/health', [200, 'application/json', '{"status":"ok"}']],
  ['/api/health/database', [200, 'application/json', '{"status":"connected"}']],
  ['/api/dashboard/summary', [401, 'application/json', '{"error":"UNAUTHORIZED"}']],
])

createServer((request, response) => {
  const [status, contentType, body] =
    responses.get(request.url ?? '') ?? [404, 'text/plain', 'missing']
  response.writeHead(status, { 'content-type': contentType })
  response.end(body)
}).listen(4174, '127.0.0.1')