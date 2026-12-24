import type { Attachment } from 'svelte/attachments'

type Listener = (visible: boolean) => void

let observers = new WeakMap<Element, IntersectionObserver>()
let listeners = new WeakMap<Element, Listener>()

function getObserver(root: Element): IntersectionObserver {
  let observer = observers.get(root)
  if (!observer) {
    observer = new IntersectionObserver(
      entries => {
        for (let entry of entries) {
          listeners.get(entry.target)?.(entry.isIntersecting)
        }
      },
      { root, rootMargin: '1500px 0px' }
    )
    observers.set(root, observer)
  }
  return observer
}

export function onVisibility(listener: Listener): Attachment {
  return node => {
    let observer = getObserver(node.closest('main')!)
    listeners.set(node, listener)
    observer.observe(node)
    return () => {
      observer.unobserve(node)
    }
  }
}
