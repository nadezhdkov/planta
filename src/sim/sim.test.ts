import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { Simulation, DEFAULTS, type SimNode, type Kind, type Params } from './sim'

const DIR = join(__dirname, '../../content/cenarios')

function load(id: string, tweak: Record<string, Params> = {}) {
  const raw = parse(readFileSync(join(DIR, id, 'scenario.yaml'), 'utf8'))
  const nodes: SimNode[] = raw.nodes.map((n: { id: string; kind: Kind; params?: Params }) => ({
    id: n.id, kind: n.kind, params: { ...DEFAULTS[n.kind], ...n.params, ...tweak[n.id] },
  }))
  const edges = raw.edges.map(([source, target]: [string, string]) => ({ source, target }))
  return new Simulation(nodes, edges)
}

/** Run for `seconds` and return the worst error rate and DB load seen in that window. */
function run(sim: Simulation, seconds: number, from = 0) {
  let worstErr = 0, peakDb = 0, okSum = 0, ticks = 0
  while (sim.t < seconds) {
    sim.step()
    if (sim.t < from) continue
    const tot = sim.clientTotals()
    worstErr = Math.max(worstErr, tot.errorRps / tot.sentRps)
    peakDb = Math.max(peakDb, sim.getStats('db')?.inRps ?? 0)
    okSum += tot.okRps / tot.sentRps
    ticks++
  }
  return { worstErr, peakDb, avgOk: okSum / ticks }
}

describe('thundering herd', () => {
  it('is calm while the hot key is cached', () => {
    const r = run(load('thundering-herd'), 14)
    expect(r.worstErr).toBe(0)
    expect(r.peakDb).toBeLessThan(100)
  })

  it('floods the database when the hot key expires', () => {
    const r = run(load('thundering-herd'), 25, 14)
    expect(r.peakDb).toBeGreaterThan(1000)
    expect(r.worstErr).toBeGreaterThan(0.3)
  })

  it('is fixed by request coalescing', () => {
    const r = run(load('thundering-herd', { cache: { coalescing: true } }), 40)
    expect(r.worstErr).toBe(0)
    expect(r.peakDb).toBeLessThan(100)
  })

  it('is fixed by refresh ahead', () => {
    const r = run(load('thundering-herd', { cache: { refreshAhead: true } }), 40)
    expect(r.worstErr).toBe(0)
  })
})

describe('load balancing', () => {
  it('handles the load with two servers', () => {
    expect(run(load('load-balancing'), 10).worstErr).toBe(0)
  })
  it('loses about a third of requests when one server is down', () => {
    const r = run(load('load-balancing', { api1: { down: true } }), 10, 5)
    expect(r.avgOk).toBeGreaterThan(0.6)
    expect(r.avgOk).toBeLessThan(0.72)
  })
  it('loses more when health checks are off', () => {
    const r = run(load('load-balancing', { api1: { down: true }, lb: { healthChecks: false } }), 10, 5)
    expect(r.avgOk).toBeLessThan(0.55)
  })
})

describe('queue smoothing', () => {
  it('keeps the database under its limit during bursts', () => {
    const r = run(load('queue-smoothing'), 40)
    expect(r.worstErr).toBe(0)
    expect(r.peakDb).toBeLessThanOrEqual(500)
  })
})

describe('retry storm', () => {
  /** Run 40 s with a 2 s traffic spike at 5 s; return the error rate over the last 10 s. */
  function blip(tweak: Record<string, Params> = {}) {
    const sim = load('retry-storm', tweak)
    let err = 0, fresh = 0
    while (sim.t < 40) {
      if (Math.abs(sim.t - 5) < 1e-9) sim.spike(2)
      sim.step()
      if (sim.t >= 30) {
        const tot = sim.clientTotals()
        err += tot.errorRps
        fresh += tot.sentRps - (sim.getStats('users')?.retryRps ?? 0)
      }
    }
    return err / fresh
  }

  it('runs clean without the spike', () => {
    expect(run(load('retry-storm'), 20).worstErr).toBe(0)
  })
  it('never recovers from a 2 s spike when clients retry', () => {
    expect(blip()).toBeGreaterThan(0.5)
  })
  it('still fails with backoff alone: it spreads retries but does not limit them', () => {
    expect(blip({ users: { backoff: true } })).toBeGreaterThan(0.5)
  })
  it('recovers with a retry budget', () => {
    expect(blip({ users: { retryBudget: true } })).toBeLessThan(0.01)
  })
  it('recovers with load shedding on the server', () => {
    expect(blip({ api: { shedMs: 500 } })).toBeLessThan(0.01)
  })
})

