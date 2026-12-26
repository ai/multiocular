import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import {
  type Markdown,
  normalizeVersion,
  type RepositoryURL
} from '../index.ts'
import { markdownToDangerousHtml } from '../loader/markdown.ts'
import { cliJsonMatch, removeProject, run, startProject } from './utils.ts'

beforeEach(async () => {
  await startProject()
})

afterEach(async () => {
  await removeProject()
})

test('loads from CHANGELOG.md of npm', async () => {
  await run('pnpm add @csstools/color-helpers@5.0.2')
  await run('git add .')
  await run('git commit -m "Add @csstools/color-helpers"')
  await run('pnpm add @csstools/color-helpers@5.1.0')
  await cliJsonMatch([
    {
      after: '5.1.0',
      before: '5.0.2',
      changelog: [['5.1.0', /lin_P3_to_XYZ_D50/]],
      name: '@csstools/color-helpers'
    }
  ])
})

test('loads from CHANGELOG.md of GitHub', async () => {
  await run('pnpm add nanoid@5.1.1')
  await run('git add .')
  await run('git commit -m "Add @csstools/color-helpers"')
  await run('pnpm add nanoid@5.1.3')
  await cliJsonMatch([
    {
      after: '5.1.3',
      before: '5.1.1',
      changelog: [
        ['5.1.3', /React Native/],
        ['5.1.2', /Fixed module docs/]
      ],
      name: 'nanoid'
    }
  ])
})

test('loads from GitHub Releases', async () => {
  await run('pnpm add @lukeed/uuid@2.0.0')
  await run('git add .')
  await run('git commit -m "Add @lukeed/uuid"')
  await run('pnpm add @lukeed/uuid@2.0.1')
  await cliJsonMatch([
    {
      after: '2.0.1',
      before: '2.0.0',
      changelog: [['2.0.1', /Chrome v85/]],
      name: '@lukeed/uuid'
    }
  ])
})

test('links pull requests and users in changelog HTML', async () => {
  let markdown = 'Fixed #123 by @octocat, see (#456).' as Markdown
  let repository = 'https://github.com/ai/test' as RepositoryURL
  let html = await markdownToDangerousHtml(markdown, repository)
  assert.match(
    html,
    /<a href="https:\/\/github.com\/ai\/test\/pull\/123">#123<\/a>/
  )
  assert.match(html, /<a href="https:\/\/github.com\/octocat">@octocat<\/a>/)
  assert.match(
    html,
    /<a href="https:\/\/github.com\/ai\/test\/pull\/456">#456<\/a>/
  )
})

test('keeps changelog references inside code and links unchanged', async () => {
  let markdown =
    '`#123 @octocat` [issue #123](https://example.com) \\@escaped' as Markdown
  let html = await markdownToDangerousHtml(
    markdown,
    'https://github.com/ai/test' as RepositoryURL
  )
  assert.match(html, /<code>#123 @octocat<\/code>/)
  assert.match(html, /<a href="https:\/\/example.com">issue #123<\/a>/)
  assert.match(html, /@escaped/)
  assert.doesNotMatch(html, /github.com\/ai\/test\/pull/)
})

test('does not link scoped packages in changelog as users', async () => {
  let html = await markdownToDangerousHtml(
    'Update @babel/core and @astrojs/react@1.2.3 by @octocat' as Markdown,
    'https://github.com/ai/test' as RepositoryURL
  )
  assert.doesNotMatch(html, /github.com\/(babel|astrojs)/)
  assert.match(html, /<a href="https:\/\/github.com\/octocat">@octocat<\/a>/)
})

test('does not link changelog references without a GitHub repository', async () => {
  let html = await markdownToDangerousHtml(
    'Fixed #123 by @octocat' as Markdown,
    'https://www.npmjs.com/package/test' as RepositoryURL
  )
  assert.doesNotMatch(html, /github.com/)
})

test('normalizes versions in changelog', () => {
  assert.equal(normalizeVersion('1.0.0'), '1.0.0')
  assert.equal(normalizeVersion('1.0.0-beta'), '1.0.0-beta')
  assert.equal(normalizeVersion('v1.0.0-beta'), '1.0.0-beta')
  assert.equal(normalizeVersion('package@1.0.0-beta'), '1.0.0-beta')
  assert.equal(normalizeVersion('1.0.0 “Supername”'), '1.0.0')
  assert.equal(
    normalizeVersion(
      '[1.0.0](https://github.com/ai/test/compare/v0.9.0...v1.0.0) (2023-08-21)'
    ),
    '1.0.0'
  )
})
