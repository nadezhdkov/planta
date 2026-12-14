You are writing lessons for "planta", a free System Design study app for a Brazilian JUNIOR developer
who is a beginner and finds this hard. Everything is in Brazilian Portuguese (pt-BR), simple words,
short sentences, concrete examples, an everyday analogy. Explain WHY each thing exists and WHEN NOT to use it.
Do not copy text from any website or course; write originally.

Follow EXACTLY the format and tone of the example lesson content/trilha/junior/01-cliente-servidor.md
(YAML frontmatter with title, resumo, videos, pratica (optional), quiz with 3-4 questions each having
pergunta, opcoes (list of 4), certa (0-based index), porque; then sections: "## Em uma frase",
"## Por que isso existe", "## Analogia", "## Como funciona", "## Trade-offs..." (a table when it helps),
"## Na entrevista", "## Pratique"). Quote any YAML string that contains ": " or starts with a special char.
Each lesson 600-1100 words. Use small ASCII diagrams in ``` blocks when they help. Use real numbers when
useful (e.g. latency of memory vs disk vs network, typical limits) and keep them correct.

`videos:` must be one of these ids (from content/videos.json): escala, load-balancer, api-gateway,
sql-vs-nosql, blob-e-cdn, estimativas, falhas, serverless, replicacao, sharding, cap, microsservicos,
eventos, saga-cqrs, multi-regiao, deploy-observabilidade.

`pratica:` (optional) must be one of these simulator scenario ids: sandbox, load-balancing, autoscaling,
queue-smoothing, thundering-herd, retry-storm, hot-partition, circuit-breaker, shard-skew,
serverless-cold-start, cdn-imagens, dynamo-provisionado. When you use one, the "## Pratique" section gives
2-3 concrete steps in that simulator. Read content/cenarios/<id>/texto.md and scenario.yaml to know what it
contains and which controls exist (see src/sim/params.ts for control labels). Otherwise "## Pratique" is a
pen-and-paper exercise (e.g. draw it in the draw.io page, or do an estimate).

Write these files:

content/trilha/pleno/01-escala.md            (vertical vs horizontal scaling, stateless servers; videos escala; pratica autoscaling)
content/trilha/pleno/02-load-balancer.md     (algorithms round robin/least conn, health check, L4 vs L7, sticky sessions; videos load-balancer; pratica load-balancing)
content/trilha/pleno/03-api-gateway.md       (gateway, auth, rate limiting, 429, token bucket in simple words; videos api-gateway)
content/trilha/pleno/04-sql-vs-nosql.md      (when each, key-value/document/wide-column/graph, ACID simply; videos sql-vs-nosql; pratica dynamo-provisionado)
content/trilha/pleno/05-blob-e-cdn.md        (object storage, presigned upload, CDN, cache headers; videos blob-e-cdn; pratica cdn-imagens)
content/trilha/pleno/06-estimativas.md       (back-of-the-envelope: DAU -> QPS, storage per year, bandwidth; worked example; videos estimativas)
content/trilha/pleno/07-falhas-e-gargalos.md (bottlenecks, single point of failure, timeouts, retries with backoff, circuit breaker; videos falhas; pratica retry-storm)
content/trilha/pleno/08-serverless.md        (functions vs servers, cold start, limits, cost curve; videos serverless; pratica serverless-cold-start)
content/trilha/senior/01-replicacao.md       (primary/replica, replication lag, read-your-writes; videos replicacao)
content/trilha/senior/02-sharding.md         (partition keys, hash vs range, hot partition, resharding; videos sharding; pratica shard-skew)
content/trilha/senior/03-cap-e-consistencia.md (CAP in plain words, PACELC briefly, eventual consistency; videos cap)
content/trilha/senior/04-monolito-vs-microsservicos.md (start with a modular monolith, when to split; videos microsservicos)
content/trilha/senior/05-eventos-e-mensageria.md (queue vs pub/sub vs log (Kafka), at-least-once, idempotency; videos eventos; pratica queue-smoothing)
content/trilha/senior/06-saga-e-cqrs.md      (distributed transactions problem, saga orchestration/choreography, CQRS; videos saga-cqrs)
content/trilha/senior/07-multi-regiao.md     (regions/AZs, active-passive vs active-active, RPO/RTO, DR strategies; videos multi-regiao)
content/trilha/senior/08-deploy-e-observabilidade.md (blue/green, canary, feature flags, logs/metrics/traces, SLO; videos deploy-observabilidade)

The level matters: pleno lessons explain the reasoning behind choices (trade-offs); senior lessons
go deeper and say what an interviewer expects. But the language stays beginner-friendly in all of them.
After writing, re-read each file once to fix YAML and Portuguese.
