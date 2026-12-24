import type { ServerResponse } from 'node:http'

const HEADERS = {
  'Content-Security-Policy': Object.entries({
    'base-uri': "'none'",
    'connect-src': "'self'",
    'default-src': "'none'",
    'font-src': "'self'",
    'form-action': "'none'",
    'frame-ancestors': "'none'",
    'img-src': "'self' https:",
    'script-src': "'self'",
    'style-src': "'self'"
  })
    .map(([k, v]) => `${k} ${v}`)
    .join('; '),
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff'
}

export function setSecurityHeaders(res: ServerResponse): void {
  for (let [header, value] of Object.entries(HEADERS)) {
    res.setHeader(header, value)
  }
}
