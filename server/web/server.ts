import { Server, type ServerClient } from '@logux/server'

import { subprotocol } from '../../common/api.ts'
import { serverURL, type ServerURL } from '../../common/types.ts'
import type { Config } from '../cli/args.ts'
import { printUrl } from '../cli/print.ts'
import { IS_DEV, LOCAL } from '../env.ts'
import { serveAssets } from './assets.ts'
import { serveDiffs } from './diffs.ts'
import { syncStores } from './sync.ts'

const DEV_ORIGIN = 'http://localhost:31338'

function isAllowed({ host, origin }: ServerClient['httpHeaders']): boolean {
  if (!origin) return true
  if (IS_DEV && origin === DEV_ORIGIN) return true
  return URL.parse(origin)?.host === host
}

export function startWebServerIfNecessary(
  config: Config
): Promise<false | ServerURL> {
  return new Promise(resolve => {
    if (config.output === 'web') {
      let server = new Server({
        host: '0.0.0.0',
        minSubprotocol: subprotocol,
        port: config.port,
        subprotocol
      })
      if (!config.debug) {
        server.logger.debug = () => {}
        server.logger.info = () => {}
        server.logger.warn = () => {}
      }
      server.auth(({ client }) => LOCAL && isAllowed(client.httpHeaders))
      serveDiffs(server)
      serveAssets(server)
      syncStores(server)

      server.listen().then(() => {
        let port = server.options.port as number
        let url = serverURL('http://', 'localhost', port)
        printUrl(url)
        resolve(url)
      })
    } else {
      resolve(false)
    }
  })
}
