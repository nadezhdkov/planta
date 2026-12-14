/**
 * A small traffic simulator for system design diagrams.
 *
 * Traffic is modelled as a fluid: every tick (0.1 s of simulated time) each node receives an
 * amount of requests, handles what its capacity allows, queues or drops the rest, and passes
 * what it served on to the nodes it connects to. A second pass, from the leaves back to the
 * clients, works out the latency and the share of requests that succeed as seen from each node.
 *
 * It is not a benchmark. It is meant to make cause and effect visible: overload a database and
 * latency climbs, then requests time out; let a hot cache key expire and watch the herd arrive.
 */

export type Kind =
  | 'client' | 'loadBalancer' | 'server' | 'cache' | 'database' | 'queue' | 'worker'
  | 'apiGateway' | 'circuitBreaker' | 'external' | 'shardRouter' | 'replicaDb'
  | 'function' | 'cdn' | 'objectStore' | 'nosql'
export type Params = Record<string, number | boolean>

export interface SimNode {
  id: string
  kind: Kind
  params: Params
}

export interface SimEdge {
  source: string
  target: string
}

export interface NodeStats {
  /** Requests per second arriving. */
  inRps: number
  /** Requests per second passed on downstream. */
  outRps: number
  /** Requests per second dropped here (overload, timeouts, node down). */
  errorRps: number
  /** 0..1, how busy the node is compared with its capacity. */
  util: number
  /** Demand divided by capacity, not capped: 3 means three times more work than it can do. */
  load: number
  /** Requests waiting in line. */
  backlog: number
  /** Average time, in ms, a request takes from this node until it is answered. */
  latencyMs: number
  /** 0..1 share of requests entering this node that end up succeeding. */
  okRatio: number
  /** Cache only: state of the hot key. */
  hotKey?: 'warm' | 'expired' | 'refilling'
  /** Client only: answers per second that succeeded in time. */
  okRps?: number
  /** Client only: how many of the requests sent per second were retries. */
  retryRps?: number
  /** Circuit breaker only. */
  breaker?: 'closed' | 'open' | 'half'
  /** Servers and replicated databases: how many copies are running. Functions: warm instances. */
  replicas?: number
  /** Functions only: share of requests this tick that waited for a cold start (0..1). */
  coldShare?: number
}

export interface ClientTotals {
  sentRps: number
  okRps: number
  errorRps: number
  latencyMs: number
}

export const DEFAULTS: Record<Kind, Params> = {
  // timeoutMs 0 = wait forever. retryBudget caps retries at 10% of new requests.
  client: { rps: 1000, burst: false, timeoutMs: 0, retries: 0, backoff: false, retryBudget: false },
  // hotShare > 0: routing is by key, and that share of traffic is one key that always lands on the first target.
  loadBalancer: { healthChecks: true, hotShare: 0, splitHotKey: false },
  // shedMs > 0: refuse work that would wait longer than this in line (load shedding).
  server: { capacity: 1000, latency: 10, down: false, shedMs: 0, autoscale: false, maxReplicas: 10 },
  cache: { hitRate: 0.95, hotShare: 0.6, ttl: 15, rebuildMs: 1000, coalescing: false, refreshAhead: false },
  database: { capacity: 500, latency: 20, down: false },
  queue: { maxSize: 20000 },
  worker: { capacity: 300, latency: 15, down: false },
  // rateLimit: requests per second let through; the rest are refused (429). 0 = no limit.
  apiGateway: { rateLimit: 0, latency: 3 },
  // opens when this share of calls fail, stays open resetS seconds, then lets a trickle through to test.
  circuitBreaker: { threshold: 0.5, resetS: 5, fallback: false },
  // somebody else's service: you cannot scale it, and a share of calls fail.
  external: { capacity: 400, latency: 80, failRate: 0, down: false },
  // skew: extra share of keys that land on the first shard (0 = even).
  shardRouter: { skew: 0 },
  // reads spread over the replicas, every write goes to the primary.
  replicaDb: { capacity: 500, latency: 20, replicas: 3, writeShare: 0.2, down: false },
  // Serverless function: each request runs for `latency` ms on one instance; at most `concurrency`
  // instances run at the same time (more is refused, "throttled"). New instances pay a cold start,
  // and instances idle for `idleS` seconds are switched off (scale to zero).
  function: { concurrency: 100, latency: 50, coldStartMs: 600, idleS: 20, down: false },
  // Content delivery network: copies near the user. A hit answers from the edge, a miss goes to the origin.
  cdn: { hitRate: 0.9, latency: 15 },
  // Object storage (files): huge capacity, a bit slow per request.
  objectStore: { capacity: 5500, latency: 40, down: false },
  // Key-value / document database. Provisioned = fixed capacity; on demand = grows with traffic, costs more per request.
  nosql: { capacity: 1000, latency: 6, onDemand: false, down: false },
}

