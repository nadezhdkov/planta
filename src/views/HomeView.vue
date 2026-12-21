<script setup lang="ts">
import { CircleCheck, Circle, PlayCircle, Workflow, PenTool, FlaskConical, MessagesSquare } from 'lucide-vue-next'
import { LEVELS, lessonsOf } from '../content/lessons'
import { progress } from '../progress'

const doneIn = (level: (typeof LEVELS)[number]['id']) => lessonsOf(level).filter((l) => progress.done[l.id]).length
const steps = [
  { icon: PlayCircle, title: 'Entenda', text: 'Leia a lição (5 a 10 min) e, se quiser, veja um vídeo em português.' },
  { icon: CircleCheck, title: 'Teste', text: 'Responda o teste rápido. Errar faz parte: cada resposta explica o porquê.' },
  { icon: Workflow, title: 'Quebre', text: 'Abra o simulador, mude um número e veja o sistema ficar vermelho.' },
  { icon: PenTool, title: 'Desenhe', text: 'Faça o desenho no draw.io ou no caderno, com suas palavras.' },
]
</script>

<template>
  <main class="container page">
    <section class="hero">
      <h1>Aprenda System Design do zero, testando.</h1>
      <p class="muted lead">
        Uma trilha em três níveis, baseada no que se espera de júnior, pleno e sênior, mais uma trilha de SQL para fazer em paralelo. Cada assunto responde três
        perguntas: <b>o que é</b>, <b>por que existe</b> e <b>quando não usar</b>. Depois você mexe num simulador e vê acontecer.
      </p>
      <ol class="steps">
        <li v-for="(s, i) in steps" :key="s.title" class="panel">
          <component :is="s.icon" :size="22" class="si" />
          <b>{{ i + 1 }}. {{ s.title }}</b>
          <span class="muted small">{{ s.text }}</span>
        </li>
      </ol>
    </section>

    <section v-for="lv in LEVELS" :key="lv.id" class="level">
      <header class="lv-head">
        <div>
          <h2>{{ lv.title }}</h2>
          <p class="muted">{{ lv.tagline }}</p>
        </div>
        <div class="meter" :title="`${doneIn(lv.id)} de ${lessonsOf(lv.id).length} lições feitas`">
          <span>{{ doneIn(lv.id) }}/{{ lessonsOf(lv.id).length }}</span>
          <i><b :style="{ width: (lessonsOf(lv.id).length ? (doneIn(lv.id) / lessonsOf(lv.id).length) * 100 : 0) + '%' }" /></i>
        </div>
      </header>
      <p v-if="!lessonsOf(lv.id).length" class="muted">Em breve.</p>
      <ol class="lessons">
        <li v-for="l in lessonsOf(lv.id)" :key="l.id">
          <RouterLink :to="`/licao/${l.id}`" class="lesson panel" :class="{ done: progress.done[l.id] }">
            <component :is="progress.done[l.id] ? CircleCheck : Circle" :size="20" class="check" />
            <span class="num">{{ String(l.order).padStart(2, '0') }}</span>
            <span class="txt"><b>{{ l.title }}</b><small class="muted">{{ l.resumo }}</small></span>
          </RouterLink>
        </li>
      </ol>
    </section>

    <section class="more">
      <RouterLink to="/entrevistas" class="panel card"><MessagesSquare :size="22" /><b>Entrevistas guiadas</b><span class="muted small">Encurtador de URL, Google Drive, YouTube, bilheteria e outros, passo a passo.</span></RouterLink>
      <RouterLink to="/laboratorios" class="panel card"><FlaskConical :size="22" /><b>Laboratórios de nuvem</b><span class="muted small">S3, filas e funções de verdade, de graça, rodando no seu PC.</span></RouterLink>
    </section>
  </main>
</template>

<style scoped>
.hero h1 { font-size: clamp(1.8rem, 4vw, 2.6rem); max-width: 22ch; letter-spacing: -0.02em; }
.lead { max-width: 70ch; font-size: 1.08rem; }
.steps { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; margin: 1.5rem 0 2.5rem; }
.steps li { display: flex; flex-direction: column; gap: 0.3rem; padding: 1rem; }
.si { color: var(--accent); }
.level { margin-bottom: 2.5rem; }
.lv-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; }
.lv-head h2 { font-size: 1.6rem; margin: 0; }
.lv-head p { margin: 0.2rem 0 0.8rem; max-width: 70ch; }
.meter { display: flex; flex-direction: column; align-items: flex-end; gap: 0.4rem; font-family: var(--mono); font-size: 0.85rem; color: var(--muted); font-variant-numeric: tabular-nums; min-width: 120px; }
.meter i { display: block; width: 120px; height: 4px; border-radius: 2px; background: var(--bg-2); border: 1px solid var(--line); overflow: hidden; }
.meter b { display: block; height: 100%; background: var(--ok); }
.lessons { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 0.6rem; }
.lesson { display: flex; align-items: center; gap: 0.8rem; padding: 0.8rem 1rem; color: var(--text); text-decoration: none; }
.lesson:hover { border-color: var(--line-2); background: var(--panel-2); text-decoration: none; }
.lesson .check { color: var(--muted); }
.lesson.done .check { color: var(--ok); }
.num { font-family: var(--mono); font-size: 0.85rem; font-weight: 500; color: var(--muted); font-variant-numeric: tabular-nums; }
.txt { display: flex; flex-direction: column; line-height: 1.35; }
.txt small { font-size: 0.83rem; }
.more { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 0.75rem; }
.card { display: flex; flex-direction: column; gap: 0.3rem; color: var(--text); text-decoration: none; }
.card svg { color: var(--accent); }
.card:hover { border-color: var(--line-2); background: var(--panel-2); text-decoration: none; }
</style>
