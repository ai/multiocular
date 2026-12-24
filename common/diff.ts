import { showInvisible } from './invisible.ts'
import type { FileDiff, FileDiffs } from './stores.ts'
import {
  type Diff,
  type DiffOffset,
  type FileContent,
  filePathType,
  type RowCount
} from './types.ts'

const ROW_LENGTH = 200

const HEADER = 'diff --git '
const BEFORE = /^--- ("?)(?:\/?a\/)?(.+?)\1\t?$/m
const AFTER = /^\+\+\+ ("?)(?:\/?b\/)?(.+?)\1\t?$/m
const RENAME_FROM = /^rename from ("?)\/?(.+?)\1$/m
const RENAME_TO = /^rename to ("?)\/?(.+?)\1$/m
const SAME_NAME = /^diff --git ("?)a\/(.+)\1 \1b\/\2\1$/m

const ROW_TYPES: Record<string, Row['type']> = {
  ' ': 'context',
  '@': 'hunk',
  '+': 'added',
  '-': 'deleted'
}

type Range = [from: number, to: number]

export type Row = {
  changed: false | Range
  text: FileContent
  type: 'added' | 'context' | 'deleted' | 'hunk' | 'info'
  wrapped: boolean
}

type Line = Pick<Row, 'changed' | 'type'> & { from: number; to: number }

function isHighSurrogate(text: string, index: number): boolean {
  let code = text.charCodeAt(index)
  return code >= 0xd800 && code <= 0xdbff
}

function* readLines(
  text: string,
  start: number,
  end: number
): Generator<Line, void> {
  while (start < end) {
    let next = text.indexOf('\n', start)
    if (next === -1 || next > end) next = end
    let type = ROW_TYPES[text[start]!] ?? 'info'
    let from = type === 'hunk' || type === 'info' ? start : start + 1
    let isCRLF = next > from && text[next - 1] === '\r'
    yield { changed: false, from, to: isCRLF ? next - 1 : next, type }
    start = next + 1
  }
}

function* readRows(text: string, { from, to }: Line): Generator<Range, void> {
  do {
    let end = Math.min(from + ROW_LENGTH, to)
    if (end < to && isHighSurrogate(text, end - 1)) end -= 1
    yield [from, end]
    from = end
  } while (from < to)
}

function countRows(text: string, start: number, end: number): RowCount {
  let count = 0
  for (let line of readLines(text, start, end)) {
    for (let _ of readRows(text, line)) count += 1
  }
  return count as RowCount
}

function decodeName(name: string): string {
  return name.replaceAll(/(?:\\[0-3][0-7]{2})+/g, bytes =>
    new TextDecoder().decode(
      Uint8Array.from(bytes.slice(1).split('\\'), i => parseInt(i, 8))
    )
  )
}

function findName(header: string, ...patterns: RegExp[]): string {
  for (let pattern of patterns) {
    let match = header.match(pattern)
    if (match && match[2] !== '/dev/null') {
      return showInvisible(match[1] ? decodeName(match[2]!) : match[2]!)
    }
  }
  return ''
}

function indexFile(diff: Diff, start: number, end: number): FileDiff {
  let hunks = start
  while (hunks < end && !diff.startsWith('@@ ', hunks)) {
    hunks = diff.indexOf('\n', hunks) + 1 || end
  }
  let header = diff.slice(start, hunks)
  if (hunks >= end) hunks = Math.min(start + header.indexOf('\n') + 1, end)

  let file = {
    end: end as DiffOffset,
    name: filePathType(findName(header, AFTER, BEFORE, RENAME_TO, SAME_NAME)),
    rows: countRows(diff, hunks, end),
    start: hunks as DiffOffset
  }
  if (header.includes('\nrename to ')) {
    return {
      ...file,
      oldName: filePathType(findName(header, BEFORE, RENAME_FROM)),
      status: 'renamed'
    }
  } else if (header.includes('\nnew file mode ')) {
    return { ...file, status: 'added' }
  } else if (header.includes('\ndeleted file mode ')) {
    return { ...file, status: 'deleted' }
  } else {
    return { ...file, status: 'changed' }
  }
}

export function indexDiff(diff: Diff): FileDiffs {
  let files: FileDiffs = []
  let start = 0
  while (start < diff.length) {
    let end = diff.indexOf('\n' + HEADER, start) + 1 || diff.length
    files.push(indexFile(diff, start, end))
    start = end
  }
  return files
}

function markChanged(text: string, before: Line, after: Line): void {
  let max = Math.min(before.to - before.from, after.to - after.from)

  let prefix = 0
  while (
    prefix < max &&
    text[before.from + prefix] === text[after.from + prefix]
  ) {
    prefix += 1
  }
  if (prefix > 0 && isHighSurrogate(text, before.from + prefix - 1)) prefix -= 1

  let suffix = 0
  while (
    suffix < max - prefix &&
    text[before.to - suffix - 1] === text[after.to - suffix - 1]
  ) {
    suffix += 1
  }
  if (suffix > 0 && isHighSurrogate(text, before.to - suffix - 1)) suffix -= 1

  if ((prefix + suffix) * 2 > max) {
    before.changed = [before.from + prefix, before.to - suffix]
    after.changed = [after.from + prefix, after.to - suffix]
  }
}

function cutChanged(
  changed: Line['changed'],
  from: number,
  to: number
): Row['changed'] {
  if (!changed) return false
  let start = Math.max(changed[0], from)
  let end = Math.min(changed[1], to)
  return start < end && [start - from, end - from]
}

export function splitRows(text: string): Row[] {
  let lines = [...readLines(text, 0, text.length)]

  let deleted: Line[] = []
  let added = 0
  for (let line of lines) {
    if (line.type === 'deleted') {
      if (added > 0) deleted = []
      added = 0
      deleted.push(line)
    } else if (line.type === 'added') {
      if (deleted[added]) markChanged(text, deleted[added]!, line)
      added += 1
    } else if (line.type !== 'info') {
      deleted = []
      added = 0
    }
  }

  let rows: Row[] = []
  for (let line of lines) {
    for (let [from, to] of readRows(text, line)) {
      rows.push({
        changed: cutChanged(line.changed, from, to),
        text: text.slice(from, to) as FileContent,
        type: line.type,
        wrapped: from > line.from
      })
    }
  }
  return rows
}