/** Capacity an on-demand NoSQL table can reach (the simulator's stand-in for "practically unlimited"). */
export const ON_DEMAND_CAPACITY = 40000

/** Automatic scaling (servers only): checked on this period, scaling down waits a stabilisation window. */
export const SCALE_EVERY_S = 15
export const SCALE_DOWN_S = 60
export const SCALE_TARGET = 0.6
/** Requests per second a half-open breaker lets through to test the water. */
export const PROBE_RPS = 5

/** Seconds a request waits in a queue before the caller gives up. */
export const TIMEOUT_S = 2
export const DT = 0.1

interface NodeState {
  backlog: number
  hot: { warm: boolean; expiresAt: number; progress: number; sent: boolean }
  /** Client: amounts sent this tick, indexed by attempt number (0 = first try). */
  attempts: number[]
  /** Client: retries scheduled for a future tick, by attempt number. */
  pending: Map<number, number[]>
  /** Circuit breaker. */
  cb: { state: 'closed' | 'open' | 'half'; until: number; probed: boolean }
  /** Autoscaling: running copies, and when the last decision was made / a lower count was first suggested. */
  replicas: number
  lastCheck: number
  lowSince: number
}

/** Seconds before the first retry when backing off; it doubles on every attempt. */
const BACKOFF_S = 0.4
/** Share of new requests the retry budget allows as retries. */
const RETRY_BUDGET = 0.1

const num = (p: Params, k: string) => Number(p[k])
const bool = (p: Params, k: string) => Boolean(p[k])

export class Simulation {
  t = 0
  private nodes: SimNode[] = []
  private edges: SimEdge[] = []
  private state = new Map<string, NodeState>()
  private stats = new Map<string, NodeStats>()
  /** Requests per second on each edge, keyed `source->target`. */
  edgeRps = new Map<string, number>()
  /** Node ids that are part of a cycle; they are skipped. */
  cyclic = new Set<string>()
  private spikeUntil = -1
  private spikeFactor = 1

  /** Multiply every client's traffic for a while, like a push notification going out. */
  spike(seconds = 2, factor = 2.5) {
    this.spikeUntil = this.t + seconds
    this.spikeFactor = factor
  }

  get spiking() {
    return this.t < this.spikeUntil
  }

  constructor(nodes: SimNode[] = [], edges: SimEdge[] = []) {
    this.setGraph(nodes, edges)
  }

  /** Swap in a new diagram. State of nodes that still exist is kept. */
  setGraph(nodes: SimNode[], edges: SimEdge[]) {
    this.nodes = nodes
    this.edges = edges
    for (const id of [...this.state.keys()]) if (!nodes.some((n) => n.id === id)) this.state.delete(id)
    for (const n of nodes) if (!this.state.has(n.id)) this.state.set(n.id, this.freshState(n))
  }

  reset() {
    this.t = 0
    this.spikeUntil = -1
    this.stats.clear()
    this.edgeRps.clear()
    this.state = new Map(this.nodes.map((n) => [n.id, this.freshState(n)]))
  }

  private freshState(n: SimNode): NodeState {
    const ttl = n.kind === 'cache' ? num(n.params, 'ttl') : 0
    return {
      backlog: 0, hot: { warm: true, expiresAt: this.t + ttl, progress: 0, sent: false }, attempts: [], pending: new Map(),
      cb: { state: 'closed', until: 0, probed: false }, replicas: n.kind === 'replicaDb' ? num(n.params, 'replicas') : n.kind === 'function' ? 0 : 1, lastCheck: this.t, lowSince: -1,
    }
  }

  getStats(id: string) {
    return this.stats.get(id)
  }

  clientTotals(): ClientTotals {
    let sent = 0, ok = 0, err = 0, lat = 0
    for (const n of this.nodes) {
      if (n.kind !== 'client') continue
      const s = this.stats.get(n.id)
      if (!s) continue
      sent += s.outRps
      ok += s.okRps ?? 0
      err += s.errorRps
      lat += s.outRps * s.latencyMs
    }
    return { sentRps: sent, okRps: ok, errorRps: err, latencyMs: sent ? lat / sent : 0 }
  }

