<script setup lang="ts">
import { CircleCheck, CircleX } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import type { QuizItem } from '../content/lessons'

const props = defineProps<{ items: QuizItem[] }>()
const emit = defineEmits<{ finished: [score: number] }>()
const picked = ref<(number | undefined)[]>([])
watch(() => props.items, () => (picked.value = []), { immediate: true })
const answered = computed(() => picked.value.filter((p) => p !== undefined).length)
const score = computed(() => props.items.filter((q, i) => picked.value[i] === q.certa).length)
function pick(i: number, o: number) {
  if (picked.value[i] !== undefined) return
  picked.value[i] = o
  if (answered.value === props.items.length) emit('finished', score.value)
}
</script>

<template>
  <div class="quiz">
    <div v-for="(q, i) in items" :key="i" class="q panel">
      <p class="pergunta"><b>{{ i + 1 }}.</b> {{ q.pergunta }}</p>
      <div class="opts">
        <button
          v-for="(o, j) in q.opcoes" :key="j" class="opt"
          :class="{ right: picked[i] !== undefined && j === q.certa, wrong: picked[i] === j && j !== q.certa }"
          :disabled="picked[i] !== undefined" @click="pick(i, j)"
        >
          <CircleCheck v-if="picked[i] !== undefined && j === q.certa" :size="17" />
          <CircleX v-else-if="picked[i] === j" :size="17" />
          {{ o }}
        </button>
      </div>
      <p v-if="picked[i] !== undefined" class="why" :class="picked[i] === q.certa ? 'ok' : 'no'">
        <b>{{ picked[i] === q.certa ? 'Isso!' : 'Quase.' }}</b> {{ q.porque }}
      </p>
    </div>
    <p v-if="answered === items.length" class="result">
      Você acertou <b>{{ score }} de {{ items.length }}</b>.
      <button class="btn small" @click="picked = []">Refazer</button>
    </p>
  </div>
</template>

<style scoped>
.quiz { display: flex; flex-direction: column; gap: 0.75rem; }
.pergunta { font-weight: 600; }
.opts { display: grid; gap: 0.4rem; }
.opt { display: flex; align-items: center; gap: 0.5rem; text-align: left; font: inherit; color: var(--text); background: var(--bg-2); border: 1px solid var(--line-2); border-radius: 7px; padding: 0.55rem 0.8rem; cursor: pointer; }
.opt:hover:not(:disabled) { border-color: var(--accent); background: var(--panel-2); }
.opt:disabled { cursor: default; }
.opt.right { border-color: #22c55e; background: #0b1f14; }
.opt.wrong { border-color: #ef4444; background: #1f0c0c; }
.why { margin: 0.6rem 0 0; font-size: 0.94rem; }
.why.ok b { color: #4ade80; }
.why.no b { color: #fbbf24; }
.result { display: flex; align-items: center; gap: 0.8rem; }
</style>
