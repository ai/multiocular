import hljs from 'highlight.js/lib/common'

import type { Row } from '../../common/diff.ts'
import { showInvisible } from '../../common/invisible.ts'
import type { DangerousHTML, FilePath } from '../../common/types.ts'

export function getLanguage(name: FilePath): string {
  let extension = name.split(/[./]/).at(-1)!
  return hljs.getLanguage(extension) ? extension : 'plaintext'
}

function wrapChanged(
  html: string,
  [from, to]: [number, number],
  tag: string
): string {
  let position = 0
  return html.replaceAll(/<[^>]+>|(?:&[^;]+;|[^<&])+/g, part => {
    if (part.startsWith('<')) return part
    let chars = part.match(/&[^;]+;|[^&]/g)!
    let start = Math.max(from - position, 0)
    let end = Math.max(to - position, 0)
    position += chars.length
    if (start >= chars.length || end === 0) return part
    return (
      chars.slice(0, start).join('') +
      `<${tag}>${chars.slice(start, end).join('')}</${tag}>` +
      chars.slice(end).join('')
    )
  })
}

export function highlight(row: Row, language: string): DangerousHTML {
  let html = hljs.highlight(row.text, { ignoreIllegals: true, language }).value
  if (row.changed) {
    html = wrapChanged(html, row.changed, row.type === 'added' ? 'ins' : 'del')
  }
  return showInvisible(html, code => `<mark>${code}</mark>`) as DangerousHTML
}
