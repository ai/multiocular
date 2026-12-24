<script lang="ts">
  import type { Row } from '../../common/diff.ts'
  import type { FileDiff } from '../../common/stores.ts'
  import type { ChangeId } from '../../common/types.ts'
  import { getFileId, isSourceMap, loadRows } from '../stores/diff.ts'
  import Button from './button.svelte'
  import DiffBlock from './diff-block.svelte'
  import { getLanguage } from './highlight.ts'
  import { onVisibility } from './viewport.ts'

  const BLOCK_SIZE = 100

  let {
    file,
    id,
    index,
    keep
  }: { file: FileDiff; id: ChangeId; index: number; keep: boolean } = $props()

  let visible = $state(false)
  let opened = $state(false)
  let failed = $state(false)
  let rows = $state.raw<Row[]>([])

  let count = $derived(file.rows)
  let collapsed = $derived(isSourceMap(file) && !opened)
  let needed = $derived(!collapsed && (keep || visible))

  $effect(() => {
    if (!needed) return
    let controller = new AbortController()
    loadRows(id, index, count, controller.signal).then(
      loaded => {
        rows = loaded
      },
      () => {
        failed = !controller.signal.aborted
      }
    )
    return () => {
      controller.abort()
      failed = false
      rows = []
    }
  })
</script>

<article
  id={getFileId(index)}
  {@attach onVisibility(value => {
    visible = value
  })}
>
  <h2>
    {#if file.status === 'renamed'}
      {file.oldName} →
    {/if}
    {file.name}
    {#if failed}
      <strong>Diff was not loaded. Reload the page.</strong>
    {/if}
  </h2>
  {#if collapsed}
    <div class="collapsed">
      <Button
        onclick={() => {
          opened = true
        }}
      >
        Show source map
      </Button>
    </div>
  {:else}
    <div class="scroll">
      <div style:--rows={count} class="rows">
        {#if needed}
          {#each { length: Math.ceil(count / BLOCK_SIZE) }, block (block)}
            <DiffBlock
              {keep}
              language={getLanguage(file.name)}
              rows={rows.slice(block * BLOCK_SIZE, (block + 1) * BLOCK_SIZE)}
              size={Math.min(BLOCK_SIZE, count - block * BLOCK_SIZE)}
            />
          {/each}
        {/if}
      </div>
    </div>
  {/if}
</article>

<style>
  h2 {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 0.4rem var(--safe-padding);
    overflow-wrap: anywhere;
    font: var(--title-font);
    background: var(--panel-background);
    border-block: 1px solid var(--panel-border-color);
  }

  strong {
    color: var(--keyword-color);
  }

  .collapsed {
    padding: var(--safe-padding);
  }

  .scroll {
    overflow: auto hidden;
  }

  .rows {
    width: max-content;
    min-width: 100%;
    height: calc(var(--rows) * 1lh);
    font: var(--code-font);
  }
</style>
