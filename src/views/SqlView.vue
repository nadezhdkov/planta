<script setup lang="ts">
import { CircleCheck, Circle, Database as DbIcon, Lightbulb, Play, RotateCcw } from 'lucide-vue-next'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'
import { computed, onMounted, ref, shallowRef } from 'vue'
import type { Database } from 'sql.js'
import { EXERCISES, check, createShop, runSql, type QueryResult, type Verdict } from '../sql/engine'
import { progress } from '../progress'

const props = defineProps<{ id?: string }>()
const KEY = 'planta.sql.v1'
const saved: Record<string, string> = JSON.parse(localStorage.getItem(KEY) ?? '{}')

const db = shallowRef<Database>()
const loadError = ref('')
const exercise = computed(() => EXERCISES.find((e) => e.id === props.id))
const free = 'free'
const slot = computed(() => exercise.value?.id ?? free)
const sql = ref('')
const result = ref<QueryResult>()
const info = ref('')
const error = ref('')
const verdict = ref<Verdict>()
const showHint = ref(false)
const showAnswer = ref(false)
const tables = ref<{ name: string; cols: string[] }[]>([])
const isDone = (id: string) => !!progress.done[`sql-ex/${id}`]
const doneCount = computed(() => EXERCISES.filter((e) => isDone(e.id)).length)

