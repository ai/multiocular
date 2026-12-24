import type {
  DependencyName,
  GitHubRepository,
  GitHubRepositoryURL
} from '../../../common/types.ts'
import { createEmptyFolder, getGitHubTarball, loadTarball } from '../tarball.ts'
import type { DiffLoader } from './common.ts'
import { diffFolders } from './git.ts'

function getRepository(name: DependencyName): GitHubRepository {
  return name.split('/').slice(0, 2).join('/') as GitHubRepository
}

export const githubActions = {
  findRepository(root, change) {
    return `https://github.com/${getRepository(change.name)}` as GitHubRepositoryURL
  },

  async loadDiff(root, change) {
    let repo = getRepository(change.name)
    let before = change.realBefore || change.before
    return diffFolders(
      before
        ? await loadTarball(getGitHubTarball(repo, before))
        : await createEmptyFolder(),
      await loadTarball(
        getGitHubTarball(repo, change.realAfter || change.after)
      )
    )
  }
} satisfies DiffLoader