describe('hot partition', () => {
  const shardErrors = (sim: Simulation) => {
    for (let i = 0; i < 100; i++) sim.step()
    return ['shard1', 'shard2', 'shard3', 'shard4', 'shard5'].map((id) => sim.getStats(id)?.errorRps ?? 0)
  }
  it('overloads the shard that owns the hot key and leaves the rest idle', () => {
    const sim = load('hot-partition')
    const errs = shardErrors(sim)
    expect(errs[0]).toBeGreaterThan(100)
    expect(errs.slice(1, 4).every((e) => e === 0)).toBe(true)
    expect(sim.getStats('shard2')!.util).toBeLessThan(0.6)
  })
  it('is not fixed by adding a shard', () => {
    const sim = load('hot-partition')
    const s = sim as unknown as { nodes: SimNode[]; edges: { source: string; target: string }[] }
    sim.setGraph([...s.nodes, { id: 'shard5', kind: 'database', params: { ...DEFAULTS.database, capacity: 500 } }], [...s.edges, { source: 'router', target: 'shard5' }])
    expect(shardErrors(sim)[0]).toBeGreaterThan(100)
  })
  it('is fixed by splitting the hot key', () => {
    expect(shardErrors(load('hot-partition', { router: { splitHotKey: true } })).every((e) => e === 0)).toBe(true)
  })
})

describe('graph handling', () => {
  it('skips nodes on a cycle instead of looping forever', () => {
    const sim = new Simulation(
      [{ id: 'a', kind: 'server', params: DEFAULTS.server }, { id: 'b', kind: 'server', params: DEFAULTS.server }],
      [{ source: 'a', target: 'b' }, { source: 'b', target: 'a' }],
    )
    sim.step()
    expect([...sim.cyclic].sort()).toEqual(['a', 'b'])
  })
})

describe('content/cenarios', () => {
  for (const id of readdirSync(DIR).filter((d) => existsSync(join(DIR, d, 'scenario.yaml')))) {
    it(`${id} has its text and runs`, () => {
      expect(existsSync(join(DIR, id, 'texto.md'))).toBe(true)
      const sim = load(id)
      for (let i = 0; i < 50; i++) sim.step()
      expect(sim.cyclic.size).toBe(0)
      expect(Number.isFinite(sim.clientTotals().latencyMs)).toBe(true)
    })
  }
})

// ---- the newer building blocks, built by hand so each test shows one idea ----
const mk = (id: string, kind: Kind, params: Params = {}): SimNode => ({ id, kind, params: { ...DEFAULTS[kind], ...params } })
const chain = (...ids: string[]) => ids.slice(1).map((t, i) => ({ source: ids[i], target: t }))
const runFor = (sim: Simulation, seconds: number) => { while (sim.t < seconds) sim.step() }

describe('circuit breaker', () => {
  const build = (fallback = false) => {
    const nodes = [mk('c', 'client', { rps: 200 }), mk('cb', 'circuitBreaker', { fallback, resetS: 5 }), mk('ext', 'external', { capacity: 1000, latency: 50 })]
    return new Simulation(nodes, chain('c', 'cb', 'ext'))
  }

  it('stays closed while the dependency is healthy', () => {
    const sim = build()
    runFor(sim, 10)
    expect(sim.getStats('cb')?.breaker).toBe('closed')
    expect(sim.clientTotals().errorRps).toBe(0)
  })

  it('opens when the dependency is down, and then answers at once instead of waiting', () => {
    const nodes = [mk('c', 'client', { rps: 200 }), mk('cb', 'circuitBreaker'), mk('ext', 'external', { down: true })]
    const sim = new Simulation(nodes, chain('c', 'cb', 'ext'))
    runFor(sim, 3)
    expect(sim.getStats('cb')?.breaker).toBe('open')
    expect(sim.getStats('ext')?.inRps).toBeLessThan(10) // only the odd probe reaches it
    expect(sim.clientTotals().latencyMs).toBeLessThan(5)
  })

  it('closes again after the dependency recovers', () => {
    const nodes = [mk('c', 'client', { rps: 200 }), mk('cb', 'circuitBreaker', { resetS: 3 }), mk('ext', 'external', { down: true })]
    const sim = new Simulation(nodes, chain('c', 'cb', 'ext'))
    runFor(sim, 4)
    expect(sim.getStats('cb')?.breaker).not.toBe('closed')
    nodes[2].params.down = false
    runFor(sim, 12)
    expect(sim.getStats('cb')?.breaker).toBe('closed')
    expect(sim.clientTotals().errorRps).toBe(0)
  })

  it('with a fallback, users still get an answer while it is open', () => {
    const nodes = [mk('c', 'client', { rps: 200 }), mk('cb', 'circuitBreaker', { fallback: true }), mk('ext', 'external', { down: true })]
    const sim = new Simulation(nodes, chain('c', 'cb', 'ext'))
    runFor(sim, 12)
    const tot = sim.clientTotals()
    expect(tot.okRps / tot.sentRps).toBeGreaterThan(0.95)
  })
})

