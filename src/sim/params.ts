import type { Kind } from './sim'

export interface ParamSpec {
  key: string
  label: string
  type: 'number' | 'percent' | 'bool'
  min?: number
  max?: number
  step?: number
  unit?: string
  /** A short explanation shown under the control. */
  help?: string
}

const capacity: ParamSpec = { key: 'capacity', label: 'Capacidade', type: 'number', min: 50, max: 10000, step: 50, unit: 'req/s', help: 'Quantos pedidos por segundo aguenta antes de formar fila.' }
const latency: ParamSpec = { key: 'latency', label: 'Tempo por pedido', type: 'number', min: 1, max: 500, step: 1, unit: 'ms' }
const down: ParamSpec = { key: 'down', label: 'Fora do ar (caiu)', type: 'bool' }

export const PARAMS: Record<Kind, ParamSpec[]> = {
  client: [
    { key: 'rps', label: 'Pedidos por segundo', type: 'number', min: 0, max: 10000, step: 50, unit: 'req/s' },
    { key: 'burst', label: 'Rajadas (4× por 2 s a cada 10 s)', type: 'bool' },
    { key: 'timeoutMs', label: 'Desiste depois de (0 = nunca)', type: 'number', min: 0, max: 5000, step: 100, unit: 'ms' },
    { key: 'retries', label: 'Tenta de novo quando falha', type: 'number', min: 0, max: 5, step: 1 },
    { key: 'backoff', label: 'Espera crescente entre tentativas (backoff)', type: 'bool' },
    { key: 'retryBudget', label: 'Limite de retentativas (máx. 10% do tráfego)', type: 'bool' },
  ],
  loadBalancer: [
    { key: 'healthChecks', label: 'Health check (ignora quem caiu)', type: 'bool' },
    { key: 'hotShare', label: 'Roteado por chave: parte da chave quente', type: 'percent', min: 0, max: 1, step: 0.05 },
    { key: 'splitHotKey', label: 'Dividir a chave quente entre os destinos', type: 'bool' },
  ],
  apiGateway: [
    { key: 'rateLimit', label: 'Rate limit (0 = sem limite)', type: 'number', min: 0, max: 10000, step: 50, unit: 'req/s', help: 'Acima disso o gateway responde 429 (muitas requisições).' },
    { key: 'latency', label: 'Tempo por pedido', type: 'number', min: 1, max: 100, step: 1, unit: 'ms' },
  ],
  circuitBreaker: [
    { key: 'threshold', label: 'Abre quando esta parte das chamadas falha', type: 'percent', min: 0.1, max: 1, step: 0.05 },
    { key: 'resetS', label: 'Fica aberto por', type: 'number', min: 1, max: 60, step: 1, unit: 's' },
    { key: 'fallback', label: 'Responder um valor padrão quando aberto', type: 'bool' },
  ],
  server: [
    capacity,
    latency,
    { key: 'shedMs', label: 'Descartar se esperar mais que (0 = não)', type: 'number', min: 0, max: 2000, step: 50, unit: 'ms' },
    { key: 'autoscale', label: 'Auto scaling (liga mais cópias, confere a cada 15 s)', type: 'bool' },
    { key: 'maxReplicas', label: 'Auto scaling: máximo de cópias', type: 'number', min: 1, max: 20, step: 1 },
    down,
  ],
  function: [
    { key: 'concurrency', label: 'Limite de cópias ao mesmo tempo', type: 'number', min: 1, max: 1000, step: 1, help: 'Na AWS o limite padrão da conta é 1000. Acima dele os pedidos são recusados (throttling).' },
    { key: 'latency', label: 'Tempo de cada execução', type: 'number', min: 1, max: 2000, step: 1, unit: 'ms' },
    { key: 'coldStartMs', label: 'Cold start (ligar uma cópia nova)', type: 'number', min: 0, max: 5000, step: 50, unit: 'ms' },
    { key: 'idleS', label: 'Desliga cópias paradas depois de', type: 'number', min: 1, max: 120, step: 1, unit: 's', help: 'Na vida real são minutos; aqui é curto para você ver acontecer.' },
    down,
  ],
  worker: [capacity, latency, down],
  queue: [{ key: 'maxSize', label: 'Máximo de mensagens', type: 'number', min: 100, max: 100000, step: 100 }],
  external: [
    capacity,
    { key: 'latency', label: 'Tempo por pedido', type: 'number', min: 1, max: 2000, step: 10, unit: 'ms' },
    { key: 'failRate', label: 'Parte das chamadas que falha', type: 'percent', min: 0, max: 1, step: 0.05 },
    down,
  ],
  cache: [
    { key: 'hitRate', label: 'Taxa de acerto (cache hit)', type: 'percent', min: 0, max: 1, step: 0.01 },
    { key: 'hotShare', label: 'Parte do tráfego numa chave quente', type: 'percent', min: 0, max: 1, step: 0.05 },
    { key: 'ttl', label: 'TTL (validade)', type: 'number', min: 1, max: 120, step: 1, unit: 's' },
    { key: 'rebuildMs', label: 'Tempo para recalcular a chave quente', type: 'number', min: 10, max: 5000, step: 10, unit: 'ms' },
    { key: 'coalescing', label: 'Só um pedido busca, os outros esperam', type: 'bool' },
    { key: 'refreshAhead', label: 'Renovar antes de vencer', type: 'bool' },
  ],
  cdn: [
    { key: 'hitRate', label: 'Taxa de acerto (cache hit)', type: 'percent', min: 0, max: 1, step: 0.01 },
    { key: 'latency', label: 'Tempo até o usuário', type: 'number', min: 1, max: 100, step: 1, unit: 'ms' },
  ],
  database: [capacity, latency, down],
  replicaDb: [
    capacity,
    latency,
    { key: 'replicas', label: 'Cópias (réplicas)', type: 'number', min: 1, max: 10, step: 1 },
    { key: 'writeShare', label: 'Parte que é escrita', type: 'percent', min: 0, max: 1, step: 0.05 },
    down,
  ],
  nosql: [
    { ...capacity, max: 20000, help: 'Capacidade provisionada (paga por hora, usando ou não).' },
    { key: 'latency', label: 'Tempo por pedido', type: 'number', min: 1, max: 100, step: 1, unit: 'ms' },
    { key: 'onDemand', label: 'Sob demanda (cresce sozinho, paga por pedido)', type: 'bool' },
    down,
  ],
  objectStore: [{ ...capacity, max: 20000 }, latency, down],
  shardRouter: [{ key: 'skew', label: 'Desequilíbrio: parte extra no primeiro shard', type: 'percent', min: 0, max: 1, step: 0.05 }],
}

/** Kinds that only receive requests (nothing comes out of them). */
export const LEAVES: Kind[] = ['database', 'objectStore', 'nosql']
