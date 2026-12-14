import type { Component } from 'vue'
import {
  Archive, Cloud, Cog, Copy, Database, Globe, ListOrdered, Server, Shield, Split, Table2, Users, Workflow, Zap, ZapOff, SquareFunction,
} from 'lucide-vue-next'
import type { Kind } from './sim'

export type Provider = 'generic' | 'aws' | 'azure'

export const PROVIDERS: { id: Provider; name: string }[] = [
  { id: 'generic', name: 'Genérico' },
  { id: 'aws', name: 'AWS' },
  { id: 'azure', name: 'Azure' },
]

export interface PieceInfo {
  /** Name per provider. An empty string means the provider has no direct product for it. */
  names: Record<Provider, string>
  /** One or two plain sentences. */
  what: string
  /** Something from everyday life that works the same way. */
  analogy: string
  /** When it is the wrong choice. */
  whenNot: string
}

/**
 * Every piece of the simulator, in plain Portuguese, with the product name it has in each cloud.
 * Names are the ones in the providers' public documentation in 2026.
 */
export const PIECES: Record<Kind, PieceInfo> = {
  client: {
    names: { generic: 'Usuários', aws: 'Usuários', azure: 'Usuários' },
    what: 'Quem faz os pedidos: navegador, app de celular ou outro sistema.',
    analogy: 'Os clientes que entram na lanchonete.',
    whenNot: 'Sempre existe: sem usuário não há sistema.',
  },
  loadBalancer: {
    names: { generic: 'Load balancer', aws: 'Elastic Load Balancing (ALB)', azure: 'Azure Load Balancer / Application Gateway' },
    what: 'Divide os pedidos entre vários servidores iguais e para de mandar para quem caiu (health check).',
    analogy: 'A pessoa na porta do banco que diz "caixa 3 está livre".',
    whenNot: 'Com um servidor só e pouco tráfego ele só adiciona custo.',
  },
  apiGateway: {
    names: { generic: 'API Gateway', aws: 'Amazon API Gateway', azure: 'Azure API Management' },
    what: 'A porta de entrada da API: confere quem é o usuário, limita abusos (rate limit) e manda cada rota para o serviço certo.',
    analogy: 'A recepção do prédio: pede documento, anota e diz qual andar.',
    whenNot: 'Um app pequeno com uma API só pode começar sem ele.',
  },
  circuitBreaker: {
    names: { generic: 'Circuit breaker', aws: '', azure: '' },
    what: 'Para de chamar um serviço que está falhando, espera um pouco e testa de novo. Fica no seu código, não é um produto da nuvem.',
    analogy: 'O disjuntor da sua casa: desarma para não queimar tudo.',
    whenNot: 'Quando a dependência quase nunca falha ou falhar não atrapalha.',
  },
  server: {
    names: { generic: 'Servidor (app)', aws: 'Amazon EC2', azure: 'Azure Virtual Machines' },
    what: 'Um computador alugado que roda o código da sua aplicação o tempo todo.',
    analogy: 'O cozinheiro que fica na cozinha o dia inteiro, com ou sem pedido.',
    whenNot: 'Tráfego muito irregular e baixo: você paga a máquina parada. Serverless pode sair mais barato.',
  },
  function: {
    names: { generic: 'Função serverless', aws: 'AWS Lambda', azure: 'Azure Functions' },
    what: 'Você manda só a função; a nuvem liga uma cópia quando chega um pedido e desliga quando para. Paga por execução.',
    analogy: 'Chamar um freelancer só quando aparece trabalho. Na primeira vez ele demora para chegar (cold start).',
    whenNot: 'Tráfego alto e constante (sai caro), tarefas longas (há limite de tempo) ou quando o cold start incomoda.',
  },
  worker: {
    names: { generic: 'Worker', aws: 'EC2 / ECS worker', azure: 'Container Apps job / VM worker' },
    what: 'Um processo que pega tarefas de uma fila e faz o trabalho pesado sem o usuário ficar esperando.',
    analogy: 'A equipe da cozinha que prepara os pedidos que chegaram pela comanda.',
    whenNot: 'Quando a resposta tem que sair na hora, na mesma requisição.',
  },
  queue: {
    names: { generic: 'Fila', aws: 'Amazon SQS', azure: 'Azure Queue Storage / Service Bus' },
    what: 'Guarda mensagens até alguém processar. Quem manda não espera o trabalho terminar.',
    analogy: 'O espeto de comandas da lanchonete: o caixa pendura, a cozinha pega quando pode.',
    whenNot: 'Quando o usuário precisa do resultado imediatamente.',
  },
  external: {
    names: { generic: 'API externa', aws: 'API de terceiros', azure: 'API de terceiros' },
    what: 'Um serviço de outra empresa (pagamento, e-mail, mapa). Você não controla a capacidade nem as falhas.',
    analogy: 'O motoboy terceirizado: às vezes atrasa e você não manda nele.',
    whenNot: 'Quando dá para fazer dentro de casa com segurança e pouco custo.',
  },
  cache: {
    names: { generic: 'Cache', aws: 'Amazon ElastiCache (Redis/Valkey)', azure: 'Azure Managed Redis' },
    what: 'Memória rápida que guarda respostas usadas muitas vezes, para não perguntar ao banco toda hora.',
    analogy: 'Deixar o sal em cima do fogão em vez de buscar na despensa toda vez.',
    whenNot: 'Dados que mudam a cada segundo e precisam estar sempre exatos (ex.: saldo no momento do pagamento).',
  },
  cdn: {
    names: { generic: 'CDN', aws: 'Amazon CloudFront', azure: 'Azure Front Door' },
    what: 'Cópias dos arquivos (imagens, vídeos, JS) em servidores espalhados pelo mundo, perto do usuário.',
    analogy: 'Franquias da mesma loja em várias cidades: você compra na mais próxima.',
    whenNot: 'Conteúdo que é diferente para cada usuário e não pode ser guardado.',
  },
  database: {
    names: { generic: 'Banco SQL', aws: 'Amazon RDS / Aurora', azure: 'Azure Database for PostgreSQL / Azure SQL' },
    what: 'Guarda os dados em tabelas com relacionamentos e garante que transações não fiquem pela metade.',
    analogy: 'O arquivo do escritório com fichas organizadas e um responsável que não deixa ninguém bagunçar.',
    whenNot: 'Volume de escrita gigante com acesso sempre pela mesma chave: um NoSQL pode escalar mais fácil.',
  },
  replicaDb: {
    names: { generic: 'SQL com réplicas', aws: 'RDS read replicas / Aurora replicas', azure: 'PostgreSQL read replicas' },
    what: 'Cópias do banco que respondem leituras. Toda escrita continua indo para o principal.',
    analogy: 'Fotocópias do cardápio: todos leem, mas só o gerente muda o original.',
    whenNot: 'Quando o problema são as escritas: réplicas só ajudam leitura.',
  },
  nosql: {
    names: { generic: 'Banco NoSQL', aws: 'Amazon DynamoDB', azure: 'Azure Cosmos DB' },
    what: 'Guarda itens buscados por chave. Escala para muito tráfego, mas consultas livres e JOINs são limitados.',
    analogy: 'Um armário de guarda-volumes: rapidíssimo se você tem o número da chave.',
    whenNot: 'Quando você precisa de muitas consultas diferentes e relações entre tabelas.',
  },
  objectStore: {
    names: { generic: 'Armazenamento de objetos', aws: 'Amazon S3', azure: 'Azure Blob Storage' },
    what: 'Guarda arquivos (fotos, vídeos, backups) de qualquer tamanho, barato e quase sem limite.',
    analogy: 'Um depósito enorme com etiquetas: cabe tudo, mas buscar algo leva um tempinho.',
    whenNot: 'Para dados que você consulta e altera pedacinho por pedacinho (isso é trabalho de banco).',
  },
  shardRouter: {
    names: { generic: 'Roteador de shards', aws: '', azure: '' },
    what: 'Divide os dados em pedaços (shards) e manda cada pedido para o pedaço certo pela chave.',
    analogy: 'Fila de documentos por letra: A–F guichê 1, G–M guichê 2…',
    whenNot: 'Antes de precisar: sharding complica muito consultas e mudanças.',
  },
}