describe('api gateway', () => {
  it('refuses what is above its rate limit and protects the servers behind it', () => {
    const nodes = [mk('c', 'client', { rps: 2000 }), mk('gw', 'apiGateway', { rateLimit: 500 }), mk('s', 'server', { capacity: 600 })]
    const sim = new Simulation(nodes, chain('c', 'gw', 's'))
    runFor(sim, 6)
    expect(sim.getStats('s')?.inRps).toBeCloseTo(500, 0)
    expect(sim.getStats('gw')?.errorRps).toBeCloseTo(1500, 0)
    expect(sim.clientTotals().okRps).toBeCloseTo(500, 0)
  })
})

describe('auto-scaling', () => {
  const build = (autoscale: boolean) =>
    new Simulation([mk('c', 'client', { rps: 1000 }), mk('s', 'server', { capacity: 200, autoscale, maxReplicas: 10 })], chain('c', 's'))

  it('adds copies when the server is overloaded and the errors stop', () => {
    const fixed = build(false), scaled = build(true)
    runFor(fixed, 90)
    runFor(scaled, 90)
    expect(scaled.getStats('s')?.replicas).toBeGreaterThan(4)
    expect(scaled.clientTotals().errorRps).toBeLessThan(fixed.clientTotals().errorRps)
    expect(scaled.clientTotals().errorRps).toBe(0)
  })

  it('does not exceed the maximum number of copies', () => {
    const sim = new Simulation([mk('c', 'client', { rps: 100000 }), mk('s', 'server', { capacity: 100, autoscale: true, maxReplicas: 3 })], chain('c', 's'))
    runFor(sim, 120)
    expect(sim.getStats('s')?.replicas).toBe(3)
  })

  it('waits before scaling down again', () => {
    const nodes = [mk('c', 'client', { rps: 1000 }), mk('s', 'server', { capacity: 200, autoscale: true, maxReplicas: 10 })]
    const sim = new Simulation(nodes, chain('c', 's'))
    runFor(sim, 60)
    const peak = sim.getStats('s')!.replicas!
    nodes[0].params.rps = 10
    runFor(sim, 90) // 30 s after the drop: still inside the 60 s stabilisation window
    expect(sim.getStats('s')?.replicas).toBe(peak)
    runFor(sim, 200)
    expect(sim.getStats('s')!.replicas!).toBeLessThan(peak)
  })
})

describe('replicated database', () => {
  const capacityWith = (replicas: number, writeShare: number) => {
    const sim = new Simulation([mk('c', 'client', { rps: 100000 }), mk('db', 'replicaDb', { capacity: 100, replicas, writeShare })], chain('c', 'db'))
    runFor(sim, 5)
    return sim.getStats('db')!.outRps
  }

  it('serves more reads with more replicas', () => {
    expect(capacityWith(4, 0)).toBeGreaterThan(capacityWith(1, 0) * 3.5)
  })

  it('gains much less when most of the traffic is writes, which all go to the primary', () => {
    expect(capacityWith(4, 0.9)).toBeLessThan(capacityWith(1, 0.9) * 1.4)
  })
})

describe('shard router', () => {
  it('splits evenly without skew, and overloads the first shard with it', () => {
    const build = (skew: number) =>
      new Simulation([mk('c', 'client', { rps: 900 }), mk('r', 'shardRouter', { skew }), mk('a', 'database', { capacity: 400 }), mk('b', 'database', { capacity: 400 }), mk('d', 'database', { capacity: 400 })],
        [{ source: 'c', target: 'r' }, { source: 'r', target: 'a' }, { source: 'r', target: 'b' }, { source: 'r', target: 'd' }])
    const even = build(0), skewed = build(0.5)
    runFor(even, 5)
    runFor(skewed, 5)
    expect(even.getStats('a')?.inRps).toBeCloseTo(300, 0)
    expect(skewed.getStats('a')?.inRps).toBeGreaterThan(550)
    expect(even.clientTotals().errorRps).toBe(0)
    expect(skewed.clientTotals().errorRps).toBeGreaterThan(0)
  })
})

