import { strict as assert } from 'node:assert'
import { afterEach, beforeEach, test } from 'node:test'
import { setTimeout } from 'node:timers/promises'

import { subprotocol } from '../../common/api.ts'
import { IS_DEV } from '../env.ts'
import {
  cliJson,
  killBackgroundProcess,
  removePackages,
  removeProject,
  run,
  startInBackground,
  startProject,
  updatePackage
} from './utils.ts'

beforeEach(async () => {
  await startProject()
})

afterEach(async () => {
  await killBackgroundProcess()
  await removeProject()
  await removePackages()
})

test('starts web server with --web and makes HTTP requests', async () => {
  if (IS_DEV) await run(`cd ${import.meta.dirname} && node --run build:web`)
  await startInBackground(['--web'])

  let response = await fetch('http://localhost:31337/')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'text/html')
  let html = await response.text()
  assert.match(html, /<title>Multiocular<\/title>/)

  let jsMatch = html.match(/src="([^"]+)/)
  assert.ok(jsMatch, 'Should find script src in HTML')
  let jsPath = jsMatch[1]

  let jsResponse = await fetch(`http://localhost:31337${jsPath}`)
  assert.equal(jsResponse.status, 200)

  let notFoundResponse = await fetch('http://localhost:31337/nonexistent.js')
  assert.equal(notFoundResponse.status, 404)

  for (let path of [
    '/',
    '/index.html',
    '/icon.svg',
    jsPath,
    '/diff',
    '/nonexistent.js'
  ]) {
    let { headers } = await fetch(`http://localhost:31337${path}`)
    let csp = headers.get('content-security-policy') || ''
    assert.match(csp, /default-src 'none'/, path)
    assert.match(csp, /base-uri 'none'/, path)
    assert.match(csp, /script-src 'self'/, path)
    assert.match(csp, /img-src 'self';/, path)
    assert.equal(headers.get('x-content-type-options'), 'nosniff', path)
  }
})

async function connectFrom(origin: string): Promise<string> {
  let options: object = { headers: { origin } }
  let ws = new WebSocket('ws://localhost:31337/', options as string[])
  let answer = await new Promise<string>((resolve, reject) => {
    ws.addEventListener('error', reject)
    ws.addEventListener('open', () => {
      ws.send(
        JSON.stringify(['connect', 7, 'reviewer:test:1', 0, { subprotocol }])
      )
    })
    ws.addEventListener('message', event => {
      let message = String(event.data)
      if (!message.startsWith('["headers"')) resolve(message)
    })
  })
  ws.close()
  return answer
}

test('does not allow other websites to connect', async () => {
  await startInBackground(['--web'])
  assert.match(await connectFrom('http://localhost:31337'), /^\["connected"/)
  assert.match(await connectFrom('http://localhost:8080'), /wrong-credentials/)
  assert.match(await connectFrom('https://example.com'), /wrong-credentials/)
  assert.match(await connectFrom('null'), /wrong-credentials/)
})

test('loads diff by files', async () => {
  await updatePackage({ 'index.js': 'a\n' }, { 'index.js': 'b\rc\n' })
  let [change] = await cliJson('--changed')
  await startInBackground(['--web', '--changed'])

  let url = new URL('http://localhost:31337/diff')
  url.searchParams.set('change', `npm:evil@${change!.before}>${change!.after}`)
  url.searchParams.set('file', '0')
  let response = await fetch(url)
  while (response.status === 404) {
    await setTimeout(100)
    response = await fetch(url)
  }
  assert.equal(response.status, 200)
  assert.equal(
    response.headers.get('content-type'),
    'text/plain; charset=utf-8'
  )
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(await response.text(), '@@ -1 +1 @@\n-a\n+b\rc\n')

  url.searchParams.set('file', '100')
  assert.equal((await fetch(url)).status, 404)
  assert.equal((await fetch('http://localhost:31337/diff')).status, 404)
})

test('shows correct port in output when using --port argument', async () => {
  let output = await startInBackground(['--web', '--port 8080'])
  assert.match(output, /:8080/)
})
