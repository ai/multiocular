import { doesNotMatch, match } from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import {
  cliGood,
  cliJsonMatch,
  removePackages,
  removeProject,
  startProject,
  updatePackage,
  writeProjectFile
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

test('shows code hidden by binary data', async () => {
  let png = Buffer.from('89504e470d0a1a0a', 'hex')
  let code = 'let a = 1\n'.repeat(40)
  await writeProjectFile('.gitattributes', '*.js -diff\n')
  await updatePackage(
    { 'data.png': code, 'zero.js': 'let a = 1\n' },
    {
      'attributes.js': 'run("attributes")\n',
      'fake.png': 'run("extension")\n',
      'invalid.js': Buffer.concat([
        Buffer.from('// '),
        png,
        Buffer.from('\0\nrun("invalid")\n')
      ]),
      'package.tgz': 'run("tarball")\n',
      'renamed.js': code + 'run("renamed")\n',
      'zero.js': '// \0\nrun("zero")\n'
    }
  )
  let output = await cliGood('--text', '--changed')
  match(output, /\+run\("attributes"\)\n/)
  match(output, /\+run\("extension"\)\n/)
  match(output, /\+run\("invalid"\)\n/)
  match(output, /\+run\("tarball"\)\n/)
  match(output, /\+run\("renamed"\)\n/)
  match(output, /\+\/\/ <U\+0000>\n\+run\("zero"\)\n/)
})

test('describes binary files', async () => {
  let elf = Buffer.concat([
    Buffer.from('7f454c46ff', 'hex'),
    Buffer.alloc(2000)
  ])
  await updatePackage(
    { 'logo.png': Buffer.from('89504e4701', 'hex') },
    {
      'addon.node': elf,
      'bin/tool': elf,
      'lib.so.1.2': elf,
      'logo.png': Buffer.from('89504e470102', 'hex')
    }
  )
  let output = await cliGood('--text', '--changed')
  match(output, /-Binary file, 5 bytes, SHA-256: [\da-f]{64}\n/)
  match(output, /\+Binary file, 6 bytes, SHA-256: [\da-f]{64}\n/)
  for (let name of ['addon.node', 'bin/tool', 'lib.so.1.2']) {
    match(
      output,
      new RegExp(
        `\\+\\+\\+ b/${name}\n@@.*\n` +
          '\\+Warning: binary file, which can contain code, ' +
          '2,005 bytes, SHA-256: [\\da-f]{64}\\n'
      )
    )
  }
  doesNotMatch(output, /Binary files|U\+/)
})
