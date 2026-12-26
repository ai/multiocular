import { marked, type Token, type Tokens } from 'marked'

import type {
  DangerousHTML,
  GitHubRepository,
  Markdown,
  RepositoryURL
} from '../../common/types.ts'
import { isGitHubUrl, parseRepoFromUrl } from './github.ts'

const REFERENCE =
  /(^|[^\w/&#])(#[1-9]\d*)(?![\w-])|(^|[^\w@./+-])(@[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)(?![\w/-])/g

function link(text: string, href: string): Tokens.Link {
  return {
    href,
    raw: text,
    text,
    tokens: [{ raw: text, text, type: 'text' }],
    type: 'link'
  }
}

function split(text: string, repo: GitHubRepository): Token[] {
  let tokens: Token[] = []
  let last = 0
  for (let match of text.matchAll(REFERENCE)) {
    let boundary = match[1] ?? match[3] ?? ''
    let reference = match[2] ?? match[4]!
    let at = match.index + boundary.length
    if (at > last) {
      let chunk = text.slice(last, at)
      tokens.push({ raw: chunk, text: chunk, type: 'text' })
    }
    let href = reference.startsWith('#')
      ? `https://github.com/${repo}/pull/${reference.slice(1)}`
      : `https://github.com/${reference.slice(1)}`
    tokens.push(link(reference, href))
    last = at + reference.length
  }
  if (last === 0) return [{ raw: text, text, type: 'text' }]
  if (last < text.length) {
    let chunk = text.slice(last)
    tokens.push({ raw: chunk, text: chunk, type: 'text' })
  }
  return tokens
}

function linkInline(tokens: Token[], repo: GitHubRepository): Token[] {
  return tokens.flatMap(token => {
    if (
      token.type === 'text' &&
      typeof token.text === 'string' &&
      !token.escaped &&
      !token.tokens
    ) {
      return split(token.text, repo)
    }
    if (
      token.type === 'strong' ||
      token.type === 'em' ||
      token.type === 'del'
    ) {
      let inline = token as Tokens.Del | Tokens.Em | Tokens.Strong
      inline.tokens = linkInline(inline.tokens, repo)
    }
    return [token]
  })
}

function linkBlock(tokens: Token[], repo: GitHubRepository): void {
  for (let token of tokens) {
    if (token.type === 'blockquote') {
      linkBlock((token as Tokens.Blockquote).tokens, repo)
    } else if (token.type === 'list') {
      for (let item of (token as Tokens.List).items) {
        linkBlock(item.tokens, repo)
      }
    } else if (token.type === 'table') {
      let table = token as Tokens.Table
      for (let cell of table.header) {
        cell.tokens = linkInline(cell.tokens, repo)
      }
      for (let row of table.rows) {
        for (let cell of row) cell.tokens = linkInline(cell.tokens, repo)
      }
    } else if (token.type === 'paragraph' || token.type === 'heading') {
      let block = token as Tokens.Heading | Tokens.Paragraph
      block.tokens = linkInline(block.tokens, repo)
    } else if (token.type === 'text' && token.tokens) {
      let text = token as Tokens.Text
      text.tokens = linkInline(text.tokens ?? [], repo)
    }
  }
}

export async function markdownToDangerousHtml(
  markdown: Markdown,
  repository?: RepositoryURL
): Promise<DangerousHTML> {
  let repo =
    repository && isGitHubUrl(repository) ? parseRepoFromUrl(repository) : null
  if (!repo) return (await marked(markdown)) as DangerousHTML
  let tokens = marked.lexer(markdown)
  linkBlock(tokens, repo)
  return marked.parser(tokens) as DangerousHTML
}
