import { type Row, splitRows } from '../../common/diff.ts'
import type { FileDiff } from '../../common/stores.ts'
import type { ChangeId, RowCount } from '../../common/types.ts'

export function getFileId(index: number): string {
  return `file-${index}`
}

export function isSourceMap(file: FileDiff): boolean {
  return file.name.endsWith('.map')
}

export async function loadRows(
  id: ChangeId,
  index: number,
  count: RowCount,
  signal: AbortSignal
): Promise<Row[]> {
  let params = new URLSearchParams({ change: id, file: String(index) })
  let response = await fetch(`/diff?${params}`, { signal })
  if (!response.ok) throw new Error(`Wrong answer: ${response.status}`)
  let rows = splitRows(await response.text())
  if (rows.length !== count) throw new Error('Wrong diff size')
  return rows
}