export const ICONS: Record<Kind, Component> = {
  client: Users, loadBalancer: Split, apiGateway: Shield, circuitBreaker: ZapOff, server: Server, function: SquareFunction,
  worker: Cog, queue: ListOrdered, external: Cloud, cache: Zap, cdn: Globe, database: Database, replicaDb: Copy,
  nosql: Table2, objectStore: Archive, shardRouter: Workflow,
}

/** One colour per kind: palette chip, node accent and minimap. */
export const COLORS: Record<Kind, string> = {
  client: '#6aa8ff', loadBalancer: '#3ddc84', apiGateway: '#7c8cff', circuitBreaker: '#ff5d5d', server: '#b18cff', function: '#ffb347',
  worker: '#4dd0c8', queue: '#ff9a4d', external: '#9aa7b8', cache: '#ff7eb6', cdn: '#5ec8ff', database: '#f5b942', replicaDb: '#e8a83a',
  nosql: '#c3e86b', objectStore: '#e07a5f', shardRouter: '#2fd3b0',
}

export const GROUPS: { title: string; kinds: Kind[] }[] = [
  { title: 'Entrada', kinds: ['client', 'cdn', 'apiGateway', 'loadBalancer'] },
  { title: 'Computação', kinds: ['server', 'function', 'worker', 'queue'] },
  { title: 'Dados', kinds: ['cache', 'database', 'replicaDb', 'nosql', 'objectStore', 'shardRouter'] },
  { title: 'Resiliência', kinds: ['circuitBreaker', 'external'] },
]

export function pieceName(kind: Kind, provider: Provider) {
  const n = PIECES[kind].names
  return n[provider] || n.generic
}
