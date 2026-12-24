import { deepEqual, equal } from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import { indexDiff, splitRows } from '../../common/diff.ts'
import type { FileDiffs } from '../../common/stores.ts'
import { type Diff, diffType } from '../../common/types.ts'
import {
  cliJson,
  removePackages,
  removeProject,
  startProject,
  updatePackage
} from './utils.ts'

const PACKAGE = '{"name":"evil","version":"1.0.0"}'

async function loadDiff(
  before: Record<string, string>,
  after: Record<string, string>
): Promise<{ diff: Diff; files: FileDiffs }> {
  await updatePackage(
    { 'package.json': PACKAGE, ...before },
    { 'package.json': PACKAGE, ...after }
  )
  let [change] = await cliJson('--changed')
  let diff = diffType(change!.diff)
  return { diff, files: indexDiff(diff) }
}

beforeEach(async () => {
  await startProject()
})

afterEach(async () => {
  await removeProject()
  await removePackages()
})

test('detects files in diff', async () => {
  let text = 'line\n'.repeat(10)
  let { files } = await loadDiff(
    {
      'binary.bin': '\0before',
      'change with space.js': 'a\n',
      'deleted.js': 'deleted\n',
      'old.js': text,
      'lib/moved.js': text + 'moved\n'
    },
    {
      'added.js': 'a\n',
      'b/added.js': 'b\n',
      'binary.bin': '\0after',
      'change with space.js': 'diff --git a/fake.js b/fake.js\n@@ -1 +1 @@\n',
      'dist/moved.js': text + 'moved\n',
      'empty.js': '',
      'new.js': text + 'line\n',
      '\u{444}.js': 'a\n'
    }
  )
  deepEqual(
    files.map(i => {
      return i.status === 'renamed'
        ? [i.status, i.oldName, i.name]
        : [i.status, i.name]
    }),
    [
      ['added', 'added.js'],
      ['added', 'b/added.js'],
      ['changed', 'binary.bin'],
      ['changed', 'change with space.js'],
      ['deleted', 'deleted.js'],
      ['renamed', 'lib/moved.js', 'dist/moved.js'],
      ['added', 'empty.js'],
      ['renamed', 'old.js', 'new.js'],
      ['added', '\u{444}.js']
    ]
  )
})

test('shows every character of big files', async () => {
  let contents = {
    'emoji.js': '\u{1F469}'.repeat(1000) + '\n',
    'last.js': 'a\nb',
    'minified.js': 'a'.repeat(1_000_000) + '\n',
    'return.js': 'a\rb\r\nc\r\r\n',
    'rows.js': 'let a = 1\n'.repeat(100_000)
  }
  let { diff, files } = await loadDiff({}, contents)
  equal(files.length, 5)
  for (let file of files) {
    let rows = splitRows(diff.slice(file.start, file.end))
    equal(rows.length, file.rows)
    equal(
      rows.every(i => i.text.length <= 200 && i.text.isWellFormed()),
      true
    )
    equal(
      rows
        .filter(i => i.type === 'added')
        .map(i => (i.wrapped ? '' : '\n') + i.text)
        .join('')
        .slice(1),
      contents[file.name as keyof typeof contents]
        .replaceAll('\r\n', '\n')
        .replace(/\n$/, '')
    )
  }
})

test('finds changes inside line', async () => {
  let { diff, files } = await loadDiff(
    { 'index.js': 'let a = 1\nlet same = 1\nfunction one() {}\n' },
    { 'index.js': 'let a = 200\nlet same = 1\nimport "./two.js"\n' }
  )
  deepEqual(
    splitRows(diff.slice(files[0]!.start, files[0]!.end))
      .slice(1)
      .map(i => [i.type, i.changed && i.text.slice(...i.changed)]),
    [
      ['deleted', '1'],
      ['added', '200'],
      ['context', false],
      ['deleted', false],
      ['added', false]
    ]
  )
})
