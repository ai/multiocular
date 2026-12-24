import DOMPurify from 'dompurify'

import type { DangerousHTML, SafeHTML } from '../../common/types.ts'

DOMPurify.addHook('afterSanitizeAttributes', node => {
  let href = node.getAttribute('href')
  if (href && !/^mailto:/i.test(href)) {
    node.setAttribute('target', '_blank')
    node.setAttribute('rel', 'noopener noreferrer')
  }
})

export function sanitize(html: DangerousHTML): SafeHTML {
  return DOMPurify.sanitize(html, {
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    ALLOWED_ATTR: ['href', 'title'],
    ALLOWED_TAGS: [
      'a',
      'b',
      'blockquote',
      'br',
      'code',
      'del',
      'em',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'hr',
      'i',
      'kbd',
      'li',
      'ol',
      'p',
      'pre',
      's',
      'strong',
      'sub',
      'sup',
      'table',
      'tbody',
      'td',
      'th',
      'thead',
      'tr',
      'ul'
    ],
    ALLOWED_URI_REGEXP: /^(?:https?:\/\/|mailto:)/i
  }) as SafeHTML
}
