<script setup lang="ts">
import { Plus, Trash2 } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import ExcalidrawBoard from '../components/ExcalidrawBoard.vue'
import { boardStore, type Drawing } from '../boards/store'

const store = boardStore<Drawing>('planta.caderno.v1')
const current = ref(store.boards[0]?.id)
const board = computed(() => store.boards.find((b) => b.id === current.value))

function add() {
  const b = store.create(`Página ${store.boards.length + 1}`, { elements: [] })
  current.value = b.id
}
function remove(id: string) {
  if (!confirm('Apagar esta página do caderno?')) return
  store.remove(id)
  current.value = store.boards[0]?.id
}
</script>

<template>
  <main class="nb">
    <aside class="list panel">
      <h2>Caderno</h2>
      <p class="muted small">Rabiscos rápidos com o Excalidraw: explique um conceito com suas palavras, desenhe o fluxo de um pedido. Fica salvo neste navegador.</p>
      <button class="btn primary small" @click="add"><Plus :size="15" /> Nova página</button>
      <ul>
        <li v-for="b in store.boards" :key="b.id" :class="{ on: b.id === current }">
          <input v-if="b.id === current" v-model="b.title" type="text" aria-label="Título da página" />
          <button v-else class="pick" @click="current = b.id">{{ b.title }}</button>
          <button class="del" :aria-label="`Apagar ${b.title}`" @click="remove(b.id)"><Trash2 :size="14" /></button>
        </li>
      </ul>
    </aside>
    <section class="area">
      <ExcalidrawBoard v-if="board" :key="board.id" :initial="board.data" @change="(d) => store.save(board!.id, d)" />
      <div v-else class="empty panel">
        <div>
          <p>Seu caderno está vazio.</p>
          <button class="btn primary" @click="add"><Plus :size="16" /> Criar a primeira página</button>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.nb { display: grid; grid-template-columns: 260px 1fr; gap: 1rem; padding: 1rem; height: calc(100vh - 60px); }
.list { overflow-y: auto; }
.list h2 { margin-top: 0; }
ul { list-style: none; padding: 0; margin: 1rem 0 0; display: flex; flex-direction: column; gap: 0.3rem; }
li { display: flex; gap: 0.3rem; align-items: center; }
li input { flex: 1; min-width: 0; padding: 0.35rem 0.5rem; }
.pick { all: unset; flex: 1; cursor: pointer; padding: 0.4rem 0.5rem; border-radius: 8px; }
.pick:hover { background: var(--bg-2); }
.del { all: unset; cursor: pointer; color: var(--muted); padding: 0.3rem; }
.del:hover { color: var(--danger); }
.area { min-width: 0; }
.area > :deep(.board) { height: 100%; }
.empty { display: grid; place-items: center; height: 100%; text-align: center; }
</style>
