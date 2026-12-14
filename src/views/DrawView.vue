<script setup lang="ts">
import { Download, FileUp, Image, Plus, Trash2 } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { boardStore, download } from '../boards/store'
import { embedUrl, LOCAL_DRAWIO, PUBLIC_DRAWIO, STARTER_XML } from '../boards/drawio'

const store = boardStore<string>('planta.drawio.v1')
const current = ref(store.boards[0]?.id)
const board = computed(() => store.boards.find((b) => b.id === current.value))
const frame = ref<HTMLIFrameElement>()
const base = ref<string>()
const source = ref<'local' | 'public'>()

/** Use the self-hosted draw.io when it answers, otherwise the public one. */
async function pickBase() {
  const saved = localStorage.getItem('planta.drawio.base')
  if (saved === 'public') return use('public')
  try {
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), 1500)
    await fetch(LOCAL_DRAWIO, { mode: 'no-cors', signal: ctl.signal })
    clearTimeout(t)
    use('local')
  } catch {
    use('public')
  }
}
function use(s: 'local' | 'public') {
  source.value = s
  base.value = s === 'local' ? LOCAL_DRAWIO : PUBLIC_DRAWIO
}
function choose(s: 'local' | 'public') {
  localStorage.setItem('planta.drawio.base', s)
  use(s)
}

const post = (msg: object) => frame.value?.contentWindow?.postMessage(JSON.stringify(msg), new URL(base.value!).origin)

function onMessage(e: MessageEvent) {
  if (!base.value || e.origin !== new URL(base.value).origin || typeof e.data !== 'string') return
  let msg: { event?: string; xml?: string; data?: string }
  try { msg = JSON.parse(e.data) } catch { return }
  const b = board.value
  if (!b) return
  if (msg.event === 'init') post({ action: 'load', xml: b.data, autosave: 1, title: b.title })
  else if ((msg.event === 'autosave' || msg.event === 'save') && msg.xml) store.save(b.id, msg.xml)
  else if (msg.event === 'export' && msg.data) {
    const a = document.createElement('a')
    a.href = msg.data
    a.download = `${b.title}.svg`
    a.click()
  }
}
onMounted(() => { window.addEventListener('message', onMessage); pickBase() })
onBeforeUnmount(() => window.removeEventListener('message', onMessage))

function add(xml = STARTER_XML) {
  const b = store.create(`Diagrama ${store.boards.length + 1}`, xml)
  current.value = b.id
}
function remove(id: string) {
  if (!confirm('Apagar este diagrama?')) return
  store.remove(id)
  current.value = store.boards[0]?.id
}
function exportFile() {
  const b = board.value
  if (b) download(`${b.title}.drawio`, b.data, 'application/xml')
}
async function importFile(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f || f.size > 5_000_000) return
  const text = await f.text()
  if (!text.includes('<mxfile') && !text.includes('<mxGraphModel')) return alert('Isso não parece um arquivo do draw.io.')
  const b = store.create(f.name.replace(/\.(drawio|xml)$/, ''), text)
  current.value = b.id
}
</script>

<template>
  <main class="dv">
    <aside class="list panel">
      <h2>Desenhar</h2>
      <p class="muted small">
        O <b>draw.io</b> embutido, com os ícones oficiais da AWS e do Azure na barra da esquerda (procure por "lambda", "s3", "blob"…).
        Salva sozinho neste navegador.
      </p>
      <div class="row">
        <button class="btn primary small" @click="add()"><Plus :size="15" /> Novo</button>
        <label class="btn small"><FileUp :size="15" /> Abrir .drawio<input type="file" accept=".drawio,.xml" hidden @change="importFile" /></label>
      </div>
      <ul>
        <li v-for="b in store.boards" :key="b.id" :class="{ on: b.id === current }">
          <input v-if="b.id === current" v-model="b.title" type="text" aria-label="Título do diagrama" />
          <button v-else class="pick" @click="current = b.id">{{ b.title }}</button>
          <button class="del" :aria-label="`Apagar ${b.title}`" @click="remove(b.id)"><Trash2 :size="14" /></button>
        </li>
      </ul>
      <template v-if="board">
        <h3>Exportar</h3>
        <div class="row">
          <button class="btn small" @click="exportFile"><Download :size="15" /> .drawio</button>
          <button class="btn small" @click="post({ action: 'export', format: 'xmlsvg' })"><Image :size="15" /> SVG</button>
        </div>
      </template>
      <h3>De onde vem o draw.io</h3>
      <div class="src small">
        <label><input type="radio" :checked="source === 'local'" @change="choose('local')" /> No seu PC (Docker, porta 8081)</label>
        <label><input type="radio" :checked="source === 'public'" @change="choose('public')" /> diagrams.net (internet)</label>
        <p class="muted">Para usar offline: <code>docker compose up -d drawio</code>. Os desenhos nunca saem do seu navegador.</p>
      </div>
    </aside>
    <section class="area">
      <iframe v-if="board && base" :key="board.id + base" ref="frame" :src="embedUrl(base)" title="Editor draw.io" />
      <div v-else-if="!board" class="empty panel">
        <div>
          <p>Nenhum diagrama ainda. Comece pelo desenho base: usuários → servidor → banco.</p>
          <button class="btn primary" @click="add()"><Plus :size="16" /> Criar diagrama</button>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.dv { display: grid; grid-template-columns: 280px 1fr; gap: 1rem; padding: 1rem; height: calc(100vh - 60px); }
.list { overflow-y: auto; }
.list h2 { margin-top: 0; }
h3 { font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin: 1.4rem 0 0.5rem; }
.row { display: flex; gap: 0.4rem; flex-wrap: wrap; }
ul { list-style: none; padding: 0; margin: 1rem 0 0; display: flex; flex-direction: column; gap: 0.3rem; }
li { display: flex; gap: 0.3rem; align-items: center; }
li input { flex: 1; min-width: 0; padding: 0.35rem 0.5rem; }
.pick { all: unset; flex: 1; cursor: pointer; padding: 0.4rem 0.5rem; border-radius: 8px; }
.pick:hover { background: var(--bg-2); }
.del { all: unset; cursor: pointer; color: var(--muted); padding: 0.3rem; }
.del:hover { color: var(--danger); }
.src { display: flex; flex-direction: column; gap: 0.3rem; }
.src label { display: flex; gap: 0.4rem; align-items: center; cursor: pointer; }
.area { min-width: 0; border-radius: var(--radius); overflow: hidden; border: 1px solid var(--line); }
iframe { width: 100%; height: 100%; border: 0; background: var(--bg); }
.empty { display: grid; place-items: center; height: 100%; text-align: center; border: 0; }
</style>
