import { afterEach, beforeEach, test } from 'node:test'

import {
  cliJsonEqual,
  cliJsonMatch,
  removeProject,
  run,
  startProject,
  writeProjectFile
} from './utils.ts'

beforeEach(async () => {
  await startProject()
})

afterEach(async () => {
  await removeProject()
})

test('shows GitHub Actions changes in workflows', async () => {
  await writeProjectFile('.github/workflows/test.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@v4.2.0' },
          { uses: 'actions/setup-node@v3.8.1' }
        ]
      }
    },
    on: ['push']
  })

  await run('git add .')
  await run('git commit -m "Add workflow with checkout v4.2.0"')

  await writeProjectFile('.github/workflows/test.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@v5.0.0' },
          { uses: 'actions/setup-node@v3.8.1' }
        ]
      }
    },
    on: ['push']
  })

  await cliJsonMatch([
    {
      after: 'v5.0.0',
      before: 'v4.2.0',
      diff: /Check out other refs.*by commit if provided/,
      from: 'github-actions',
      name: 'actions/checkout',
      type: 'github-actions'
    }
  ])
})

test('shows changes if actions was pinned with comments', async () => {
  await writeProjectFile(
    '.github/workflows/test.yml',
    `jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@d632683dd7b4114ad314bca15554477dd762a938 # v4.2.0
on:
  - push
`
  )

  await run('git add .')
  await run('git commit -m "Add workflow with checkout v4.2.0"')

  await writeProjectFile(
    '.github/workflows/test.yml',
    `jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@eef61447b9ff4aafe5dcd4e0bbf5d482be7e7871 # v4.2.1
on:
  - push
`
  )

  await cliJsonMatch([
    {
      after: 'v4.2.1',
      before: 'v4.2.0',
      diff: /Check out other refs.*by commit if provided/,
      from: 'github-actions',
      name: 'actions/checkout',
      type: 'github-actions'
    }
  ])
})

test('shows changes if actions was pinned without comments', async () => {
  await writeProjectFile(
    '.github/workflows/test.yml',
    `jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@d632683dd7b4114ad314bca15554477dd762a938
on:
  - push
`
  )

  await run('git add .')
  await run('git commit -m "Add workflow with checkout v4.2.0"')

  await writeProjectFile(
    '.github/workflows/test.yml',
    `jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@eef61447b9ff4aafe5dcd4e0bbf5d482be7e7871
on:
  - push
`
  )

  await cliJsonMatch([
    {
      after: 'eef61447b9ff4aafe5dcd4e0bbf5d482be7e7871',
      before: 'd632683dd7b4114ad314bca15554477dd762a938',
      diff: /Check out other refs.*by commit if provided/,
      from: 'github-actions',
      name: 'actions/checkout',
      type: 'github-actions'
    }
  ])
})

test('shows new GitHub Actions', async () => {
  await writeProjectFile('.github/workflows/test.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [{ uses: 'actions/checkout@v4.2.1' }]
      }
    },
    name: 'Test',
    on: ['push']
  })

  await cliJsonMatch([
    {
      after: 'v4.2.1',
      before: false,
      diff: /\+\+\+ b\/action\.yml\n.*\+\+\+ b\/dist\/index\.js\n.*"version": "4\.2\.1"/s,
      name: 'actions/checkout',
      repository: 'https://github.com/actions/checkout',
      type: 'github-actions'
    }
  ])
})

test('supports actions from subdirectory', async () => {
  await writeProjectFile('.github/workflows/test.yml', {
    jobs: { test: { steps: [{ uses: 'actions/cache/restore@v4.0.0' }] } }
  })
  await run('git add .')
  await run('git commit -m "Add workflow"')
  await writeProjectFile('.github/workflows/test.yml', {
    jobs: { test: { steps: [{ uses: 'actions/cache/restore@v4.1.0' }] } }
  })

  await cliJsonMatch([
    {
      after: 'v4.1.0',
      before: 'v4.0.0',
      diff: /dist\/restore\/index\.js/,
      name: 'actions/cache/restore',
      repository: 'https://github.com/actions/cache'
    }
  ])
})

