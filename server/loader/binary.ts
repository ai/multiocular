import { isUtf8 } from 'node:buffer'
import { createHash } from 'node:crypto'
import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

import type { FilePath } from '../../common/types.ts'

const DATA = new RegExp(
  '\\.(?:' +
    [
      'avif|bmp|gif|heic|icns|ico|jpe?g|jxl|png|psd|tiff?|webp',
      'eot|otf|ttf|woff2?',
      'aac|avi|flac|m4a|m4v|mkv|mov|mp3|mp4|ogg|opus|wav|webm',
      'pdf'
    ].join('|') +
    ')$',
  'i'
)

const CODE = new RegExp(
  '\\.(?:' +
    [
      'a|class|dll|dylib|exe|jsc|lib|msi|node|o|obj|pyc|pyd|wasm',
      'so(?:\\.\\d+)*',
      '7z|apk|br|bz2|gz|jar|rar|tar|tgz|xz|zip|zst'
    ].join('|') +
    ')$',
  'i'
)

const EXECUTABLE_HEADERS = [
  '7f454c46',
  'cafebabe',
  'cefaedfe',
  'cffaedfe',
  'feedface',
  'feedfacf'
]

function getLabel(name: string, content: Buffer): false | string {
  if (isUtf8(content)) {
    return false
  } else if (DATA.test(name)) {
    return 'Binary file'
  } else if (
    CODE.test(name) ||
    (extname(name) === '' &&
      EXECUTABLE_HEADERS.includes(content.toString('hex', 0, 4)))
  ) {
    return 'Warning: binary file, which can contain code'
  } else {
    return false
  }
}

export async function describeBinaries(folder: FilePath): Promise<void> {
  let entries = await readdir(folder, { recursive: true, withFileTypes: true })
  for (let { name, parentPath } of entries.filter(
    i =>
      i.isFile() &&
      (extname(i.name) === '' || DATA.test(i.name) || CODE.test(i.name))
  )) {
    let path = join(parentPath, name)
    let content = await readFile(path)
    let label = getLabel(name, content)
    if (label) {
      await rm(path)
      await writeFile(
        path,
        `${label}, ${content.length.toLocaleString('en-US')} bytes, ` +
          `SHA-256: ${createHash('sha256').update(content).digest('hex')}\n`
      )
    }
  }
}
