import { basename } from 'node:path'
import { parseAllDocuments } from 'yaml'

import { type Dependency, dependencyType } from '../../../common/types.ts'
import type { VersionsLoader } from './common.ts'
import { getDirectDependencies, separateFiles, splitPackage } from './common.ts'

interface PnpmLock {
  packages: Record<string, unknown>
}

function isLockFile(obj: unknown): obj is PnpmLock {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'lockfileVersion' in obj &&
    typeof obj.lockfileVersion === 'string' &&
    /^(9|13)\./.test(obj.lockfileVersion)
  )
}

export const pnpm = {
  findFiles(changed) {
    return changed.filter(file => {
      let name = basename(file)
      return name === 'package.json' || name === 'pnpm-lock.yaml'
    })
  },
  load(files) {
    let dependencies: Dependency[] = []
    let { lockFiles, packageJsonFiles } = separateFiles(files, 'pnpm-lock.yaml')
    let directDeps = getDirectDependencies(packageJsonFiles)

    for (let file of lockFiles) {
      for (let doc of parseAllDocuments(file.content)) {
        if (doc.errors[0]) throw doc.errors[0]
        let lock = doc.toJS()
        if (isLockFile(lock)) {
          for (let pkg in lock.packages) {
            let { name, version } = splitPackage(pkg)
            dependencies.push(
              dependencyType({
                direct: directDeps.has(name),
                from: 'pnpm',
                name,
                source: file.path,
                type: 'npm',
                version
              })
            )
          }
        } else {
          throw new Error('Unknown pnpm lock file')
        }
      }
    }

    return dependencies
  }
} satisfies VersionsLoader
