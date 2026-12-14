import { describe, expect, it } from 'vitest'
import { monthlyCost, PRICES } from './cost'
import { DEFAULTS, type NodeStats } from './sim'

const stats = (inRps: number, extra: Partial<NodeStats> = {}): NodeStats => ({ inRps, outRps: inRps, errorRps: 0, util: 0, load: 0, backlog: 0, latencyMs: 0, okRatio: 1, ...extra })

describe('monthly cost', () => {
  it('a function that never runs costs nothing, a server always costs', () => {
    expect(monthlyCost('function', DEFAULTS.function, stats(0)).usd).toBe(0)
    expect(monthlyCost('server', DEFAULTS.server, stats(0)).usd).toBe(PRICES.serverMonth)
  })
  it('under high constant load a function costs more than one server', () => {
    expect(monthlyCost('function', DEFAULTS.function, stats(1000)).usd).toBeGreaterThan(monthlyCost('server', DEFAULTS.server, stats(1000)).usd)
  })
  it('servers are billed per running copy', () => {
    expect(monthlyCost('server', DEFAULTS.server, stats(10, { replicas: 3 })).usd).toBe(3 * PRICES.serverMonth)
  })
})

describe('cdn in front of object storage', () => {
  it('serving through a CDN costs about the same as straight from the bucket (the win is speed, not price)', () => {
    const direct = monthlyCost('objectStore', DEFAULTS.objectStore, stats(3000)).usd
    const viaCdn = monthlyCost('cdn', DEFAULTS.cdn, stats(3000)).usd + monthlyCost('objectStore', DEFAULTS.objectStore, stats(300), { behindCdn: true }).usd
    expect(Math.abs(viaCdn / direct - 1)).toBeLessThan(0.1)
  })
})