describe('whole-simulation properties', () => {
  const fullGraph = () => {
    const nodes = [mk('c', 'client', { rps: 800, burst: true, retries: 2, backoff: true }), mk('gw', 'apiGateway', { rateLimit: 1500 }), mk('lb', 'loadBalancer'),
      mk('s1', 'server'), mk('s2', 'server', { autoscale: true }), mk('cb', 'circuitBreaker'), mk('ca', 'cache'), mk('db', 'replicaDb')]
    const edges = [...chain('c', 'gw', 'lb'), { source: 'lb', target: 's1' }, { source: 'lb', target: 's2' }, { source: 's1', target: 'cb' }, { source: 's2', target: 'cb' }, ...chain('cb', 'ca', 'db')]
    return [nodes, edges] as const
  }

  it('is deterministic: the same diagram gives the same numbers every time', () => {
    const snap = () => {
      const sim = new Simulation(...fullGraph())
      runFor(sim, 40)
      return JSON.stringify([sim.clientTotals(), ['gw', 'lb', 's1', 's2', 'cb', 'ca', 'db'].map((id) => sim.getStats(id))])
    }
    expect(snap()).toBe(snap())
  })

  it('never produces negative or non-finite numbers', () => {
    const sim = new Simulation(...fullGraph())
    for (let i = 0; i < 600; i++) {
      sim.step()
      for (const id of ['c', 'gw', 'lb', 's1', 's2', 'cb', 'ca', 'db']) {
        const s = sim.getStats(id)!
        for (const [k, v] of Object.entries(s)) if (typeof v === 'number') { expect(Number.isFinite(v), `${id}.${k}`).toBe(true); expect(v, `${id}.${k}`).toBeGreaterThanOrEqual(0) }
        expect(s.okRatio).toBeLessThanOrEqual(1 + 1e-9)
      }
    }
  })

  it('accounts for every request in steady state: answered ok plus failed equals sent', () => {
    const sim = new Simulation([mk('c', 'client', { rps: 700 }), mk('s', 'server', { capacity: 500 })], chain('c', 's'))
    runFor(sim, 20)
    const t = sim.clientTotals()
    expect(t.okRps + t.errorRps).toBeCloseTo(t.sentRps, 0)
  })

  it('skips diagrams with a loop instead of hanging', () => {
    const sim = new Simulation([mk('a', 'server'), mk('b', 'server')], [{ source: 'a', target: 'b' }, { source: 'b', target: 'a' }])
    expect(() => runFor(sim, 2)).not.toThrow()
    expect(sim.cyclic.size).toBe(2)
  })
})

describe('the shipped scenarios behave as their text says', () => {
  it('circuit breaker: opens on an outage, then recovers by itself', () => {
    const sim = load('circuit-breaker')
    runFor(sim, 8)
    expect(sim.getStats('breaker')?.breaker).toBe('closed')
    const pay = (sim as unknown as { nodes: SimNode[] }).nodes.find((n) => n.id === 'pay')!
    pay.params.down = true
    runFor(sim, 16)
    expect(sim.getStats('breaker')?.breaker).not.toBe('closed')
    pay.params.down = false
    runFor(sim, 40)
    expect(sim.getStats('breaker')?.breaker).toBe('closed')
  })

  it('autoscaling: bursts cause errors with one copy and fewer with auto-scale on', () => {
    const errors = (tweak: Params) => {
      const sim = load('autoscaling', { api: tweak })
      let sum = 0
      while (sim.t < 120) { sim.step(); if (sim.t > 60) sum += sim.clientTotals().errorRps }
      return sum
    }
    expect(errors({})).toBeGreaterThan(0)
    expect(errors({ autoscale: true })).toBeLessThan(errors({}))
  })

  it('shard skew: even split is fine, skew overloads shard 1', () => {
    const even = load('shard-skew'); runFor(even, 6)
    const skew = load('shard-skew', { router: { skew: 0.5 } }); runFor(skew, 6)
    expect(even.clientTotals().errorRps).toBe(0)
    expect(skew.getStats('s1')?.errorRps).toBeGreaterThan(0)
    expect(skew.getStats('s2')?.util).toBeLessThan(0.7)
  })
})

