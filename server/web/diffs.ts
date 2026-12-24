import type { BaseServer } from '@logux/server'

import { $diffs, $fileDiffs } from '../../common/stores.ts'
import type { ChangeId } from '../../common/types.ts'
import { setSecurityHeaders } from './security.ts'

export function serveDiffs(server: BaseServer): void {
  server.http('GET', '/diff', (req, res) => {
    setSecurityHeaders(res)
    let params = new URL(req.url!, 'http://localhost').searchParams
    let id = params.get('change') as ChangeId
    let file = $fileDiffs.get()[id]?.[Number(params.get('file'))]
    if (file) {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end($diffs.get()[id]!.slice(file.start, file.end))
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' })
      res.end('Not found\n')
    }
  })
}