function loadSlot() {
  sql.value = saved[slot.value] ?? (exercise.value ? '' : 'SELECT * FROM clientes;')
  result.value = undefined; info.value = ''; error.value = ''; verdict.value = undefined; showHint.value = false; showAnswer.value = false
}
function readSchema() {
  const r = runSql(db.value!, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").results[0]
  tables.value = (r?.rows ?? []).map(([n]) => ({ name: String(n), cols: (runSql(db.value!, `PRAGMA table_info(${n})`).results[0]?.rows ?? []).map((c) => `${c[1]} ${String(c[2]).toLowerCase()}`) }))
}
async function reset() {
  db.value?.close()
  db.value = await createShop(() => wasmUrl)
  readSchema()
  result.value = undefined; info.value = 'Banco restaurado: a loja voltou ao começo.'; error.value = ''; verdict.value = undefined
}
onMounted(async () => {
  try { db.value = await createShop(() => wasmUrl); readSchema(); loadSlot() } catch (e) { loadError.value = String(e) }
})

function persist() { saved[slot.value] = sql.value; localStorage.setItem(KEY, JSON.stringify(saved)) }
function run() {
  if (!db.value) return
  persist(); error.value = ''; info.value = ''; verdict.value = undefined
  try {
    const out = runSql(db.value, sql.value)
    result.value = out.results.at(-1)
    const ms = `${out.ms.toFixed(1)} ms`
    info.value = result.value ? `${result.value.rows.length} linha(s) em ${ms}` : `Executado em ${ms}. ${out.changes} linha(s) alterada(s).`
    if (!result.value) readSchema()
  } catch (e) { result.value = undefined; error.value = (e as Error).message }
}
function verify() {
  if (!db.value || !exercise.value) return
  run()
  if (error.value) return
  verdict.value = check(db.value, exercise.value, sql.value)
  if (verdict.value.ok) progress.done[`sql-ex/${exercise.value.id}`] = true
}
const cell = (v: unknown) => (v === null ? 'NULL' : String(v))
</script>

<template>
  <main class="container page sql">
    <header class="head">
      <div>
        <h1><DbIcon :size="26" /> Playground SQL</h1>
        <p class="muted">Um banco SQLite roda dentro do seu navegador, com a loja de exemplo das lições. Escreva consultas, rode e compare com o resultado esperado. Nada sai do seu computador.</p>
      </div>
      <button class="btn" @click="reset"><RotateCcw :size="16" /> Restaurar banco</button>
    </header>

    <p v-if="loadError" class="err">Não foi possível iniciar o SQLite: {{ loadError }}</p>

    <div class="layout">
      <aside class="side">
        <RouterLink to="/sql" class="item panel" :class="{ on: !exercise }"><b>Modo livre</b><small class="muted">Qualquer consulta, inclusive INSERT e UPDATE</small></RouterLink>
        <h3>Exercícios <small class="muted">{{ doneCount }}/{{ EXERCISES.length }}</small></h3>
        <RouterLink v-for="e in EXERCISES" :key="e.id" :to="`/sql/${e.id}`" class="item panel" :class="{ on: e.id === exercise?.id }">
          <component :is="isDone(e.id) ? CircleCheck : Circle" :size="16" :class="{ ok: isDone(e.id) }" />
          <span>{{ e.titulo }}</span>
        </RouterLink>
        <h3>Tabelas</h3>
        <div v-for="t in tables" :key="t.name" class="tbl panel"><b>{{ t.name }}</b><code v-for="c in t.cols" :key="c">{{ c }}</code></div>
      </aside>

      <section class="work">
        <div v-if="exercise" class="panel ex">
          <b>{{ exercise.titulo }}</b>
          <p>{{ exercise.enunciado }}</p>
          <p class="small muted">Lição relacionada: <RouterLink :to="`/licao/sql/${exercise.licao}`">{{ exercise.licao.replace(/^\d+-/, '').replace(/-/g, ' ') }}</RouterLink></p>
          <button v-if="exercise.dica" class="btn small" @click="showHint = !showHint"><Lightbulb :size="14" /> {{ showHint ? 'Esconder dica' : 'Dica' }}</button>
          <p v-if="showHint" class="hint">{{ exercise.dica }}</p>
        </div>

        <textarea v-model="sql" class="editor" spellcheck="false" rows="9" placeholder="SELECT ..." @keydown.ctrl.enter.prevent="exercise ? verify() : run()" @input="persist" />
        <div class="actions">
          <button class="btn primary" :disabled="!db" @click="run"><Play :size="16" /> Rodar</button>
          <button v-if="exercise" class="btn primary" :disabled="!db" @click="verify"><CircleCheck :size="16" /> Conferir resposta</button>
          <span class="muted small">Ctrl + Enter {{ exercise ? 'confere' : 'roda' }}</span>
        </div>

        <p v-if="verdict" class="verdict" :class="verdict.ok ? 'good' : 'bad'">{{ verdict.message }}</p>
        <p v-if="error" class="err">{{ error }}</p>
        <p v-if="info" class="muted small">{{ info }}</p>

        <div v-if="result" class="scroll panel">
          <table>
            <thead><tr><th v-for="c in result.columns" :key="c">{{ c }}</th></tr></thead>
            <tbody><tr v-for="(r, i) in result.rows.slice(0, 200)" :key="i"><td v-for="(v, j) in r" :key="j" :class="{ nul: v === null }">{{ cell(v) }}</td></tr></tbody>
          </table>
          <p v-if="result.rows.length > 200" class="muted small pad">Mostrando as primeiras 200 linhas.</p>
        </div>

        <div v-if="exercise" class="answer">
          <button class="btn small" @click="showAnswer = !showAnswer">{{ showAnswer ? 'Esconder' : 'Ver' }} uma resposta de referência</button>
          <pre v-if="showAnswer" class="panel">{{ exercise.solucao }}</pre>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.head { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; margin-bottom: 1.25rem; }
.head h1 { display: flex; align-items: center; gap: 0.5rem; font-size: 1.8rem; }
.head p { max-width: 70ch; }
.layout { display: grid; grid-template-columns: 260px 1fr; gap: 1.25rem; align-items: start; }
@media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
.side { display: flex; flex-direction: column; gap: 0.35rem; max-height: calc(100vh - 140px); overflow-y: auto; position: sticky; top: 76px; }
.side h3 { margin: 0.9rem 0 0.2rem; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
.item { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.65rem; text-decoration: none; color: var(--text); font-size: 0.88rem; flex-wrap: wrap; }
.item.on { box-shadow: inset 2px 0 0 var(--accent); background: var(--panel-2); }
.item .ok { color: #4ade80; }
.tbl { display: flex; flex-direction: column; padding: 0.5rem 0.65rem; font-size: 0.8rem; }
.tbl code { font-family: var(--mono); color: var(--muted); font-size: 0.74rem; }
.work { display: flex; flex-direction: column; gap: 0.75rem; min-width: 0; }
.ex { padding: 1rem; display: flex; flex-direction: column; gap: 0.4rem; align-items: flex-start; }
.ex p { margin: 0; }
.hint { background: var(--panel-2); padding: 0.5rem 0.75rem; border-radius: 6px; font-size: 0.9rem; }
.editor { width: 100%; font-family: var(--mono); font-size: 0.92rem; line-height: 1.5; padding: 0.85rem; background: var(--panel); color: var(--text); border: 1px solid var(--line); border-radius: 8px; resize: vertical; tab-size: 2; }
.editor:focus { outline: none; border-color: var(--accent); }
.actions { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
.verdict { margin: 0; padding: 0.6rem 0.85rem; border-radius: 6px; font-weight: 600; }
.verdict.good { background: #14532d66; color: #86efac; }
.verdict.bad { background: #7f1d1d66; color: #fca5a5; }
.err { color: #fca5a5; font-family: var(--mono); font-size: 0.85rem; margin: 0; white-space: pre-wrap; }
.scroll { overflow: auto; max-height: 420px; }
table { border-collapse: collapse; width: 100%; font-size: 0.88rem; }
th, td { text-align: left; padding: 0.4rem 0.75rem; border-bottom: 1px solid var(--line); white-space: nowrap; }
th { position: sticky; top: 0; background: var(--panel-2); font-family: var(--mono); font-size: 0.8rem; }
td.nul { color: var(--muted); font-style: italic; }
.pad { padding: 0.5rem 0.75rem; }
.answer pre { margin-top: 0.5rem; padding: 0.75rem; white-space: pre-wrap; font-family: var(--mono); font-size: 0.85rem; }
</style>