  private children(id: string) {
    return this.edges.filter((e) => e.source === id).map((e) => this.nodes.find((n) => n.id === e.target)!).filter(Boolean)
  }

  /** Kahn's algorithm; nodes left over sit on a cycle. */
  private order(): SimNode[] {
    const indeg = new Map(this.nodes.map((n) => [n.id, 0]))
    for (const e of this.edges) if (indeg.has(e.target) && indeg.has(e.source)) indeg.set(e.target, indeg.get(e.target)! + 1)
    const queue = this.nodes.filter((n) => indeg.get(n.id) === 0)
    const out: SimNode[] = []
    while (queue.length) {
      const n = queue.shift()!
      out.push(n)
      for (const c of this.children(n.id)) {
        indeg.set(c.id, indeg.get(c.id)! - 1)
        if (indeg.get(c.id) === 0) queue.push(c)
      }
    }
    this.cyclic = new Set(this.nodes.filter((n) => !out.includes(n)).map((n) => n.id))
    return out
  }

  /**
   * Work out what the users saw this tick, and schedule retries for the requests that failed.
   * A request "fails" if it errored, or if the answer came slower than the client's timeout:
   * the client gives up, but the servers still did the work. That wasted work is what lets a
   * short outage turn into a retry storm that does not stop on its own.
   */
  private settleClient(n: SimNode, s: NodeStats) {
    const p = n.params
    const st = this.state.get(n.id)!
    const timeout = num(p, 'timeoutMs')
    const ok = timeout > 0 && s.latencyMs > timeout ? 0 : s.okRatio
    const retries = num(p, 'retries')
    const fresh = st.attempts[0] ?? 0
    let budget = bool(p, 'retryBudget') ? fresh * RETRY_BUDGET : Infinity
    let givenUp = 0
    const tick = Math.round(this.t / DT)
    st.attempts.forEach((amount, k) => {
      const failed = amount * (1 - ok)
      if (k >= retries) return void (givenUp += failed)
      const retry = Math.min(failed, budget)
      budget -= retry
      givenUp += failed - retry
      if (retry <= 0) return
      // Without backoff, retry right away. With it, wait longer each time, spread out with jitter.
      const delay = bool(p, 'backoff') ? Math.round((BACKOFF_S * 2 ** k) / DT) : 1
      const from = bool(p, 'backoff') ? Math.max(1, Math.round(delay / 2)) : 1
      const to = bool(p, 'backoff') ? Math.round(delay * 1.5) : 1
      for (let d = from; d <= to; d++) {
        const slot = st.pending.get(tick + d) ?? []
        slot[k + 1] = (slot[k + 1] ?? 0) + retry / (to - from + 1)
        st.pending.set(tick + d, slot)
      }
    })
    const sent = st.attempts.reduce((a, b) => a + b, 0)
    s.okRps = (sent * ok) / DT
    s.errorRps = givenUp / DT
    s.retryRps = (sent - fresh) / DT
  }

  /** Capacity per second a node can take in, used by queues to know how much to hand out. */
  private capacityOf(n: SimNode) {
    if (!['worker', 'server', 'database', 'external', 'replicaDb', 'function', 'objectStore', 'nosql'].includes(n.kind) || bool(n.params, 'down')) return 0
    return this.capacityNow(n, this.state.get(n.id)!)
  }

  /** Requests per second the node can serve right now. */
  private capacityNow(n: SimNode, st: NodeState) {
    const base = num(n.params, 'capacity')
    if (n.kind === 'server') return base * st.replicas
    if (n.kind === 'function') return (num(n.params, 'concurrency') * 1000) / Math.max(1, num(n.params, 'latency'))
    if (n.kind === 'nosql' && bool(n.params, 'onDemand')) return ON_DEMAND_CAPACITY
    if (n.kind === 'replicaDb') {
      // Amdahl: writes cannot be spread, reads can.
      const w = num(n.params, 'writeShare')
      return base / (w + (1 - w) / Math.max(1, num(n.params, 'replicas')))
    }
    return base
  }