describe('serverless function', () => {
  it('needs rps x seconds instances and refuses what goes over the limit', () => {
    const sim = new Simulation([mk('u', 'client', { rps: 1000 }), mk('f', 'function', { concurrency: 30, latency: 50 })], chain('u', 'f'))
    runFor(sim, 3)
    // 1000/s x 0.05 s = 50 instances needed, 30 allowed: 40% refused.
    const s = sim.getStats('f')!
    expect(s.replicas).toBe(30)
    expect(s.errorRps / s.inRps).toBeCloseTo(0.4, 2)
  })

  it('pays a cold start when new instances start, not once warm', () => {
    const sim = new Simulation([mk('u', 'client', { rps: 400 }), mk('f', 'function', { latency: 50, coldStartMs: 1000 })], chain('u', 'f'))
    sim.step()
    expect(sim.getStats('f')!.coldShare).toBe(1)
    expect(sim.getStats('f')!.latencyMs).toBeGreaterThan(1000)
    runFor(sim, 2)
    expect(sim.getStats('f')!.coldShare).toBe(0)
    expect(sim.getStats('f')!.latencyMs).toBe(50)
  })

  it('scales to zero after being idle', () => {
    const fn = mk('f', 'function', { idleS: 5 })
    const user = mk('u', 'client', { rps: 200 })
    const sim = new Simulation([user, fn], chain('u', 'f'))
    runFor(sim, 2)
    expect(sim.getStats('f')!.replicas).toBeGreaterThan(0)
    user.params.rps = 0
    runFor(sim, 4)
    expect(sim.getStats('f')!.replicas).toBeGreaterThan(0)
    runFor(sim, 9)
    expect(sim.getStats('f')!.replicas).toBe(0)
  })

  it('a queue in front of a function hands out work at the function speed', () => {
    const sim = new Simulation(
      [mk('u', 'client', { rps: 2000 }), mk('q', 'queue'), mk('f', 'function', { concurrency: 10, latency: 10 })],
      chain('u', 'q', 'f'),
    )
    runFor(sim, 3)
    expect(sim.getStats('f')!.errorRps).toBe(0)
    expect(sim.getStats('f')!.outRps).toBeCloseTo(1000, 0)
    expect(sim.getStats('q')!.backlog).toBeGreaterThan(1000)
  })
})

describe('cdn and object storage', () => {
  it('only misses reach the origin, and hits are fast', () => {
    const sim = new Simulation(
      [mk('u', 'client', { rps: 3000 }), mk('c', 'cdn', { hitRate: 0.9, latency: 15 }), mk('b', 'objectStore', { capacity: 2000, latency: 60 })],
      chain('u', 'c', 'b'),
    )
    runFor(sim, 3)
    expect(sim.getStats('b')!.inRps).toBeCloseTo(300, 0)
    expect(sim.clientTotals().latencyMs).toBeLessThan(30)
    expect(sim.clientTotals().errorRps).toBe(0)
  })

  it('a cdn with nothing behind it fails its misses', () => {
    const sim = new Simulation([mk('u', 'client', { rps: 1000 }), mk('c', 'cdn', { hitRate: 0.5 })], chain('u', 'c'))
    runFor(sim, 1)
    expect(sim.getStats('c')!.errorRps).toBeCloseTo(500, 0)
  })
})

describe('nosql', () => {
  it('provisioned capacity throttles, on demand does not', () => {
    const at = (onDemand: boolean) => {
      const sim = new Simulation([mk('u', 'client', { rps: 5000 }), mk('t', 'nosql', { capacity: 1000, onDemand })], chain('u', 't'))
      runFor(sim, 5)
      return sim.getStats('t')!.errorRps
    }
    expect(at(false)).toBeGreaterThan(3000)
    expect(at(true)).toBe(0)
  })
})

describe('cloud scenarios', () => {
  it('serverless-cold-start: raising the limit to 80 removes throttling', () => {
    const errs = (tweak: Params) => { const s = load('serverless-cold-start', { fn: tweak }); let e = 0; while (s.t < 30) { s.step(); e += s.getStats('fn')?.errorRps ?? 0 } return e }
    expect(errs({})).toBeGreaterThan(0)
    expect(errs({ concurrency: 80 })).toBe(0)
  })
  it('cdn-imagens: 90% hits stop the bucket from overloading', () => {
    const bad = load('cdn-imagens'); runFor(bad, 5)
    const good = load('cdn-imagens', { cdn: { hitRate: 0.9 } }); runFor(good, 5)
    expect(bad.getStats('bucket')!.errorRps).toBeGreaterThan(0)
    expect(good.getStats('bucket')!.errorRps).toBe(0)
  })
  it('dynamo-provisionado: on demand removes the burst errors', () => {
    const errs = (tweak: Params) => { const s = load('dynamo-provisionado', { table: tweak }); let e = 0; while (s.t < 30) { s.step(); e += s.clientTotals().errorRps } return e }
    expect(errs({})).toBeGreaterThan(0)
    expect(errs({ onDemand: true })).toBe(0)
  })
})
