<script lang="ts">
  import type { FileDiffs } from '../../common/stores.ts'
  import type { ChangeId } from '../../common/types.ts'
  import { isSourceMap } from '../stores/diff.ts'
  import FileDiff from './file-diff.svelte'

  const MAX_ROWS = 20_000

  let { content, id }: { content: FileDiffs; id: ChangeId } = $props()

  let small = $derived(
    content
      .filter(file => !isSourceMap(file))
      .reduce((sum, file) => sum + file.rows, 0) <= MAX_ROWS
  )
</script>

<section>
  {#if !small}
    <p>
      This diff is too big to keep it all on the page. Browser search will find
      only text near the current position.
    </p>
  {/if}
  {#each content as file, index (`${id} ${index}`)}
    <FileDiff {id} {file} {index} keep={small && !isSourceMap(file)} />
  {/each}
</section>

<style>
  p {
    padding: var(--safe-padding);
    color: var(--secondary-text-color);
  }

  section {
    :global(
      .hljs-doctag,
      .hljs-keyword,
      .hljs-meta .hljs-keyword,
      .hljs-template-tag,
      .hljs-template-variable,
      .hljs-type,
      .hljs-variable.language_
    ) {
      color: var(--keyword-color);
    }

    :global(
      .hljs-title,
      .hljs-title.class_,
      .hljs-title.class_.inherited__,
      .hljs-title.function_
    ) {
      color: var(--entity-color);
    }

    :global(
      .hljs-attr,
      .hljs-attribute,
      .hljs-literal,
      .hljs-meta,
      .hljs-number,
      .hljs-operator,
      .hljs-variable,
      .hljs-selector-attr,
      .hljs-selector-class,
      .hljs-selector-id
    ) {
      color: var(--constant-color);
    }

    :global(.hljs-regexp, .hljs-string, .hljs-meta .hljs-string) {
      color: var(--string-color);
    }

    :global(.hljs-built_in, .hljs-symbol) {
      color: var(--variable-color);
    }

    :global(.hljs-comment, .hljs-code, .hljs-formula) {
      color: var(--comment-color);
    }

    :global(
      .hljs-name,
      .hljs-quote,
      .hljs-selector-tag,
      .hljs-selector-pseudo
    ) {
      color: var(--tag-color);
    }
  }
</style>
