import type {
  DependencyName,
  DependencyVersion,
  FilePath
} from '../../common/types.ts'
import { getGitHubTarball, loadTarball } from './tarball.ts'

function isGitUrl(version: DependencyVersion): boolean {
  return (
    version.includes('git+') ||
    version.includes('github.com') ||
    version.includes('codeload.github.com')
  )
}

function parseGitUrl(version: DependencyVersion): null | string {
  if (version.includes('codeload.github.com')) {
    return version
  }

  let match =
    version.match(/git\+ssh:\/\/git@github\.com\/([^/]+\/[^/]+)\.git#(.+)/) ??
    version.match(/^([^/]+\/[^#]+)#(.+)$/)
  return match && getGitHubTarball(match[1]!, match[2]!)
}

function buildTarballUrl(
  name: DependencyName,
  version: DependencyVersion
): string {
  if (name.startsWith('@')) {
    // Scoped package: @scope/name -> @scope/name/-/name-version.tgz
    let nameWithoutScope = name.split('/')[1]!
    return `https://registry.npmjs.org/${name}/-/${nameWithoutScope}-${version}.tgz`
  } else {
    // Regular package: name -> name/-/name-version.tgz
    return `https://registry.npmjs.org/${name}/-/${name}-${version}.tgz`
  }
}

export async function getNpmContent(
  root: FilePath,
  name: DependencyName,
  version: DependencyVersion
): Promise<FilePath> {
  if (isGitUrl(version)) {
    let url = parseGitUrl(version)
    if (!url) {
      throw new Error(`Unsupported git URL format: ${version}`)
    }
    return loadTarball(url)
  } else {
    return loadTarball(buildTarballUrl(name, version))
  }
}
