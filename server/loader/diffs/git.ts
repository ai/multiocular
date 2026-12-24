import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { relative, sep } from 'node:path'

import { type Diff, diffType, type FilePath } from '../../../common/types.ts'

function runDiff(...args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    let child = spawn('git', ['diff', ...args], {
      cwd: tmpdir(),
      stdio: 'pipe'
    })
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (data: string) => {
      stdout += data
    })
    child.stderr.on('data', (data: string) => {
      stderr += data
    })
    child.on('close', code => {
      if (code === 0 || code === 1) {
        resolve(stdout)
      } else {
        reject(new Error(`Command failed with exit code ${code}\n${stderr}`))
      }
    })
    child.on('error', error => {
      reject(error)
    })
  })
}

export async function diffFolders(
  before: FilePath,
  after: FilePath
): Promise<Diff> {
  let folders = [before, after].map(
    i => relative(tmpdir(), i).replaceAll(sep, '/') + '/'
  )
  let diff = await runDiff(
    '--no-index',
    '--text',
    '--ignore-space-change',
    '--no-ext-diff',
    '--no-textconv',
    ...folders
  )
  for (let folder of folders) diff = diff.replaceAll(folder, '')
  return diffType(diff)
}
