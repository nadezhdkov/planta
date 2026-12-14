<script setup lang="ts">
import { ChevronDown, ChevronUp, CircleSlash, Download, Lightbulb, Pause, Play, Redo2, RotateCcw, Timer, Trash2, TrendingUp, Undo2, Upload, Wallet } from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, provide, ref, shallowRef, watch, type Ref } from 'vue'
import { useRouter } from 'vue-router'
import { VueFlow, useVueFlow, type Connection, type Edge, type Node } from '@vue-flow/core'
import { MiniMap } from '@vue-flow/minimap'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'
import '@vue-flow/minimap/dist/style.css'
import { DEFAULTS, DT, Simulation, type Kind, type NodeStats, type Params } from '../sim/sim'
import { loadScenario, scenarioIds, scenarioText } from '../sim/scenarios'
import { COLORS, GROUPS, ICONS, PIECES, PROVIDERS, pieceName, type Provider } from '../sim/catalog'
import { PARAMS } from '../sim/params'
import { monthlyCost } from '../sim/cost'
import { History, parseDesign, serializeDesign, type DesignNode } from '../sim/design'
import SdNode from '../components/SdNode.vue'
import MiniChart from '../components/MiniChart.vue'

type NodeData = { kind: Kind; label: string; params: Params }

const props = defineProps<{ id?: string }>()
const router = useRouter()
const T: Record<string, string> = {
  'sd.scenario': 'Cenário', 'sd.play': 'Rodar', 'sd.pause': 'Pausar', 'sd.restart': 'Recomeçar', 'sd.speed': 'Velocidade',
  'sd.spike': 'Pico', 'sd.spikeHint': 'Multiplica o tráfego por 2,5 durante 2 segundos', 'sd.undo': 'Desfazer', 'sd.redo': 'Refazer',
  'sd.export': 'Exportar', 'sd.import': 'Importar', 'sd.reload': 'Voltar ao original', 'sd.palette': 'Peças',
  'sd.paletteCollapse': 'Recolher', 'sd.paletteExpand': 'Abrir', 'sd.dragHint': 'Arraste para o quadro ou clique. Ligue as peças puxando da bolinha direita para a esquerda.',
  'sd.requests': 'Pedidos dos usuários', 'sd.ok': 'Deram certo', 'sd.errors': 'Erros', 'sd.latency': 'Latência', 'sd.avg': 'Média',
  'sd.inspector': 'Inspetor', 'sd.name': 'Nome', 'sd.settings': 'Ajustes', 'sd.live': 'Agora', 'sd.in': 'Entrando', 'sd.out': 'Saindo',
  'sd.loadLabel': 'Carga', 'sd.remove': 'Remover peça', 'sd.selectNode': 'Clique numa peça para ver o que ela é e mudar os ajustes.',
  'sd.paletteHint': 'Dica: Delete apaga a peça ou ligação selecionada. Ctrl+Z desfaz.',
}
const t = (k: string, v?: Record<string, string>) => (T[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v?.[n] ?? '')
const PKEY = 'planta.provider'
const provider = ref<Provider>((localStorage.getItem(PKEY) as Provider) || 'generic')
watch(provider, (p) => localStorage.setItem(PKEY, p))

const scenarioId = computed(() => props.id || 'sandbox')
const text = computed(() => scenarioText(scenarioId.value))

// Cast avoids a too-deep type instantiation in Vue Flow's Node generics.
const nodes = ref([]) as unknown as Ref<Node<NodeData>[]>
const edges = ref([]) as unknown as Ref<Edge[]>
const selectedId = ref<string>()
const selected = computed(() => nodes.value.find((n) => n.id === selectedId.value))

const sim = new Simulation()
const stats = shallowRef(new Map<string, NodeStats>())
provide('sdStats', stats)
const running = ref(false)
const speed = ref(1)
const time = ref(0)
const HISTORY = 300
const history = ref({ ok: [] as number[], err: [] as number[], latency: [] as number[] })
let timer: number | undefined

function label(kind: Kind) {
  return pieceName(kind, provider.value)
}

function loadGraph() {
  const sc = loadScenario(scenarioId.value)
  if (!sc) return
  pause()
  nodes.value = sc.nodes.map((n) => ({
    id: n.id,
    type: 'sd',
    position: { x: n.x, y: n.y },
    data: { kind: n.kind, label: n.label ?? label(n.kind), params: { ...n.params } },
  }))
  edges.value = sc.edges.map(([s, d]) => ({ id: `${s}->${d}`, source: s, target: d }))
  selectedId.value = undefined
  syncGraph()
  resetSim()
  hist.clear()
  commit()
}

type Snapshot = { nodes: DesignNode[]; edges: [string, string][] }
const hist = new History<Snapshot>()
const histTick = ref(0)
const canUndo = computed(() => (histTick.value, hist.canUndo))
const canRedo = computed(() => (histTick.value, hist.canRedo))
const importError = ref('')

function snapshot(): Snapshot {
  return {
    nodes: nodes.value.map((n) => ({ id: n.id, kind: n.data!.kind, label: n.data!.label, x: Math.round(n.position.x), y: Math.round(n.position.y), params: { ...n.data!.params } })),
    edges: edges.value.map((e) => [e.source, e.target] as [string, string]),
  }
}
function commit() { hist.push(snapshot()); histTick.value++ }
let commitTimer: number | undefined
function commitSoon() { clearTimeout(commitTimer); commitTimer = window.setTimeout(commit, 300) }

function applySnapshot(sn: Snapshot) {
  nodes.value = sn.nodes.map((n) => ({ id: n.id, type: 'sd', position: { x: n.x, y: n.y }, data: { kind: n.kind, label: n.label, params: { ...n.params } } }))
  edges.value = sn.edges.map(([s, d]) => ({ id: `${s}->${d}`, source: s, target: d }))
  if (!nodes.value.some((n) => n.id === selectedId.value)) selectedId.value = undefined
  syncGraph()
}
function undo() { const s = hist.undo(); if (s) { applySnapshot(s); histTick.value++ } }
function redo() { const s = hist.redo(); if (s) { applySnapshot(s); histTick.value++ } }

function exportDesign() {
  const sn = snapshot()
  const url = URL.createObjectURL(new Blob([serializeDesign(sn.nodes, sn.edges)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${scenarioId.value}.design.json`
  a.click()
  URL.revokeObjectURL(url)
}
async function importDesign(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  importError.value = ''
  try {
    if (file.size > 500_000) throw new Error('file too big')
    const d = parseDesign(await file.text())
    pause()
    applySnapshot({ nodes: d.nodes, edges: d.edges })
    resetSim()
    commit()
  } catch (err) {
    importError.value = `Não deu para importar: ${(err as Error).message}`
  }
}
function onKey(e: KeyboardEvent) {
  const el = e.target as HTMLElement
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) && (el as HTMLInputElement).type !== 'range') return
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return
  const k = e.key.toLowerCase()
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
  else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo() }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

function syncGraph() {
  sim.setGraph(
    nodes.value.map((n) => ({ id: n.id, kind: n.data!.kind, params: n.data!.params })),
    edges.value.map((e) => ({ source: e.source, target: e.target })),
  )
}

function resetSim() {
  sim.reset()
  time.value = 0
  history.value = { ok: [], err: [], latency: [] }
  stats.value = new Map()
  paintEdges()
}

function tick() {
  for (let i = 0; i < speed.value; i++) sim.step()
  time.value = sim.t
  spiking.value = sim.spiking
  const m = new Map<string, NodeStats>()
  for (const n of nodes.value) {
    const s = sim.getStats(n.id)
    if (s) m.set(n.id, s)
  }
  stats.value = m
  const tot = sim.clientTotals()
  const h = history.value
  h.ok.push(tot.okRps)
  h.err.push(tot.errorRps)
  h.latency.push(tot.latencyMs)
  for (const k of ['ok', 'err', 'latency'] as const) if (h[k].length > HISTORY) h[k].shift()
  paintEdges()
}

function paintEdges() {
  for (const e of edges.value) {
    const rps = sim.edgeRps.get(`${e.source}->${e.target}`) ?? 0
    const target = stats.value.get(e.target)
    const bad = target && target.errorRps > 0.5
    e.animated = rps > 0
    e.label = rps > 0 ? `${rps >= 1000 ? (rps / 1000).toFixed(1) + 'k' : Math.round(rps)}/s` : ''
    e.style = { stroke: bad ? '#ef4444' : rps > 0 ? '#5b9bff' : '#2a2a31', strokeWidth: 1.5 + Math.min(5, Math.log10(1 + rps)) }
  }
}

const spiking = ref(false)
function spike() {
  sim.spike(2)
  play()
}

function play() {
  if (running.value) return
  running.value = true
  timer = window.setInterval(tick, DT * 1000)
}
function pause() {
  running.value = false
  clearInterval(timer)
}

watch(scenarioId, loadGraph, { immediate: true })
// Labels that were never renamed follow the chosen cloud.
watch(provider, () => {
  for (const n of nodes.value) if (Object.values(PIECES[n.data!.kind].names).includes(n.data!.label)) n.data!.label = label(n.data!.kind)
})
watch(() => [nodes.value.map((n) => [n.id, n.data!.label, n.data!.params]), edges.value.map((e) => e.id)], () => { syncGraph(); commitSoon() }, { deep: true })
onBeforeUnmount(() => { pause(); clearTimeout(commitTimer) })

function onConnect(c: Connection) {
  if (c.source === c.target) return
  const id = `${c.source}->${c.target}`
  if (edges.value.some((e) => e.id === id)) return
  edges.value = [...edges.value, { id, source: c.source, target: c.target }]
}

const { screenToFlowCoordinate } = useVueFlow()
// On smaller screens the palette starts closed so the diagram gets the room.
const paletteOpen = ref(window.innerWidth >= 1600)
function onDragStart(e: DragEvent, kind: Kind) {
  e.dataTransfer?.setData('application/x-sd-kind', kind)
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'copy'
}
function onDrop(e: DragEvent) {
  const kind = e.dataTransfer?.getData('application/x-sd-kind') as Kind | undefined
  if (!kind || !(kind in DEFAULTS)) return
  addNode(kind, screenToFlowCoordinate({ x: e.clientX, y: e.clientY }))
}

let counter = 0
function addNode(kind: Kind, at?: { x: number; y: number }) {
  const id = `${kind}-${Date.now().toString(36)}-${counter++}`
  const maxX = Math.max(0, ...nodes.value.map((n) => n.position.x))
  nodes.value = [
    ...nodes.value,
    { id, type: 'sd', position: at ?? { x: maxX / 2, y: 380 + (counter % 3) * 30 }, data: { kind, label: label(kind), params: { ...DEFAULTS[kind] } } },
  ]
  selectedId.value = id
}

function removeSelected() {
  const id = selectedId.value
  if (!id) return
  nodes.value = nodes.value.filter((n) => n.id !== id)
  edges.value = edges.value.filter((e) => e.source !== id && e.target !== id)
  selectedId.value = undefined
}

const selStats = computed(() => (selectedId.value ? stats.value.get(selectedId.value) : undefined))
const fmt = (n: number) => Math.round(n).toLocaleString('pt-BR')
const usd = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: n < 10 ? 2 : 0 })
const behindCdn = (id: string) => {
  const from = edges.value.filter((e) => e.target === id).map((e) => nodes.value.find((n) => n.id === e.source)?.data?.kind)
  return from.length > 0 && from.every((k) => k === 'cdn')
}
const costs = computed(() => nodes.value.map((n) => ({ id: n.id, label: n.data!.label, ...monthlyCost(n.data!.kind, n.data!.params, stats.value.get(n.id), { behindCdn: behindCdn(n.id) }) })).filter((c) => c.usd > 0 || c.note))
const totalCost = computed(() => costs.value.reduce((a, c) => a + c.usd, 0))
const clock = computed(() => time.value.toFixed(1) + ' s')
</script>

<template>
  <div class="sd-page">
    <aside class="left">
      <label class="pick">
        <span class="muted small">{{ t('sd.scenario') }}</span>
        <select :value="scenarioId" @change="router.push(`/simulador/${($event.target as HTMLSelectElement).value}`)">
          <option v-for="id in scenarioIds" :key="id" :value="id">{{ scenarioText(id)?.title ?? id }}</option>
        </select>
      </label>
      <article v-if="text" class="story">
        <h1>{{ text.title }}</h1>
        <p class="summary">{{ text.summary }}</p>
        <div class="prose" v-html="text.html" />
      </article>
    </aside>

    <section class="center">
      <div class="toolbar">
        <button v-if="!running" class="btn primary" @click="play"><Play :size="16" /> {{ t('sd.play') }}</button>
        <button v-else class="btn" @click="pause"><Pause :size="16" /> {{ t('sd.pause') }}</button>
        <button class="btn" @click="resetSim"><RotateCcw :size="16" /> {{ t('sd.restart') }}</button>
        <div class="speed" role="group" :aria-label="t('sd.speed')">
          <button v-for="s in [1, 2, 4]" :key="s" :class="{ on: speed === s }" @click="speed = s">{{ s }}×</button>
        </div>
        <button class="btn" :class="{ spiking }" :title="t('sd.spikeHint')" @click="spike"><TrendingUp :size="16" /> {{ t('sd.spike') }}</button>
        <span class="clock ic" aria-live="off"><Timer :size="16" /> {{ clock }}</span>
        <button class="btn small" :disabled="!canUndo" :title="t('sd.undo') + ' (Ctrl+Z)'" :aria-label="t('sd.undo')" @click="undo"><Undo2 :size="15" /></button>
        <button class="btn small" :disabled="!canRedo" :title="t('sd.redo') + ' (Ctrl+Y)'" :aria-label="t('sd.redo')" @click="redo"><Redo2 :size="15" /></button>
        <button class="btn small" @click="exportDesign"><Download :size="15" /> {{ t('sd.export') }}</button>
        <label class="btn small file"><Upload :size="15" /> {{ t('sd.import') }}<input type="file" accept="application/json,.json" hidden @change="importDesign" /></label>
        <button class="btn small" @click="loadGraph">{{ t('sd.reload') }}</button>
        <div class="speed" role="group" aria-label="Nomes da nuvem" title="Mostrar os nomes dos produtos de cada nuvem">
          <button v-for="p in PROVIDERS" :key="p.id" :class="{ on: provider === p.id }" @click="provider = p.id">{{ p.name }}</button>
        </div>
      </div>

      <p v-if="importError" class="import-error" role="alert">{{ importError }}</p>
      <div class="canvas" @dragover.prevent @drop.prevent="onDrop">
        <div class="palette" :class="{ closed: !paletteOpen }">
          <button class="pal-head" :aria-expanded="paletteOpen" @click="paletteOpen = !paletteOpen">
            <b>{{ t('sd.palette') }}</b>
            <component :is="paletteOpen ? ChevronUp : ChevronDown" :size="16" :aria-label="t(paletteOpen ? 'sd.paletteCollapse' : 'sd.paletteExpand')" />
          </button>
          <template v-if="paletteOpen">
            <p class="muted small hint">{{ t('sd.dragHint') }}</p>
            <div v-for="g in GROUPS" :key="g.title" class="group">
              <h4>{{ g.title }}</h4>
              <div class="chips">
                <button
                  v-for="k in g.kinds" :key="k" class="chip" draggable="true" :style="{ '--kind': COLORS[k] }" :title="PIECES[k].what"
                  @dragstart="onDragStart($event, k)" @click="addNode(k)"
                >
                  <component :is="ICONS[k]" :size="15" /> {{ label(k) }}
                </button>
              </div>
            </div>
          </template>
        </div>
        <div class="flow">
        <VueFlow
          v-model:nodes="nodes"
          v-model:edges="edges"
          :default-edge-options="{ type: 'smoothstep' }"
          :delete-key-code="['Delete', 'Backspace']"
          fit-view-on-init
          :max-zoom="1.5"
          :min-zoom="0.3"
          @connect="onConnect"
          @node-drag-stop="commit"
          @node-click="({ node }) => (selectedId = node.id)"
          @pane-click="selectedId = undefined"
          @nodes-change="(ch) => ch.some((c) => c.type === 'remove' && c.id === selectedId) && (selectedId = undefined)"
        >
          <template #node-sd="np"><SdNode :id="np.id" :selected="np.selected" :data="np.data" /></template>
          <Background pattern-color="#1c1c21" :gap="22" :size="1.4" />
          <Controls :show-interactive="false" />
          <MiniMap :width="150" :height="100" pannable zoomable :node-color="(n) => COLORS[(n.data as NodeData).kind]" mask-color="#08080acc" />
        </VueFlow>
        </div>
      </div>

      <div class="charts">
        <MiniChart
          :title="t('sd.requests')"
          :series="[
            { label: t('sd.ok'), color: '#4ade80', values: history.ok },
            { label: t('sd.errors'), color: '#ef4444', values: history.err },
          ]"
          unit="/s"
        />
        <MiniChart :title="t('sd.latency')" :series="[{ label: t('sd.avg'), color: '#f5a524', values: history.latency }]" unit=" ms" />
        <div class="cost" title="Se o tráfego de agora durasse o mês inteiro. Preços simplificados da AWS, só para comparar.">
          <span class="ic muted small"><Wallet :size="15" /> Custo por mês (aprox.)</span>
          <b class="total">{{ usd(totalCost) }}</b>
          <ul class="small">
            <li v-for="c in costs" :key="c.id"><span>{{ c.label }}</span> <b>{{ usd(c.usd) }}</b></li>
          </ul>
        </div>
      </div>
    </section>

    <aside class="right">
      <template v-if="selected">
        <h3 class="insp-title">{{ t('sd.inspector') }}</h3>
        <div class="insp-head">
          <component :is="ICONS[selected.data!.kind]" class="icon" :size="22" :style="{ color: COLORS[selected.data!.kind] }" />
          <input v-model="selected.data!.label" type="text" class="name" :aria-label="t('sd.name')" />
        </div>
        <p class="names small">
          <span v-for="p in PROVIDERS" :key="p.id" class="pill" :class="{ on: p.id === provider }">{{ p.name }}: {{ PIECES[selected.data!.kind].names[p.id] || 'não tem produto próprio' }}</span>
        </p>
        <p class="what">{{ PIECES[selected.data!.kind].what }}</p>
        <p class="analogy"><Lightbulb :size="16" class="bulb" /> {{ PIECES[selected.data!.kind].analogy }}</p>
        <p class="analogy"><CircleSlash :size="16" class="bulb no" /> <b>Quando não usar:</b> {{ PIECES[selected.data!.kind].whenNot }}</p>

        <h3>{{ t('sd.settings') }}</h3>
        <div v-for="p in PARAMS[selected.data!.kind]" :key="p.key" class="param">
          <label v-if="p.type === 'bool'" class="check">
            <input v-model="selected.data!.params[p.key]" type="checkbox" />
            {{ p.label }}
          </label>
          <template v-else>
            <label :for="`p-${p.key}`">
              {{ p.label }}:
              <b>{{ p.type === 'percent' ? Math.round(Number(selected.data!.params[p.key]) * 100) + '%' : selected.data!.params[p.key] }}</b>
              {{ p.unit }}
            </label>
            <input :id="`p-${p.key}`" v-model.number="selected.data!.params[p.key]" type="range" :min="p.min" :max="p.max" :step="p.step" />
          </template>
          <small v-if="p.help" class="muted help">{{ p.help }}</small>
        </div>

        <template v-if="selStats">
          <h3>{{ t('sd.live') }}</h3>
          <dl class="live">
            <dt>{{ t('sd.in') }}</dt><dd>{{ fmt(selStats.inRps) }} /s</dd>
            <dt>{{ t('sd.out') }}</dt><dd>{{ fmt(selStats.outRps) }} /s</dd>
            <dt>{{ t('sd.errors') }}</dt><dd :class="{ bad: selStats.errorRps > 0.5 }">{{ fmt(selStats.errorRps) }} /s</dd>
            <template v-if="PARAMS[selected.data!.kind].some((p) => p.key === 'capacity')">
              <dt>{{ t('sd.loadLabel') }}</dt><dd :class="{ bad: selStats.load > 1 }">{{ Math.round(selStats.load * 100) }}%</dd>
            </template>
            <dt>{{ t('sd.latency') }}</dt><dd>{{ fmt(selStats.latencyMs) }} ms</dd>
          </dl>
        </template>
        <button class="btn small danger" @click="removeSelected"><Trash2 :size="15" /> {{ t('sd.remove') }}</button>
      </template>

      <template v-else>
        <h3 class="insp-title">{{ t('sd.inspector') }}</h3>
        <p class="muted">{{ t('sd.selectNode') }}</p>
        <p class="muted small">{{ t('sd.paletteHint') }}</p>
      </template>
    </aside>
  </div>
</template>

<style scoped>
.sd-page { display: grid; grid-template-columns: 300px 1fr 280px; gap: 1rem; padding: 1rem; height: calc(100vh - 60px); }
.left, .right { overflow-y: auto; background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 1rem; }
.small { font-size: 0.85rem; }
.pick { display: flex; flex-direction: column; gap: 0.3rem; margin-bottom: 1rem; }
.pick select { font: inherit; background: var(--bg-2); color: var(--text); border: 1px solid var(--line); border-radius: 10px; padding: 0.5rem; }
.story h1 { font-size: 1.5rem; }
.summary { color: var(--muted); }
.prose { font-size: 0.95rem; }
.prose :deep(h3) { margin-top: 1.2rem; font-size: 1rem; }
.prose :deep(ol), .prose :deep(ul) { padding-left: 1.2rem; }
.prose :deep(li) { margin-bottom: 0.5rem; }
.center { display: flex; flex-direction: column; gap: 0.75rem; min-width: 0; }
.toolbar { display: flex; gap: 0.6rem; align-items: center; flex-wrap: wrap; }
.speed { display: flex; border: 1px solid var(--line-2); border-radius: 7px; overflow: hidden; }
.speed button { font: inherit; font-size: 0.88rem; font-weight: 600; background: var(--panel); color: var(--muted); border: 0; padding: 0.45rem 0.7rem; cursor: pointer; }
.speed button.on { background: var(--accent-soft); color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.spiking { border-color: #f5a524; background: #1f1607; }
.clock { font-family: var(--mono); font-variant-numeric: tabular-nums; font-weight: 600; margin-left: auto; }
.canvas { display: flex; flex: 1; min-height: 300px; border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden; background: var(--bg); }
.import-error { margin: 0; color: #f87171; font-size: 0.88rem; }
.file { cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }
.insp-title { color: var(--muted); margin-top: 0; }
.flow { position: relative; flex: 1; min-width: 0; }
.palette { flex: 0 0 196px; overflow-y: auto; background: var(--panel); border-right: 1px solid var(--line); padding: 0.6rem 0.75rem; }
.palette.closed { flex-basis: auto; align-self: flex-start; border: 1px solid var(--line); border-radius: 0 0 12px 0; }
.pal-head { all: unset; box-sizing: border-box; display: flex; width: 100%; justify-content: space-between; align-items: center; gap: 1rem; cursor: pointer; color: var(--text); }
.palette .hint { margin: 0.3rem 0 0.4rem; }
.group h4 { margin: 0.5rem 0 0.3rem; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
.chips { display: grid; grid-template-columns: 1fr; gap: 0.3rem; }
.chip { display: flex; align-items: center; gap: 0.4rem; font: inherit; font-size: 0.76rem; line-height: 1.2; font-weight: 600; text-align: left; color: var(--text); background: var(--bg-2); border: 1px solid var(--line-2); border-left: 2px solid var(--kind); border-radius: 6px; padding: 0.4rem 0.5rem; cursor: grab; }
.chip svg { color: var(--kind); flex-shrink: 0; }
.chip:hover, .chip:focus-visible { border-color: var(--kind); outline: none; }
.canvas :deep(.vue-flow__edge-textbg) { fill: var(--bg); }
.canvas :deep(.vue-flow__minimap) { background: var(--panel); border: 1px solid var(--line-2); border-radius: 6px; }
.canvas :deep(.vue-flow__edge-text) { fill: #a1a1aa; font-family: var(--mono); font-size: 11px; font-weight: 600; }
.canvas :deep(.vue-flow__handle) { width: 9px; height: 9px; background: #71717a; border: 2px solid var(--bg); }
.canvas :deep(.vue-flow__controls-button) { background: var(--panel); border-color: var(--line-2); fill: #a1a1aa; }
.canvas :deep(.vue-flow__edge.selected .vue-flow__edge-path) { stroke: #fff !important; }
.charts { display: grid; grid-template-columns: 1fr 1fr 0.8fr; gap: 0.75rem; }
.cost { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 0.6rem 0.8rem; display: flex; flex-direction: column; gap: 0.2rem; max-height: 150px; overflow-y: auto; }
.cost .total { font-family: var(--mono); font-size: 1.3rem; font-variant-numeric: tabular-nums; }
.cost ul { list-style: none; padding: 0; margin: 0; }
.cost li { display: flex; justify-content: space-between; gap: 0.5rem; font-variant-numeric: tabular-nums; }
.cost li span { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.names { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-top: 0.6rem; }
.names .pill { text-transform: none; letter-spacing: 0; font-weight: 600; }
.names .pill.on { border-color: var(--accent); color: var(--text); }
.no { color: #f87171; }
.help { display: block; line-height: 1.35; margin-top: 0.15rem; }
.insp-head { display: flex; gap: 0.5rem; align-items: center; }
.insp-head .icon { color: var(--accent); }
.bulb { color: #f5a524; vertical-align: -0.2em; }
.name { flex: 1; min-width: 0; font-weight: 700; }
.what { margin-top: 0.75rem; font-size: 0.92rem; }
.analogy { font-size: 0.88rem; color: var(--muted); }
h3 { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin-top: 1.2rem; }
.param { margin-bottom: 0.75rem; font-size: 0.88rem; }
.param input[type='range'] { width: 100%; accent-color: var(--accent); }
.check { display: flex; gap: 0.5rem; align-items: center; cursor: pointer; }
.check input { accent-color: var(--accent); width: 1.05rem; height: 1.05rem; }
.live { display: grid; grid-template-columns: auto 1fr; gap: 0.2rem 0.75rem; font-size: 0.88rem; font-variant-numeric: tabular-nums; }
.live dt { color: var(--muted); }
.live dd { margin: 0; text-align: right; }
.live .bad { color: #f87171; font-weight: 700; }
.danger:hover { border-color: var(--danger); }
.pal { display: flex; gap: 0.6rem; width: 100%; text-align: left; align-items: center; font: inherit; color: var(--text); background: var(--bg-2); border: 1px solid var(--line); border-radius: 10px; padding: 0.5rem 0.6rem; margin-bottom: 0.5rem; cursor: pointer; }
.pal:hover { border-color: var(--accent); }
.pal .icon { display: grid; place-items: center; width: 2.2rem; height: 2.2rem; flex-shrink: 0; border-radius: 9px; background: color-mix(in srgb, var(--accent) 14%, var(--bg-2)); color: var(--accent); }
.pal small { display: block; color: var(--muted); font-size: 0.75rem; line-height: 1.3; }
@media (max-width: 1200px) { .sd-page { grid-template-columns: 1fr; height: auto; } .canvas { min-height: 480px; } }
</style>