test('handles multiple actions in single workflow', async () => {
  await writeProjectFile('.github/workflows/ci.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@v4.2.0' },
          { uses: 'actions/setup-node@v3.8.1' },
          { uses: 'actions/cache@v3.3.2' }
        ]
      }
    },
    on: ['push']
  })

  await run('git add .')
  await run('git commit -m "Add CI workflow"')

  await writeProjectFile('.github/workflows/ci.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@v4.2.1' },
          { uses: 'actions/setup-node@v3.8.2' },
          { uses: 'actions/cache@v3.3.2' }
        ]
      }
    },
    on: ['push']
  })

  await cliJsonMatch([
    {
      after: 'v4.2.1',
      before: 'v4.2.0',
      name: 'actions/checkout'
    },
    {
      after: 'v3.8.2',
      before: 'v3.8.1',
      name: 'actions/setup-node'
    }
  ])
})

test('supports actions with commit hash', async () => {
  await writeProjectFile('.github/workflows/secure.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@8ade135a41bc03ea155e62e844d188df1ea18608' }
        ]
      }
    },
    on: ['push']
  })

  await run('git add .')
  await run('git commit -m "Add secure workflow"')

  await writeProjectFile('.github/workflows/secure.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11' }
        ]
      }
    },
    on: ['push']
  })

  await cliJsonMatch([
    {
      after: 'b4ffde65f46336ab88eb53be808477a3936bae11',
      before: '8ade135a41bc03ea155e62e844d188df1ea18608',
      name: 'actions/checkout'
    }
  ])
})

test('supports actions in any .github file', async () => {
  await writeProjectFile('.github/actions/init/action.yml', {
    description: 'Initialize project',
    name: 'Initialize',
    runs: {
      steps: [{ uses: 'actions/checkout@v4.2.0' }],
      using: 'composite'
    }
  })

  await writeProjectFile('.github/workflows/test.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [{ uses: './.github/actions/init' }]
      }
    },
    on: ['push']
  })

  await run('git add .')
  await run('git commit -m "Add custom action"')

  await writeProjectFile('.github/actions/init/action.yml', {
    runs: {
      steps: [{ uses: 'actions/checkout@v4.2.1' }],
      using: 'composite'
    }
  })

  await cliJsonMatch([
    {
      after: 'v4.2.1',
      before: 'v4.2.0',
      name: 'actions/checkout'
    }
  ])
})

test('ignores local and docker actions', async () => {
  await writeProjectFile('.github/workflows/test.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: './local-action' },
          { uses: 'docker://alpine:3.18' },
          { uses: 'actions/checkout@v4.2.0' }
        ]
      }
    },
    on: ['push']
  })

  await run('git add .')
  await run('git commit -m "Add workflow with mixed actions"')

  await writeProjectFile('.github/workflows/test.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: './local-action' },
          { uses: 'docker://alpine:3.19' },
          { uses: 'actions/checkout@v4.2.1' }
        ]
      }
    },
    on: ['push']
  })

  await cliJsonMatch([
    {
      after: 'v4.2.1',
      before: 'v4.2.0',
      name: 'actions/checkout'
    }
  ])
})

test('handles deleted workflow files', async () => {
  await writeProjectFile('.github/workflows/test.yml', {
    jobs: {
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [{ uses: 'actions/checkout@v4.2.0' }]
      }
    },
    on: ['push']
  })

  await run('git add .')
  await run('git commit -m "Add workflow"')
  await run('rm .github/workflows/test.yml')

  await cliJsonEqual([])
})

test('deduplicates same actions with same version', async () => {
  await writeProjectFile('.github/workflows/ci.yml', {
    jobs: {
      build: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@v4.2.0' },
          { uses: 'actions/cache@v3.3.2' }
        ]
      },
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@v4.2.0' },
          { uses: 'actions/setup-node@v3.8.1' }
        ]
      }
    },
    on: ['push']
  })

  await writeProjectFile('.github/actions/test/action.yml', {
    runs: {
      steps: [{ uses: 'actions/checkout@v4.2.0' }],
      using: 'composite'
    }
  })

  await run('git add .')
  await run('git commit -m "Add workflows with duplicate actions"')

  await writeProjectFile('.github/workflows/ci.yml', {
    jobs: {
      build: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@v4.2.1' },
          { uses: 'actions/cache@v3.3.2' }
        ]
      },
      test: {
        'runs-on': 'ubuntu-latest',
        'steps': [
          { uses: 'actions/checkout@v4.2.1' },
          { uses: 'actions/setup-node@v3.8.1' }
        ]
      }
    },
    on: ['push']
  })

  await writeProjectFile('.github/actions/test/action.yml', {
    runs: {
      steps: [{ uses: 'actions/checkout@v4.2.1' }],
      using: 'composite'
    }
  })

  await cliJsonMatch([
    {
      after: 'v4.2.1',
      before: 'v4.2.0',
      name: 'actions/checkout'
    }
  ])
})
