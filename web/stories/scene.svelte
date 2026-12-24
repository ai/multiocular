<script lang="ts">
  import type { Snippet } from 'svelte'

  import { indexDiff } from '../../common/diff.ts'
  import {
    type Change,
    type ChangeLogHtmls,
    $changelogHtmls as changelogHtmlsStore,
    $changes as changesStore,
    type FileDiffs,
    $fileDiffs as fileDiffsStore,
    getChangeId,
    $step as stepStore,
    type StepValue,
    UpdateType
  } from '../../common/stores.ts'
  import { changeType, type Debrand, diffType } from '../../common/types.ts'
  import { $hash as hashStore } from '../stores/router.ts'

  function mockChange(partial: Partial<Debrand<Change>>): Change {
    let idless = changeType({
      after: '2.0.0',
      before: '1.0.0',
      direct: false,
      from: 'npm',
      id: '',
      name: 'mock-package',
      repository: 'https://github.com/example/mock-package',
      size: 100,
      status: 'loaded',
      statusChangedAt: undefined,
      type: 'npm',
      update: UpdateType.MAJOR,
      ...partial
    })
    return {
      ...idless,
      id:
        idless.id ||
        getChangeId(idless.type, idless.name, idless.before, idless.after)
    }
  }

  let {
    changelogs = {},
    changes = [],
    children,
    diffs = {},
    hash = '',
    step = 'done'
  }: {
    changelogs?: Record<string, string[][]>
    changes?: Partial<Debrand<Change>>[]
    children: Snippet
    diffs?: Record<string, string>
    hash?: string
    step?: StepValue
  } = $props()

  $effect.pre(() => {
    let fileDiffs: Record<string, FileDiffs> = {}
    for (let k in diffs) fileDiffs[k] = indexDiff(diffType(diffs[k]!))

    let originFetch = window.fetch
    window.fetch = async (input, init) => {
      let url = new URL(String(input), location.href)
      if (url.pathname !== '/diff') return originFetch(input, init)
      let change = url.searchParams.get('change')!
      let file = fileDiffs[change]![Number(url.searchParams.get('file'))]!
      return new Response(diffs[change]!.slice(file.start, file.end))
    }

    stepStore.set(step)
    changesStore.set(changes.map(i => mockChange(i)))
    hashStore.set(hash)
    fileDiffsStore.set(fileDiffs)
    changelogHtmlsStore.set(changelogs as ChangeLogHtmls)

    return () => {
      hashStore.set('404')
      stepStore.set('done')
      changesStore.set([])
      fileDiffsStore.set({})
      changelogHtmlsStore.set({})
      window.fetch = originFetch
    }
  })
</script>

{@render children()}
