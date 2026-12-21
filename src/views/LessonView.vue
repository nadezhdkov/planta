<script setup lang="ts">
import { Database, ArrowLeft, ArrowRight, CircleCheck, NotebookPen, PenTool, Workflow } from 'lucide-vue-next'
import { computed } from 'vue'
import { LESSONS, LEVELS, findLesson, renderMarkdown } from '../content/lessons'
import { progress } from '../progress'
import QuizBox from '../components/QuizBox.vue'
import VideoList from '../components/VideoList.vue'

const props = defineProps<{ level: string; slug: string }>()
const lesson = computed(() => findLesson(`${props.level}/${props.slug}`))
const html = computed(() => (lesson.value ? renderMarkdown(lesson.value.body) : ''))
const idx = computed(() => LESSONS.findIndex((l) => l.id === lesson.value?.id))
const prev = computed(() => LESSONS[idx.value - 1])
const next = computed(() => LESSONS[idx.value + 1])
const levelName = computed(() => LEVELS.find((l) => l.id === lesson.value?.level)?.title)

function onQuiz(score: number) {
  const l = lesson.value!
  progress.quiz[l.id] = Math.max(progress.quiz[l.id] ?? 0, score)
}
</script>

<template>
  <main v-if="lesson" class="container page lesson">
    <RouterLink to="/" class="back ic"><ArrowLeft :size="16" /> Trilha</RouterLink>
    <header>
      <span class="pill">{{ levelName }} · {{ String(lesson.order).padStart(2, '0') }}</span>
      <h1>{{ lesson.title }}</h1>
      <p class="muted lead">{{ lesson.resumo }}</p>
      <nav class="jump small">
        <a href="#conteudo">Lição</a>
        <a v-if="lesson.videos.length" href="#videos">Vídeos</a>
        <a v-if="lesson.quiz.length" href="#teste">Teste rápido</a>
        <a href="#pratique-agora">Praticar</a>
      </nav>
    </header>

    <article id="conteudo" class="prose" v-html="html" />

    <section v-if="lesson.videos.length" id="videos">
      <h2>Vídeos em português</h2>
      <VideoList :videos="lesson.videos" />
    </section>

    <section v-if="lesson.quiz.length" id="teste">
      <h2>Teste rápido</h2>
      <QuizBox :items="lesson.quiz" @finished="onQuiz" />
    </section>

    <section id="pratique-agora">
      <h2>Praticar agora</h2>
      <div class="actions">
        <RouterLink v-if="lesson.pratica" :to="`/simulador/${lesson.pratica}`" class="btn primary"><Workflow :size="17" /> Abrir no simulador</RouterLink>
        <RouterLink v-if="lesson.level === 'sql'" to="/sql" class="btn primary"><Database :size="17" /> Playground SQL</RouterLink>
        <RouterLink to="/desenhar" class="btn"><PenTool :size="17" /> Desenhar no draw.io</RouterLink>
        <RouterLink to="/caderno" class="btn"><NotebookPen :size="17" /> Anotar no caderno</RouterLink>
      </div>
    </section>

    <footer class="foot">
      <button class="btn" :class="{ primary: !progress.done[lesson.id] }" @click="progress.done[lesson.id] = !progress.done[lesson.id]">
        <CircleCheck :size="17" /> {{ progress.done[lesson.id] ? 'Feita (clique para desmarcar)' : 'Marcar como feita' }}
      </button>
      <div class="pn">
        <RouterLink v-if="prev" :to="`/licao/${prev.id}`" class="btn small"><ArrowLeft :size="15" /> {{ prev.title }}</RouterLink>
        <RouterLink v-if="next" :to="`/licao/${next.id}`" class="btn small">{{ next.title }} <ArrowRight :size="15" /></RouterLink>
      </div>
    </footer>
  </main>
  <main v-else class="container page"><p>Lição não encontrada. <RouterLink to="/">Voltar para a trilha</RouterLink></p></main>
</template>

<style scoped>
.lesson { max-width: 900px; }
.back { color: var(--muted); font-size: 0.9rem; }
header h1 { font-size: 2.2rem; margin-top: 0.6rem; letter-spacing: -0.02em; }
.lead { font-size: 1.1rem; }
.jump { display: flex; gap: 1rem; padding-bottom: 1rem; border-bottom: 1px solid var(--line); }
section { margin-top: 2.5rem; }
section h2 { font-size: 1.25rem; color: #fff; }
.actions { display: flex; gap: 0.6rem; flex-wrap: wrap; }
.actions a:hover { text-decoration: none; }
.foot { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.pn { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.pn a:hover { text-decoration: none; }
</style>
