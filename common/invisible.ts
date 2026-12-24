const INVISIBLE = new RegExp(
  [
    /(?<!\p{ExtPict}[\u{FE0F}\p{EMod}]?)[\u{FE0F}\u{200D}]/u,
    /[^\P{DI}\u{FE0F}\u{200D}]/u,
    /[^\P{Cc}\t\n\r]/u,
    /\r(?!\n)/u,
    /[\p{Zl}\p{Zp}]/u
  ]
    .map(i => i.source)
    .join('|'),
  'gu'
)

export function showInvisible(
  text: string,
  format: (code: string) => string = code => `<${code}>`
): string {
  return text.replaceAll(INVISIBLE, char => {
    return format(
      'U+' + char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')
    )
  })
}
