import { execFile } from 'node:child_process'
import { rmSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

import { type FilePath, filePathType } from '../../common/types.ts'
import { describeBinaries } from './binary.ts'

const FOLDERS = new Set<string>()
const TARBALLS = new Map<string, Promise<FilePath>>()
const execFileAsync = promisify(execFile)

async function createFolder(): Promise<string> {
  let folder = await mkdtemp(join(tmpdir(), 'multiocular-'))
  FOLDERS.add(folder)
  return folder
}

async function downloadTarball(url: string): Promise<FilePath> {
  let response = await fetch(url)
  if (!response.ok) {
    throw new Error(
      `Failed to download tarball from ${url}: ${response.status}`
    )
  }
  let tarball = Buffer.from(await response.arrayBuffer())

  let folder = await createFolder()
  try {
    let content = filePathType(join(folder, 'content'))
    await mkdir(content)
    await writeFile(join(folder, 'package.tgz'), tarball)
    await execFileAsync(
      'tar',
      ['-xzf', '../package.tgz', '--strip-components=1'],
      { cwd: content }
    )
    await rm(join(folder, 'package.tgz'))
    await describeBinaries(content)
    return content
  } catch (error) {
    await rm(folder, { force: true, recursive: true })
    throw error
  }
}

export function loadTarball(url: string): Promise<FilePath> {
  let loading = TARBALLS.get(url)
  if (!loading) {
    loading = downloadTarball(url)
    TARBALLS.set(url, loading)
  }
  return loading
}

export function getGitHubTarball(repo: string, ref: string): string {
  return `https://codeload.github.com/${repo}/tar.gz/${ref}`
}

export async function createEmptyFolder(): Promise<FilePath> {
  return filePathType(await createFolder())
}

export function deleteTemporary(): void {
  for (let folder of FOLDERS) {
    rmSync(folder, { force: true, recursive: true })
  }
  FOLDERS.clear()
  TARBALLS.clear()
}
