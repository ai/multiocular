<script lang="ts">
  import type { Row } from '../../common/diff.ts'
  import { highlight } from './highlight.ts'
  import { onVisibility } from './viewport.ts'

  let {
    keep,
    language,
    rows,
    size
  }: { keep: boolean; language: string; rows: Row[]; size: number } = $props()

  let visible = $state(false)
</script>

<div
  style:--size={size}
  class={{ 'is-far': !visible }}
  {@attach onVisibility(value => {
    visible = value
  })}
>
  {#if visible || keep}
    {#each rows as row, index (index)}
      <code class={[`is-${row.type}`, row.wrapped && 'is-wrapped']}>
        {#if visible}{@html highlight(row, language)}{:else}{row.text}{/if}
      </code>
    {/each}
  {/if}
</div>

<style>
  div {
    display: grid;
    grid-auto-rows: minmax(0, 1fr);
    height: calc(var(--size) * 1lh);

    &.is-far {
      content-visibility: auto;
    }
  }

  code {
    padding-inline: var(--safe-padding);
    white-space: pre;

    &::before {
      display: inline-block;
      width: 2ch;
      content: '';
    }

    &.is-added {
      background: var(--added-background);

      &::before {
        content: '+';
      }
    }

    &.is-deleted {
      background: var(--deleted-background);

      &::before {
        content: '-';
      }
    }

    &.is-wrapped::before {
      color: var(--secondary-text-color);
      content: '↪';
    }

    &.is-hunk,
    &.is-info {
      color: var(--secondary-text-color);
      background: var(--panel-background);
    }

    :global(ins) {
      text-decoration: none;
      background: var(--added-highlight);
    }

    :global(del) {
      text-decoration: none;
      background: var(--deleted-highlight);
    }

    :global(mark) {
      color: var(--light-text-color);
      background: var(--warning-background);
      border-radius: var(--radius);
    }
  }
</style>
