<script lang="ts">
  import type { Snippet } from 'svelte'
  import type {
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
    MouseEventHandler
  } from 'svelte/elements'

  let {
    children,
    disabled,
    onclick,
    padding = 'm',
    size,
    state,
    variant = 'simple',
    ...props
  }: (
    | ({ href: string } & HTMLAnchorAttributes)
    | ({ href?: undefined } & HTMLButtonAttributes)
  ) & {
    children: Snippet
    disabled?: boolean
    onclick?: MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>
    padding?: 'm' | 's' | false
    size?: 'big' | 'inline'
    state?: 'hover' | 'pressed'
    variant?: 'approve' | 'ghost' | 'simple'
  } = $props()
</script>

{#if typeof props.href !== 'undefined'}
  <a
    {...props}
    class={[
      'button',
      {
        'is-approve': variant === 'approve',
        'is-big': size === 'big',
        'is-ghost': variant === 'ghost',
        'is-hover': state === 'hover',
        'is-padding-m': padding === 'm',
        'is-padding-s': padding === 's',
        'is-pressed': state === 'pressed',
        'is-simple': variant === 'simple'
      }
    ]}
    aria-disabled={disabled}
    href={props.href}
    onclick={
      onclick
        ? e => {
            if (!disabled) onclick(e)
          }
        : null
    }
  >
    <div class="button_cap">
      {@render children()}
    </div>
  </a>
{:else}
  <button
    {...props}
    class={[
      'button',
      {
        'is-approve': variant === 'approve',
        'is-big': size === 'big',
        'is-ghost': variant === 'ghost',
        'is-hover': state === 'hover',
        'is-padding-m': padding === 'm',
        'is-padding-s': padding === 's',
        'is-pressed': state === 'pressed',
        'is-simple': variant === 'simple'
      }
    ]}
    aria-disabled={disabled}
    onclick={
      onclick
        ? e => {
            if (!disabled) onclick(e)
          }
        : null
    }
    type={props.type || 'button'}
  >
    <div class="button_cap">
      {@render children()}
    </div>
  </button>
{/if}

<style>
  .button {
    display: inline-flex;
    font: var(--control-font);
    color: currentcolor;
    text-decoration: none;
    background: transparent;
    border: none;
    border-radius: var(--radius);
    corner-shape: squircle;

    &.is-padding-m {
      padding-inline: 0.5rem;
    }

    &.is-padding-s {
      padding-inline: 0.2rem;
    }

    &.is-big {
      width: stretch;
    }

    &.is-simple {
      background: var(--panel-background);
      box-shadow: var(--button-border);

      &:hover,
      &:active,
      &.is-hover,
      &.is-pressed {
        background: var(--panel-hover-background);
      }
    }

    &.is-ghost {
      &:hover,
      &:active,
      &.is-hover,
      &.is-pressed {
        background: var(--panel-hover-background);
      }
    }

    &.is-approve {
      color: var(--light-text-color);
      background: var(--approve-background);
      box-shadow: var(--button-shadow);

      &:hover,
      &:active,
      &.is-hover,
      &.is-pressed {
        background: var(--approve-hover-background);
      }
    }

    &&:active,
    &&.is-pressed {
      box-shadow: var(--pressed-shadow);
    }

    &:focus-visible {
      outline-offset: 0;
    }

    &[aria-disabled='true'] {
      pointer-events: none;
      box-shadow: none;
      opacity: 70%;
    }
  }

  .button_cap {
    display: flex;
    gap: 0.3rem;
    align-items: center;
    min-height: var(--control-height);
    line-height: 1;

    .button:active &,
    .button.is-pressed & {
      translate: 0 1px;
    }

    .button.is-big & {
      min-height: var(--big-control-height);
    }
  }
</style>
