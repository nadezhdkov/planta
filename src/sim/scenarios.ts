import { parse } from 'yaml'
import { renderMarkdown } from '../content/lessons'
import { splitFrontmatter } from '../content/frontmatter'
import { DEFAULTS, type Kind, type Params } from './sim'

export interface ScenarioNode { id: string; kind: Kind; label?: string; x: number; y: number; params: Params }
export interface Scenario { id: string; nodes: ScenarioNode[]; edges: [string, string][] }

const ROOT = '../../content/cenarios/'
const graphs = import.meta.glob<string>('../../content/cenarios/*/scenario.yaml', { query: '?raw', import: 'default', eager: true })
const texts = import.meta.glob<string>('../../content/cenarios/*/texto.md', { query: '?raw', import: 'default', eager: true })

export function parseScenario(id: string, src: string): Scenario {
  const raw = parse(src) as { nodes: (Omit<ScenarioNode, 'params'> & { params?: Params })[]; edges: [string, string][] }
  const nodes = raw.nodes.map((n) => {
    if (!(n.kind in DEFAULTS)) throw new Error(`${id}: unknown kind ${n.kind}`)
    return { ...n, params: { ...DEFAULTS[n.kind], ...(n.params ?? {}) } }
  })
  for (const [a, b] of raw.edges ?? [])
    if (!nodes.some((n) => n.id === a) || !nodes.some((n) => n.id === b)) throw new Error(`${id}: edge ${a} -> ${b} points to a missing node`)
  return { id, nodes, edges: raw.edges ?? [] }
}

/** Shown in this order; the cloud ones first because they are new to most learners. */
const ORDER = ['sandbox', 'load-balancing', 'queue-smoothing', 'serverless-cold-start', 'cdn-imagens', 'dynamo-provisionado', 'autoscaling',
  'thundering-herd', 'retry-storm', 'circuit-breaker', 'hot-partition', 'shard-skew']
export const scenarioIds = Object.keys(graphs)
  .map((p) => p.slice(ROOT.length).split('/')[0])
  .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99))

export function loadScenario(id: string): Scenario | undefined {
  const src = graphs[`${ROOT}${id}/scenario.yaml`]
  return src ? parseScenario(id, src) : undefined
}

export function scenarioText(id: string) {
  const src = texts[`${ROOT}${id}/texto.md`]
  if (!src) return undefined
  const { data, body } = splitFrontmatter(src)
  return { title: String(data.title ?? id), summary: String(data.summary ?? ''), html: renderMarkdown(body) }
}
