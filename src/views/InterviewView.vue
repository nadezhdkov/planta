<script setup lang="ts">
import { Eye, Lightbulb, PenTool, Timer, Workflow } from 'lucide-vue-next'
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { INTERVIEWS } from '../content/extras'
import { renderMarkdown } from '../content/lessons'
import VideoList from '../components/VideoList.vue'

const props = defineProps<{ id?: string }>()
const iv = computed(() => INTERVIEWS.find((i) => i.id === props.id) ?? INTERVIEWS[0])

// Answers stay in this browser: { [interview]: { [step]: text } }
const KEY = 'planta.entrevistas.v1'
const answers = reactive<Record<string, Record<string, string>>>(JSON.parse(localStorage.getItem(KEY) ?? '{}'))
watch(answers, (a) => localStorage.setItem(KEY, JSON.stringify(a)), { deep: true })
const mine = computed(() => (answers[iv.value.id] ??= {}))

const hints = ref(new Set<string>())
const shown = ref(new Set<string>())
watch(iv, () => { hints.value = new Set(); shown.value = new Set() })
const toggle = (set: Set<string>, k: string) => (set.has(k) ? set.delete(k) : set.add(k))

// Practice clock: real interviews are 45-60 minutes.
const seconds = ref(0)
let timer: number | undefined
const running = ref(false)
function clock() {
  if (running.value) { clearInterval(timer); running.value = false; return }
  running.value = true
  timer = window.setInterval(() => seconds.value++, 1000)
}
onBeforeUnmount(() => clearInterval(timer))
const mmss = computed(() => `${String(Math.floor(seconds.value / 60)).padStart(2, '0')}:${String(seconds.value % 60).padStart(2, '0')}`)
const levelName: Record<string, string> = { junior: 'Júnior', pleno: 'Pleno', senior: 'Sênior', sql: 'SQL' }
</script>

<template>
  <main class="container page iv">
    <aside>
      <h2>Entrevistas</h2>
      <p class="muted small">Resolva passo a passo, escrevendo com suas palavras. Só depois compare com a resposta de referência.</p>
      <ol>
        <li v-for="i in INTERVIEWS" :key="i.id">
          <RouterLink :to="`/entrevistas/${i.id}`" :class="{ on: i.id === iv.id }">{{ i.title }}</RouterLink>
          <span class="pill">{{ levelName[i.nivel] ?? i.nivel }}</span>
        </li>
      </ol>
      <RouterLink to="/licao/junior/08-como-fazer-a-entrevista" class="small">Como responder: o roteiro de 6 passos</RouterLink>
    </aside>

    <article v-if="iv">
      <header class="head">
        <div>
          <span class="pill">{{ levelName[iv.nivel] ?? iv.nivel }}</span>
          <h1>{{ iv.title }}</h1>
        </div>
        <button class="btn" :class="{ primary: running }" @click="clock"><Timer :size="16" /> {{ mmss }}</button>
      </header>
      <div class="panel enunciado">
        <b>O problema</b>
        <p>{{ iv.enunciado }}</p>
      </div>

      <section v-for="(s, n) in iv.passos" :key="s.id" class="step">
        <h2><span class="n">{{ n + 1 }}</span> {{ s.titulo }}</h2>
        <p>{{ s.pergunta }}</p>
        <textarea v-model="mine[s.id]" :placeholder="`Sua resposta para ${s.titulo.toLowerCase()}…`" :aria-label="s.titulo" />
        <div class="row">
          <button v-if="s.dicas?.length" class="btn small" @click="toggle(hints, s.id)"><Lightbulb :size="15" /> {{ hints.has(s.id) ? 'Esconder dica' : 'Dica' }}</button>
          <button class="btn small" @click="toggle(shown, s.id)"><Eye :size="15" /> {{ shown.has(s.id) ? 'Esconder referência' : 'Comparar com a referência' }}</button>
          <span v-if="!mine[s.id]?.trim() && !shown.has(s.id)" class="muted small">Tente escrever algo antes, mesmo que incompleto.</span>
        </div>
        <ul v-if="hints.has(s.id)" class="hints"><li v-for="d in s.dicas" :key="d">{{ d }}</li></ul>
        <div v-if="shown.has(s.id)" class="ref prose" v-html="renderMarkdown(s.referencia)" />
      </section>

      <section class="step">
        <h2>Depois</h2>
        <div class="row">
          <RouterLink to="/desenhar" class="btn"><PenTool :size="16" /> Desenhar a solução</RouterLink>
          <RouterLink v-if="iv.pratica" :to="`/simulador/${iv.pratica}`" class="btn"><Workflow :size="16" /> Testar no simulador</RouterLink>
        </div>
      </section>
      <section v-if="iv.videos.length" class="step">
        <h2>Vídeos</h2>
        <VideoList :videos="iv.videos" />
      </section>
    </article>
  </main>
</template>

<style scoped>
.iv { display: grid; grid-template-columns: 260px 1fr; gap: 2rem; }
aside { position: sticky; top: 80px; align-self: start; }
aside h2 { margin-top: 0; }
ol { padding-left: 1.2rem; display: flex; flex-direction: column; gap: 0.45rem; margin-bottom: 1.2rem; }
ol li a { color: var(--muted); margin-right: 0.4rem; }
ol li a.on { color: var(--accent); font-weight: 700; }
article { min-width: 0; max-width: 860px; }
.head { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; }
.head h1 { font-size: 2rem; margin-top: 0.5rem; }
.head .btn { font-family: var(--mono); font-variant-numeric: tabular-nums; }
.enunciado p { margin: 0.4rem 0 0; white-space: pre-line; }
.step { margin-top: 2rem; }
.step h2 { display: flex; align-items: center; gap: 0.6rem; font-size: 1.25rem; }
.n { display: inline-grid; place-items: center; width: 1.8rem; height: 1.8rem; border-radius: 50%; background: var(--accent-soft); color: var(--accent); border: 1px solid var(--accent); font-family: var(--mono); font-size: 0.85rem; }
.row { display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; margin-top: 0.5rem; }
.row a:hover { text-decoration: none; }
.hints { margin: 0.6rem 0 0; padding: 0.6rem 0.6rem 0.6rem 1.8rem; background: #1a160a; border: 1px solid #4a3d12; border-radius: 10px; }
.ref { margin-top: 0.6rem; padding: 0.8rem 1rem; background: var(--bg-2); border: 1px solid var(--accent); border-radius: 10px; font-size: 0.97rem; }
@media (max-width: 900px) { .iv { grid-template-columns: 1fr; } aside { position: static; } }
</style>
