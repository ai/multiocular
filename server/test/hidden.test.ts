import { match } from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import {
  cliGood,
  cliJsonMatch,
  removePackages,
  removeProject,
  startProject,
  updatePackage
} from './utils.ts'

beforeEach(async () => {
  await startProject()
})

afterEach(async () => {
  await removeProject()
  await removePackages()
})

test('shows code hidden by invisible characters', async () => {
  await updatePackage(
    { 'index.js': 'let a = 1\n' },
    {
      'index.js': [
        '// carriage return\rrun(1)',
        '// line separator\u{2028}run(2)',
        '// terminal\u{1B}[2K',
        '// bidirectional\u{202E}',
        'let secret = "\u{E0100}\u{FE0F}"',
        'let emoji = "\u{26A0}\u{FE0F} \u{1F469}\u{200D}\u{1F4BB}"',
        '// Windows\r',
        ''
      ].join('\n')
    }
  )
  let output = await cliGood('--text', '--changed')
  match(output, /\+\/\/ carriage return<U\+000D>run\(1\)\n/)
  match(output, /\+\/\/ line separator<U\+2028>run\(2\)\n/)
  match(output, /\+\/\/ terminal<U\+001B>\[2K\n/)
  match(output, /\+\/\/ bidirectional<U\+202E>\n/)
  match(output, /\+let secret = "<U\+E0100><U\+FE0F>"\n/)
  match(output, /\+let emoji = "[^<]+"\n/)
  match(output, /\+\/\/ Windows\r?\n/)
})

test('keeps non-ASCII characters in big diffs', async () => {
  await updatePackage(
    { 'index.js': '' },
    { 'index.js': ('\u{43F}'.repeat(99) + '\n').repeat(5000) }
  )
  await cliJsonMatch([{ diff: /^[^\u{FFFD}]+$/u, name: 'evil' }], '--changed')
})
