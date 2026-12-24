/// <reference types="vite/client" />

declare const SERVER_URL: string
declare const MULTIOCULAR_VERSION: string

declare module '*.svelte' {
  import type { Component } from 'svelte'
  let component: Component
  export default component
}
