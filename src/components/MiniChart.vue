<script setup lang="ts">
import { computed } from 'vue'

/** A small line chart for the last few seconds of the simulation. */
const props = defineProps<{
  title: string
  series: { label: string; color: string; values: number[] }[]
  unit?: string
}>()
const W = 320, H = 90
const max = computed(() => Math.max(1, ...props.series.flatMap((s) => s.values)) * 1.1)
const n = computed(() => Math.max(2, ...props.series.map((s) => s.values.length)))
function d(values: number[]) {
  return values.map((v, i) => `${i ? 'L' : 'M'}${(i / (n.value - 1)) * W},${H - (v / max.value) * H}`).join('')
}
const last = (v: number[]) => Math.round(v[v.length - 1] ?? 0)
</script>

<template>
  <figure class="mini">
    <figcaption>
      <span>{{ title }}</span>
      <span v-for="s in series" :key="s.label" class="leg"><i :style="{ background: s.color }" />{{ s.label }} <b>{{ last(s.values).toLocaleString() }}{{ unit }}</b></span>
    </figcaption>
    <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" role="img" :aria-label="title">
      <path v-for="s in series" :key="s.label" :d="d(s.values)" :stroke="s.color" fill="none" stroke-width="2" vector-effect="non-scaling-stroke" />
    </svg>
  </figure>
</template>

<style scoped>
.mini { margin: 0; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 0.6rem 0.75rem; }
figcaption { display: flex; flex-wrap: wrap; gap: 0.75rem; font-size: 0.75rem; color: var(--muted); margin-bottom: 0.3rem; }
figcaption > span:first-child { color: var(--text); font-weight: 700; flex-basis: 100%; }
.leg i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 0.3rem; }
.leg b { color: var(--text); font-variant-numeric: tabular-nums; }
svg { width: 100%; height: 70px; display: block; }
</style>
