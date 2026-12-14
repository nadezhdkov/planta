import { DEFAULTS, type Kind, type Params } from './sim'
import { PARAMS } from './params'

/** A diagram as saved to a file: just data, safe to share. */
export interface DesignNode { id: string; kind: Kind; label: string; x: number; y: number; params: Params }
export interface Design { version: 1; nodes: DesignNode[]; edges: [string, string][] }

export const MAX_NODES = 60

export function serializeDesign(nodes: DesignNode[], edges: [string, string][]): string {
  return JSON.stringify({ version: 1, nodes, edges } satisfies Design, null, 2)
}

/**
 * Read a design from text, checking everything: unknown kinds, wrong types, numbers out of range and
 * edges that point nowhere are rejected or repaired, so a bad file can never break the simulator.
 */
export function parseDesign(text: string): Design {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new Error('not valid JSON') }
  if (!raw || typeof raw !== 'object') throw new Error('not a design')
  const r = raw as Record<string, unknown>
  if (r.version !== 1) throw new Error('unknown version')
  if (!Array.isArray(r.nodes) || !Array.isArray(r.edges)) throw new Error('nodes and edges are required')
  if (r.nodes.length > MAX_NODES) throw new Error(`more than ${MAX_NODES} nodes`)

  const ids = new Set<string>()
  const nodes: DesignNode[] = r.nodes.map((n: unknown, i: number) => {
    const o = (n ?? {}) as Record<string, unknown>
    const kind = o.kind as Kind
    if (typeof o.id !== 'string' || !o.id || o.id.length > 80) throw new Error(`node ${i}: bad id`)
    if (ids.has(o.id)) throw new Error(`node ${i}: repeated id ${o.id}`)
    if (typeof kind !== 'string' || !(kind in DEFAULTS)) throw new Error(`node ${i}: unknown kind`)
    ids.add(o.id)
    const given = (o.params ?? {}) as Record<string, unknown>
    const params: Params = { ...DEFAULTS[kind] }
    for (const spec of PARAMS[kind]) {
      const v = given[spec.key]
      if (spec.type === 'bool') { if (typeof v === 'boolean') params[spec.key] = v }
      else if (typeof v === 'number' && Number.isFinite(v)) params[spec.key] = Math.min(spec.max ?? Infinity, Math.max(spec.min ?? -Infinity, v))
    }
    const coord = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-5000, Math.min(5000, v)) : 0)
    return { id: o.id, kind, label: typeof o.label === 'string' ? o.label.slice(0, 40) : kind, x: coord(o.x), y: coord(o.y), params }
  })

  const seen = new Set<string>()
  const edges: [string, string][] = []
  for (const e of r.edges) {
    if (!Array.isArray(e) || e.length !== 2 || !ids.has(e[0]) || !ids.has(e[1])) throw new Error('an edge points to a missing node')
    const key = `${e[0]}->${e[1]}`
    if (e[0] === e[1] || seen.has(key)) continue
    seen.add(key)
    edges.push([e[0], e[1]])
  }
  return { version: 1, nodes, edges }
}

/** Undo/redo over whole-design snapshots (small diagrams, so copying is cheap). */
export class History<T> {
  private past: string[] = []
  private future: string[] = []
  constructor(private limit = 100) {}
  push(state: T) {
    const s = JSON.stringify(state)
    if (this.past[this.past.length - 1] === s) return
    this.past.push(s)
    if (this.past.length > this.limit) this.past.shift()
    this.future = []
  }
  undo(): T | undefined {
    if (this.past.length < 2) return undefined
    this.future.push(this.past.pop()!)
    return JSON.parse(this.past[this.past.length - 1])
  }
  redo(): T | undefined {
    const s = this.future.pop()
    if (s === undefined) return undefined
    this.past.push(s)
    return JSON.parse(s)
  }
  get canUndo() { return this.past.length > 1 }
  get canRedo() { return this.future.length > 0 }
  clear() { this.past = []; this.future = [] }
}
