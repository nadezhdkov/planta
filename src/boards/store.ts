import { reactive, watch } from 'vue'

/** A saved picture: draw.io XML or an Excalidraw scene. Kept in this browser (localStorage). */
export interface Board<T> { id: string; title: string; updated: number; data: T }
export interface Drawing { elements: unknown[]; files?: Record<string, unknown> }

export function boardStore<T>(key: string) {
  let initial: Board<T>[] = []
  try { initial = JSON.parse(localStorage.getItem(key) ?? '[]') } catch { /* start empty */ }
  const boards = reactive(initial) as Board<T>[]
  watch(boards, (b) => {
    try { localStorage.setItem(key, JSON.stringify(b)) } catch { alert('O navegador ficou sem espaço para salvar. Exporte e apague desenhos antigos.') }
  }, { deep: true })
  return {
    boards,
    create(title: string, data: T) {
      const b: Board<T> = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title, updated: Date.now(), data }
      boards.unshift(b)
      return b
    },
    remove(id: string) {
      const i = boards.findIndex((b) => b.id === id)
      if (i >= 0) boards.splice(i, 1)
    },
    save(id: string, data: T) {
      const b = boards.find((x) => x.id === id)
      if (b) { b.data = data; b.updated = Date.now() }
    },
  }
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
