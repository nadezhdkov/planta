<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Drawing } from '../boards/store'

/**
 * Excalidraw (https://excalidraw.com, MIT) is a React component. We mount it inside this Vue
 * component with react-dom, loading React and Excalidraw only when a drawing is opened.
 * Fonts are self-hosted from /excalidraw-assets (copied by scripts/copy-excalidraw.mjs).
 */
const props = defineProps<{ initial?: Drawing }>()
const emit = defineEmits<{ change: [Drawing] }>()
const host = ref<HTMLDivElement>()
const loading = ref(true)
let unmount: (() => void) | undefined
let render: (() => void) | undefined
let timer: number | undefined
let lastVersion = -1
let pending: Drawing | undefined
const flush = () => {
  clearTimeout(timer)
  if (pending) emit('change', pending)
  pending = undefined
}

onMounted(async () => {
  ;(window as unknown as { EXCALIDRAW_ASSET_PATH: string }).EXCALIDRAW_ASSET_PATH = '/excalidraw-assets/'
  const [React, { createRoot }, ex] = await Promise.all([
    import('react'),
    import('react-dom/client'),
    import('@excalidraw/excalidraw'),
    import('@excalidraw/excalidraw/index.css'),
  ])
  if (!host.value) return
  const root = createRoot(host.value)
  lastVersion = ex.getSceneVersion((props.initial?.elements ?? []) as never)
  render = () =>
    root.render(
      React.createElement(ex.Excalidraw, {
        theme: 'dark',
        langCode: 'pt-BR',
        initialData: {
          elements: (props.initial?.elements ?? []) as never,
          files: (props.initial?.files ?? {}) as never,
          scrollToContent: true,
        },
        UIOptions: { canvasActions: { loadScene: false, saveToActiveFile: false } },
        onChange: (elements: readonly unknown[], _appState: unknown, files: unknown) => {
          const version = ex.getSceneVersion(elements as never)
          if (version === lastVersion) return
          lastVersion = version
          pending = { elements: [...ex.getNonDeletedElements(elements as never)], files: files as Record<string, unknown> }
          // Save a moment after the last stroke, not on every mouse move.
          clearTimeout(timer)
          timer = window.setTimeout(flush, 500)
        },
      }),
    )
  render()
  unmount = () => root.unmount()
  loading.value = false
})

onBeforeUnmount(() => {
  flush()
  unmount?.()
})
</script>

<template>
  <div class="board">
    <p v-if="loading" class="muted loading">Carregando o quadro…</p>
    <div ref="host" class="host" />
  </div>
</template>

<style scoped>
.board { position: relative; height: 100%; min-height: 560px; border-radius: var(--radius); overflow: hidden; border: 1px solid var(--line); }
.host { position: absolute; inset: 0; }
.loading { position: absolute; inset: 0; display: grid; place-items: center; }
</style>
