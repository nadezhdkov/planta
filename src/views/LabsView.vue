<script setup lang="ts">
import { BookOpen } from 'lucide-vue-next'
import { computed, nextTick, ref, watch } from 'vue'
import { LABS } from '../content/extras'
import { findLesson } from '../content/lessons'
import { progress } from '../progress'

const props = defineProps<{ id?: string }>()
const lab = computed(() => LABS.find((l) => l.id === props.id) ?? LABS[0])
const body = ref<HTMLElement>()

// A copy button on every command block.
watch(lab, async () => {
  await nextTick()
  body.value?.querySelectorAll('pre').forEach((pre) => {
    if (pre.querySelector('.copy')) return
    const b = document.createElement('button')
    b.className = 'copy'
    b.textContent = 'Copiar'
    b.onclick = () => { navigator.clipboard.writeText(pre.innerText.replace(/Copiar$|Copiado!$/, '').trim()); b.textContent = 'Copiado!'; setTimeout(() => (b.textContent = 'Copiar'), 1500) }
    pre.appendChild(b)
  })
}, { immediate: true })
</script>

<template>
  <main class="container page labs">
    <aside>
      <h2>Laboratórios</h2>
      <p class="muted small">Comandos de verdade da AWS e do Azure, rodando numa imitação no seu PC. Sem conta, sem cobrança.</p>
      <ol>
        <li v-for="l in LABS" :key="l.id">
          <RouterLink :to="`/laboratorios/${l.id}`" :class="{ on: l.id === lab.id, done: progress.done['lab:' + l.id] }">{{ l.title }}</RouterLink>
        </li>
      </ol>
    </aside>
    <article v-if="lab">
      <h1>{{ lab.title }}</h1>
      <p class="muted lead">{{ lab.resumo }}</p>
      <p v-if="lab.licao && findLesson(lab.licao)" class="small">
        <RouterLink :to="`/licao/${lab.licao}`" class="ic"><BookOpen :size="15" /> Lição relacionada: {{ findLesson(lab.licao)!.title }}</RouterLink>
      </p>
      <div ref="body" class="prose" v-html="lab.html" />
      <button class="btn" :class="{ primary: !progress.done['lab:' + lab.id] }" @click="progress.done['lab:' + lab.id] = !progress.done['lab:' + lab.id]">
        {{ progress.done['lab:' + lab.id] ? 'Feito' : 'Marcar como feito' }}
      </button>
    </article>
  </main>
</template>

<style scoped>
.labs { display: grid; grid-template-columns: 260px 1fr; gap: 2rem; max-width: 1180px; }
aside { position: sticky; top: 80px; align-self: start; }
aside h2 { margin-top: 0; }
ol { padding-left: 1.2rem; display: flex; flex-direction: column; gap: 0.35rem; }
ol a { color: var(--muted); }
ol a.on { color: var(--accent); font-weight: 700; }
ol a.done::after { content: ' ✓'; color: var(--accent); }
article { min-width: 0; max-width: 820px; }
h1 { font-size: 2rem; }
.lead { font-size: 1.08rem; }
.prose :deep(pre) { position: relative; padding-right: 5rem; }
.prose :deep(.copy) { position: absolute; top: 0.5rem; right: 0.5rem; font: inherit; font-size: 0.75rem; font-weight: 700; background: var(--panel); color: var(--text); border: 1px solid var(--line); border-radius: 7px; padding: 0.2rem 0.55rem; cursor: pointer; }
.prose :deep(.copy:hover) { border-color: var(--accent); }
@media (max-width: 900px) { .labs { grid-template-columns: 1fr; } aside { position: static; } }
</style>
