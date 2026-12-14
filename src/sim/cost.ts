import { ON_DEMAND_CAPACITY, type Kind, type NodeStats, type Params } from './sim'

/**
 * A rough monthly bill, so you can feel the trade-offs ("serverless is cheap when idle, expensive under
 * constant load"). Prices are simplified from AWS us-east-1 public pages (2025-2026) and rounded.
 * Azure is in the same range. They are for learning, NOT for a real budget.
 */
export const SECONDS_PER_MONTH = 30 * 24 * 3600

export const PRICES = {
  serverMonth: 30, // one small virtual machine (2 vCPU, 4 GB) running all month
  loadBalancerMonth: 22,
  apiGatewayPerMillion: 3.5,
  functionPerMillion: 0.2,
  functionGbSecond: 0.0000166667,
  functionMemoryGb: 0.5,
  cacheMonth: 25,
  sqlMonth: 60,
  queuePerMillion: 0.4,
  cdnPerMillion: 9.5, // requests plus ~100 KB transfer each (CloudFront ~US$ 0.085/GB)
  objectGetPerMillion: 0.4,
  objectTransferPerMillion: 9, // ~100 KB each sent to the internet (~US$ 0.09/GB); free when the CDN fetches it
  nosqlOnDemandPerMillion: 0.25,
  nosqlProvisionedPerUnitMonth: 0.095, // one read/s of provisioned capacity for a month
}

export interface CostLine { kind: Kind; usd: number; note: string }

const perMonth = (rps: number) => (rps * SECONDS_PER_MONTH) / 1e6 // millions of requests in a month

/** behindCdn: the node is only called by a CDN, so its data does not go out to the internet. */
export function monthlyCost(kind: Kind, params: Params, s: NodeStats | undefined, ctx: { behindCdn?: boolean } = {}): CostLine {
  const rps = s?.inRps ?? 0
  const P = PRICES
  switch (kind) {
    case 'server': {
      const copies = s?.replicas ?? 1
      return { kind, usd: P.serverMonth * copies, note: `${copies} máquina(s) ligada(s) o mês todo` }
    }
    case 'worker': return { kind, usd: P.serverMonth, note: '1 máquina ligada o mês todo' }
    case 'loadBalancer': return { kind, usd: P.loadBalancerMonth, note: 'preço fixo por hora' }
    case 'apiGateway': return { kind, usd: perMonth(rps) * P.apiGatewayPerMillion, note: 'por milhão de pedidos' }
    case 'function': {
      const served = s?.outRps ?? 0
      const gbs = served * SECONDS_PER_MONTH * (Number(params.latency) / 1000) * P.functionMemoryGb
      return { kind, usd: perMonth(served) * P.functionPerMillion + gbs * P.functionGbSecond, note: 'por execução e tempo rodando; parado = R$ 0' }
    }
    case 'cache': return { kind, usd: P.cacheMonth, note: '1 nó pequeno' }
    case 'database': return { kind, usd: P.sqlMonth, note: '1 servidor de banco' }
    case 'replicaDb': return { kind, usd: P.sqlMonth * Number(params.replicas), note: `${params.replicas} servidor(es) de banco` }
    case 'queue': return { kind, usd: perMonth(rps) * P.queuePerMillion, note: 'por milhão de mensagens' }
    case 'cdn': return { kind, usd: perMonth(rps) * P.cdnPerMillion, note: 'pedidos + dados transferidos' }
    case 'objectStore':
      return ctx.behindCdn
        ? { kind, usd: perMonth(rps) * P.objectGetPerMillion, note: 'leituras; a CDN busca sem custo de transferência' }
        : { kind, usd: perMonth(rps) * (P.objectGetPerMillion + P.objectTransferPerMillion), note: 'leituras + dados enviados para a internet' }
    case 'nosql':
      return params.onDemand
        ? { kind, usd: perMonth(Math.min(rps, ON_DEMAND_CAPACITY)) * P.nosqlOnDemandPerMillion, note: 'sob demanda: por pedido' }
        : { kind, usd: Number(params.capacity) * P.nosqlProvisionedPerUnitMonth, note: 'provisionado: paga a capacidade' }
    default: return { kind, usd: 0, note: '' }
  }
}
