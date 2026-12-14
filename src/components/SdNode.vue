<script setup lang="ts">
import { CircleX, Flame, RefreshCw, Snowflake, Zap } from 'lucide-vue-next'
import { computed, inject, type Ref } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import type { Kind, NodeStats, Params } from '../sim/sim'
import { COLORS, ICONS } from '../sim/catalog'
import { LEAVES } from '../sim/params'

const props = defineProps<{ id: string; selected?: boolean; data: { kind: Kind; label: string; params: Params } }>()
const T: Record<string, string> = {
  'sd.down': 'fora do ar', 'sd.rps': 'req/s', 'sd.errShort': 'erros', 'sd.waiting': 'esperando', 'sd.inLine': 'na fila',
  'sd.retries': 'retentativas', 'sd.breakerState': 'disjuntor', 'sd.closed': 'fechado', 'sd.open': 'aberto', 'sd.half': 'testando',
  'sd.copies': 'cópias', 'sd.hot.warm': 'chave quente ok', 'sd.hot.expired': 'chave venceu', 'sd.hot.refilling': 'recalculando',
}
const t = (k: string) => T[k] ?? k
const stats = inject<Ref<Map<string, NodeStats>>>('sdStats')!
const s = computed(() => stats.value.get(props.id))
const fmt = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : Math.round(n).toString())

const health = computed(() => {
  const st = s.value
  if (props.data.params.down) return 'down'
  if (!st) return 'idle'
  if (st.errorRps > 0.5 || (st.hotKey && st.hotKey !== 'warm')) return 'bad'
  if (st.util > 0.85 || st.backlog > 1) return 'warn'
  return st.inRps > 0 || st.outRps > 0 ? 'ok' : 'idle'
})
const showUtil = computed(() => ['server', 'database', 'worker', 'queue', 'function', 'nosql', 'objectStore', 'replicaDb'].includes(props.data.kind))
</script>

<template>
  <div class="sd" :class="[health, { selected }]" :style="{ '--kind': COLORS[data.kind] }">
    <Handle v-if="data.kind !== 'client'" type="target" :position="Position.Left" />
    <div class="top">
      <component :is="ICONS[data.kind]" class="icon" :size="16" aria-hidden="true" />
      <span class="label">{{ data.label }}</span>
    </div>
    <div v-if="data.params.down" class="line bad-text ic"><CircleX :size="13" /> {{ t('sd.down') }}</div>
    <template v-else-if="s">
      <div class="line">
        <template v-if="data.kind === 'client'">{{ fmt(s.outRps) }} {{ t('sd.rps') }}</template>
        <template v-else>{{ fmt(s.inRps) }} {{ t('sd.rps') }}</template>
        <span v-if="s.errorRps > 0.5" class="bad-text"> · {{ fmt(s.errorRps) }} {{ t('sd.errShort') }}</span>
      </div>
      <div v-if="showUtil" class="bar" :title="`${Math.round(s.util * 100)}%`">
        <i :style="{ width: Math.round(s.util * 100) + '%' }" />
      </div>
      <div v-if="data.kind === 'queue'" class="line muted">{{ fmt(s.backlog) }} {{ t('sd.waiting') }}</div>
      <div v-else-if="s.backlog > 1" class="line warn-text">{{ fmt(s.backlog) }} {{ t('sd.inLine') }}</div>
      <div v-if="s.retryRps && s.retryRps > 0.5" class="line warn-text ic"><RefreshCw :size="12" /> {{ fmt(s.retryRps) }} {{ t('sd.retries') }}</div>
      <div v-if="s.breaker" class="line ic" :class="s.breaker === 'closed' ? 'muted' : 'bad-text'"><Zap :size="13" /> {{ t('sd.breakerState') }}: {{ t('sd.' + s.breaker) }}</div>
      <div v-if="data.kind === 'function'" class="line muted">{{ s.replicas ?? 0 }} {{ t('sd.copies') }} ligadas</div>
      <div v-else-if="s.replicas && s.replicas > 1" class="line muted">{{ s.replicas }} {{ t('sd.copies') }}</div>
      <div v-if="s.coldShare && s.coldShare > 0.001" class="line warn-text ic"><Snowflake :size="12" /> cold start</div>
      <div v-if="s.hotKey" class="line" :class="[s.hotKey === 'warm' ? 'muted' : 'bad-text', 'ic']"><Flame :size="13" /> {{ t('sd.hot.' + s.hotKey) }}</div>
    </template>
    <Handle v-if="!LEAVES.includes(data.kind)" type="source" :position="Position.Right" />
  </div>
</template>

<style scoped>
.sd {
  min-width: 150px; padding: 0.55rem 0.75rem; border-radius: 8px; font-family: var(--mono);
  background: var(--panel); border: 1px solid var(--line-2); border-left: 5px solid var(--kind); color: var(--text); font-size: 12px;
  box-shadow: 0 6px 18px -8px #000;
}
.sd.selected { outline: 1px solid var(--accent); outline-offset: 3px; }
.sd.ok { border-color: #22c55e; }
.sd.warn { border-color: #f5a524; }
.sd.bad { border-color: #ef4444; box-shadow: 0 0 18px -2px #ef444488; }
.sd.down { border-color: #ef4444; opacity: 0.6; border-style: dashed; }
.top { display: flex; gap: 0.4rem; align-items: center; font-weight: 700; font-size: 13px; }
.top .icon { color: var(--kind); }
.ic { display: flex; align-items: center; gap: 0.25rem; }
.line { margin-top: 0.2rem; font-variant-numeric: tabular-nums; }
.bar { height: 4px; background: var(--bg); border-radius: 3px; margin-top: 0.35rem; overflow: hidden; }
.bar i { display: block; height: 100%; background: linear-gradient(90deg, #22c55e, #f5a524 70%, #ef4444); transition: width 0.15s; }
.bad-text { color: #f87171; font-weight: 700; }
.warn-text { color: #f5a524; }
.muted { color: var(--muted); }
</style>