  /** Autoscaler: aim for SCALE_TARGET utilisation, add copies at once, remove them only after a calm window. */
  private autoscale(n: SimNode, st: NodeState, load: number) {
    if (n.kind !== 'server' || !bool(n.params, 'autoscale')) { st.replicas = 1; return }
    const max = Math.max(1, num(n.params, 'maxReplicas'))
    if (this.t - st.lastCheck < SCALE_EVERY_S) return
    st.lastCheck = this.t
    const desired = Math.min(max, Math.max(1, Math.ceil((st.replicas * load) / SCALE_TARGET)))
    if (Math.abs(desired / st.replicas - 1) <= 0.1) { st.lowSince = -1; return }
    if (desired > st.replicas) { st.replicas = desired; st.lowSince = -1; return }
    if (st.lowSince < 0) st.lowSince = this.t
    else if (this.t - st.lowSince >= SCALE_DOWN_S) { st.replicas = desired; st.lowSince = -1 }
  }

  step(): void {
    const order = this.order()
    const prev = this.stats
    const inflow = new Map<string, number>()
    const sentTo = new Map<string, Map<string, number>>() // per tick amounts
    const next = new Map<string, NodeStats & { _in: number; _err: number; _out: number; _waitMs: number; _ownMs: number }>()
    const add = (id: string, v: number) => inflow.set(id, (inflow.get(id) ?? 0) + v)

    const send = (from: SimNode, amount: number, targets: SimNode[]) => {
      const m = new Map<string, number>()
      if (targets.length && amount > 0) for (const c of targets) { m.set(c.id, amount / targets.length); add(c.id, amount / targets.length) }
      sentTo.set(from.id, m)
    }

    for (const n of order) {
      const p = n.params
      const st = this.state.get(n.id)!
      const inc = inflow.get(n.id) ?? 0
      const kids = this.children(n.id)
      let out = 0, err = 0, util = 0, load = 0, ownMs = 0, waitMs = 0
      let hotKey: NodeStats['hotKey']
      let breaker: NodeStats['breaker']
      let replicasNow: number | undefined
      let coldShare: number | undefined

      switch (n.kind) {
        case 'client': {
          const burst = (bool(p, 'burst') ? (this.t % 10 < 2 ? 4 : 0.5) : 1) * (this.spiking ? this.spikeFactor : 1)
          const tick = Math.round(this.t / DT)
          const attempts = [...(st.pending.get(tick) ?? [])]
          st.pending.delete(tick)
          attempts[0] = (attempts[0] ?? 0) + num(p, 'rps') * burst * DT
          st.attempts = Array.from(attempts, (a) => a ?? 0)
          out = st.attempts.reduce((a, b) => a + b, 0)
          send(n, out, kids)
          break
        }
        case 'loadBalancer': {
          const targets = bool(p, 'healthChecks') ? kids.filter((k) => !bool(k.params, 'down')) : kids
          if (!targets.length) err = inc
          else out = inc
          const hot = num(p, 'hotShare') > 0 && !bool(p, 'splitHotKey') ? out * num(p, 'hotShare') : 0
          send(n, out - hot, targets)
          if (hot > 0 && targets.length) {
            // Every request for the hot key hashes to the same place.
            const first = targets[0].id
            const m = sentTo.get(n.id)!
            m.set(first, (m.get(first) ?? 0) + hot)
            add(first, hot)
          }
          ownMs = 0.5
          break
        }
        case 'apiGateway': {
          const limit = num(p, 'rateLimit')
          const served = limit > 0 ? Math.min(inc, limit * DT) : inc
          err = inc - served
          out = served
          ownMs = num(p, 'latency')
          send(n, out, kids)
          break
        }
        case 'shardRouter': {
          const skew = num(p, 'skew')
          out = inc
          const m = new Map<string, number>()
          kids.forEach((c, i) => {
            const share = (1 - skew) / kids.length + (i === 0 ? skew : 0)
            m.set(c.id, inc * share)
            add(c.id, inc * share)
          })
          sentTo.set(n.id, m)
          ownMs = 0.5
          break
        }
        case 'circuitBreaker': {
          const cb = st.cb
          const threshold = num(p, 'threshold')
          const seen = kids.map((k) => prev.get(k.id))
          const kidsIn = seen.reduce((a, x) => a + (x?.inRps ?? 0), 0)
          const kidsOk = seen.length ? Math.min(...seen.map((x) => x?.okRatio ?? 1)) : 1
          if (cb.state === 'closed' && kidsIn > 0 && 1 - kidsOk >= threshold) {
            cb.state = 'open'
            cb.until = this.t + num(p, 'resetS')
          } else if (cb.state === 'open' && this.t >= cb.until) {
            cb.state = 'half'
            cb.probed = false
          } else if (cb.state === 'half' && cb.probed) {
            // One look at how the probe went decides: healthy again, or back to waiting.
            if (kidsOk >= 1 - threshold) cb.state = 'closed'
            else { cb.state = 'open'; cb.until = this.t + num(p, 'resetS') }
            cb.probed = false
          }
          const pass = cb.state === 'closed' ? inc : cb.state === 'half' ? Math.min(inc, PROBE_RPS * DT) : 0
          if (cb.state === 'half' && pass > 0) cb.probed = true
          out = pass
          if (!bool(p, 'fallback')) err = inc - pass
          breaker = cb.state
          ownMs = 1
          send(n, out, kids)
          break
        }
        case 'function': {
          if (bool(p, 'down')) { err = inc; send(n, 0, kids); break }
          const lat = Math.max(1, num(p, 'latency'))
          const limit = Math.max(0, num(p, 'concurrency'))
          // Little's law: requests per second x seconds each = instances busy at once.
          const needed = Math.max(0, Math.ceil(((inc / DT) * lat) / 1000 - 1e-9))
          const running = Math.min(needed, limit)
          const served = needed > 0 ? inc * (running / needed) : 0
          err = inc - served // throttled: over the concurrency limit
          const fresh = Math.max(0, running - st.replicas)
          if (inc > 0) st.lowSince = this.t
          if (fresh > 0) st.replicas = running
          else if (this.t - st.lowSince >= num(p, 'idleS')) st.replicas = running // idle long enough: switch spare instances off
          const cold = running > 0 ? fresh / running : 0
          coldShare = cold
          replicasNow = st.replicas
          load = limit > 0 ? needed / limit : needed > 0 ? Infinity : 0
          util = Math.min(load, 1)
          ownMs = lat + cold * num(p, 'coldStartMs')
          out = served
          send(n, out, kids)
          break
        }
        case 'cdn': {
          const miss = inc * (1 - num(p, 'hitRate'))
          out = kids.length ? miss : 0
          if (!kids.length) err = miss
          ownMs = num(p, 'latency')
          util = inc > 0 ? miss / inc : 0
          send(n, out, kids)
          break
        }
        case 'server':
        case 'worker':
        case 'database':
        case 'external':
        case 'objectStore':
        case 'nosql':
        case 'replicaDb': {
          if (bool(p, 'down')) {
            err = inc + st.backlog
            st.backlog = 0
            send(n, 0, kids)
            break
          }
          const capS = this.capacityNow(n, st)
          const cap = capS * DT
          const demand = st.backlog + inc
          const served = Math.min(demand, cap)
          st.backlog = demand - served
          const shed = n.kind === 'server' ? num(p, 'shedMs') : 0
          const maxBacklog = capS * (shed > 0 ? shed / 1000 : TIMEOUT_S)
          if (st.backlog > maxBacklog) {
            err += st.backlog - maxBacklog
            st.backlog = maxBacklog
          }
          const failed = n.kind === 'external' ? served * num(p, 'failRate') : 0
          err += failed
          load = cap > 0 ? demand / cap : 1
          this.autoscale(n, st, load)
          if (n.kind === 'server' || n.kind === 'replicaDb') replicasNow = st.replicas
          util = Math.min(load, 1)
          const rho = Math.min(inc / cap, 0.9)
          ownMs = num(p, 'latency') / (1 - rho)
          waitMs = capS > 0 ? (st.backlog / capS) * 1000 : 0
          out = served - failed
          send(n, out, kids)
          break
        }
        case 'queue': {
          st.backlog += inc
          const pull = Math.min(st.backlog, kids.reduce((s, k) => s + this.capacityOf(k), 0) * DT)
          st.backlog -= pull
          const max = num(p, 'maxSize')
          if (st.backlog > max) {
            err = st.backlog - max
            st.backlog = max
          }
          util = Math.min(st.backlog / max, 1)
          out = pull
          ownMs = 1
          send(n, out, kids)
          break
        }
        case 'cache': {
          const h = st.hot
          const hotIn = inc * num(p, 'hotShare')
          const coldMiss = (inc - hotIn) * (1 - num(p, 'hitRate'))
          let hotMiss = 0
          if (h.warm && this.t >= h.expiresAt) {
            if (bool(p, 'refreshAhead')) {
              // Refreshed in the background just before it expires: one request, no gap.
              h.expiresAt = this.t + num(p, 'ttl')
              hotMiss += 1
            } else {
              h.warm = false
              h.progress = 0
              h.sent = false
            }
          }
          if (!h.warm) {
            if (bool(p, 'coalescing')) {
              // Single flight: one request goes to fetch the value, the rest wait for it.
              if (!h.sent) { hotMiss += 1; h.sent = true }
            } else {
              hotMiss += hotIn
            }
            // Rebuilding the hot value is a heavy query. It runs slower the more overloaded the
            // database is, and has to start over when it fails, which is what makes a herd last.
            const down = kids.map((k) => prev.get(k.id))
            const slowdown = Math.max(1, ...down.map((s) => s?.load ?? 1))
            const downMs = num(p, 'rebuildMs') * slowdown
            const downOk = down.length ? Math.min(...down.map((s) => s?.okRatio ?? 1)) : 0
            h.progress += ((DT * 1000) / downMs) * Math.max(downOk, 0.05)
            if (h.progress >= 1 && kids.length) {
              h.warm = true
              h.expiresAt = this.t + num(p, 'ttl')
            }
            hotKey = h.warm ? 'warm' : h.progress > 0 ? 'refilling' : 'expired'
            if (!h.warm && bool(p, 'coalescing')) waitMs = (1 - Math.min(h.progress, 1)) * downMs * (hotIn / Math.max(inc, 1e-9))
          } else hotKey = 'warm'
          out = coldMiss + hotMiss
          if (!kids.length) err = out // nowhere to fetch misses from
          ownMs = 1
          util = inc > 0 ? out / inc : 0
          send(n, kids.length ? out : 0, kids)
          break
        }
      }

      next.set(n.id, {
        inRps: inc / DT, outRps: out / DT, errorRps: err / DT, util, load, backlog: st.backlog, latencyMs: 0, okRatio: 1, hotKey, breaker, replicas: replicasNow, coldShare,
        _in: inc, _err: err, _out: out, _ownMs: ownMs, _waitMs: waitMs,
      })
    }

    // Latency and success, from the leaves back up.
    for (const n of [...order].reverse()) {
      const s = next.get(n.id)!
      const m = sentTo.get(n.id) ?? new Map()
      let childMs = 0, childOk = 1
      if (s._out > 0 && m.size) {
        childMs = 0
        childOk = 0
        for (const [cid, amt] of m) {
          const c = next.get(cid)!
          childMs += (amt / s._out) * c.latencyMs
          childOk += (amt / s._out) * c.okRatio
        }
      }
      const arrivals = n.kind === 'client' ? s._out : s._in
      const errFrac = arrivals > 0 ? Math.min(s._err / arrivals, 1) : 0
      switch (n.kind) {
        case 'cdn':
        case 'cache': {
          const missFrac = s._in > 0 ? Math.min(s._out / s._in, 1) : 0
          s.latencyMs = s._ownMs + missFrac * childMs + s._waitMs
          s.okRatio = m.size ? 1 - missFrac + missFrac * childOk : 1 - errFrac
          break
        }
        case 'circuitBreaker': {
          const pass = s._in > 0 ? Math.min(s._out / s._in, 1) : 1
          s.latencyMs = s._ownMs + pass * childMs
          s.okRatio = pass * childOk + (1 - pass) * (bool(n.params, 'fallback') ? 1 : 0)
          break
        }
        case 'queue':
          // Asynchronous: the producer is answered as soon as the message is stored.
          s.latencyMs = s._ownMs
          s.okRatio = 1 - errFrac
          break
        case 'client':
          s.latencyMs = childMs
          s.okRatio = m.size ? childOk : 0
          this.settleClient(n, s)
          break
        default:
          s.latencyMs = s._ownMs + s._waitMs + childMs
          // A crashed node answers nobody, even when nothing happens to be sent to it right now.
          s.okRatio = bool(n.params, 'down') ? 0 : (1 - errFrac) * childOk
      }
    }

    this.edgeRps.clear()
    for (const [src, m] of sentTo) for (const [dst, amt] of m) this.edgeRps.set(`${src}->${dst}`, amt / DT)
    this.stats = new Map([...next].map(([id, s]) => {
      const { _in, _err, _out, _ownMs, _waitMs, ...pub } = s
      void _in; void _err; void _out; void _ownMs; void _waitMs
      return [id, pub]
    }))
    this.t = Math.round((this.t + DT) * 1000) / 1000
  }
}
