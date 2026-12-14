import { reactive, watch } from 'vue'

/** What the learner has done, kept in this browser only. */
interface Progress { done: Record<string, boolean>; quiz: Record<string, number> }
const KEY = 'planta.progress.v1'

function load(): Progress {
  try { return { done: {}, quiz: {}, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return { done: {}, quiz: {} } }
}

export const progress = reactive(load())
watch(progress, (p) => localStorage.setItem(KEY, JSON.stringify(p)), { deep: true })
