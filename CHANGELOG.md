# Change Log

This project adheres to [Semantic Versioning](http://semver.org/).

## 0.10.1

- Fixed parsing PRs and users (by @BalderSKY).

## 0.10.0

- Added pnpm 13 lock file support.
- Added support for diffs of any size.
- Added highlighting of invisible characters which can hide code in the diff.
- Added size, hash, and possible code warning for binary files.
- Added GitHub Actions from subdirectories support.
- Added all files to the diff of new GitHub Actions.
- Fixed hiding code from the diff by binary data or `.gitattributes`.
- Fixed command injection from file names.
- Fixed access to the local server from other websites.
- Fixed unsafe URLs in repository link.
- Fixed non-ASCII characters in big diffs.
- Fixed ChangeLog link in files list.
- Improved ChangeLog HTML sanitizing and Content Security Policy.

## 0.9.0

- Added `MULTIOCULAR_GITHUB_TOKEN` environment variable (by @lKolabrodl).
- Added highlighting of changed version segments (by @oiahoon).
- Fixed multi-document `pnpm-lock.yaml` support (by @azat-io).
- Fixed empty GitHub Releases on API glitches.

## 0.8.4

- Fixed Windows support (by @ymandrikov).
- Fixed yarn support (by @ymandrikov).

## 0.8.3

- Updated XSS protection library.

## 0.8.2

- Improved performance.

## 0.8.1

- Reduced npm package.

## 0.8.0

- Moved to new storage format to keep only final version of change.

## 0.7.0

- Added review file storage to re-use it between projects.

## 0.6.7

- Fixed `cjs` syntax highlight (by @vangata-ve).

## 0.6.6

- Fixed cleaning temporary files on Ctrl+C.

## 0.6.5

- Fixed scroll reset after page change.
- Fixed minimal Node.js version.

## 0.6.4

- Fixed short changelog with external link support.
- Fixed loading previous version for GitHub actions.
- Fixed git dependencies version in UI.

## 0.6.3

- Added whitespace ignoring in the diff.

## 0.6.2

- Reduced dependencies.

## 0.6.1

- Reduced dependencies.

## 0.6.0

- Improved diff UI.
- Added ChangeLog Markdown render.
- Added files list to UI.
- Added direct/indirect dependencies grouping.
- Fixed ChangeLog loading.

## 0.5.0

- Added ChangeLog extracting.
- Fixed UI for new dependencies.

## 0.4.1

- Fixed web UI when user open it in multiple browser tab.
- Fixed big binary diffs.

## 0.4.0

- Added web UI for review.
- Added `--debug` argument.
- Added repository URL extracting.

## 0.3.0

- Added GitHub Actions support.

## 0.2.0

- Added Yarn 1 and Yarn Berry support.
- Fixed scoped packages support.

## 0.1.4

- Fixed git dependencies support in npm.

## 0.1.3

- Fixed case with 2 different major versions in one projects.
- Fixed falling when lock file was removed.

## 0.1.2

- Fixed running TS from `node_modules` by adding compilation step.

## 0.1.1

- Fixed binary.

## 0.1.0

- Initial release.
