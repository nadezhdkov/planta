---
title: Projetar uma API REST
resumo: "Do recurso ao contrato: URLs, idempotência, paginação por cursor, erros, versionamento, cache e limite de requisições."
videos: api-rest
quiz:
  - pergunta: "Quais métodos HTTP são idempotentes (repetir dá o mesmo resultado no servidor)?"
    opcoes: ["Só GET", "GET, PUT e DELETE; POST não é", "POST e PATCH", "Todos"]
    certa: 1
    porque: "Repetir um PUT grava o mesmo estado e repetir um DELETE deixa o recurso apagado. Repetir um POST cria outro recurso, por isso ele precisa de chave de idempotência."
  - pergunta: "Por que preferir paginação por cursor em vez de `?page=500&size=20` (offset)?"
    opcoes: ["Porque o cursor é mais bonito na URL", "Offset fica lento em páginas altas e pula ou repete itens quando entram registros novos; o cursor continua do último item visto", "Porque offset não funciona em SQL", "Não há diferença"]
    certa: 1
    porque: "Com OFFSET 10000 o banco lê e descarta 10 mil linhas. O cursor (`WHERE id < ultimo_id`) usa o índice e não se perde com inserções."
  - pergunta: "O cliente mandou um JSON com e-mail inválido. Qual status é o mais adequado?"
    opcoes: ["200 com `{erro: true}`", "500", "400 (ou 422) com um corpo que diz qual campo está errado", "404"]
    certa: 2
    porque: "O erro é do cliente (4xx) e a resposta deve explicar o problema de forma padronizada, por exemplo com Problem Details (RFC 9457)."
  - pergunta: "No modelo de maturidade de Richardson, a maioria das APIs 'REST' do mercado está em qual nível?"
    opcoes: ["Nível 0: um endpoint só, tudo POST", "Nível 1: recursos, mas um verbo só", "Nível 2: recursos + métodos HTTP + status corretos", "Nível 3: HATEOAS"]
    certa: 2
    porque: "O nível 2 é o padrão prático. O nível 3 (respostas com links para as próximas ações) é raro fora de alguns domínios."
---

## Em uma frase

Uma boa API REST trata tudo como **recursos** com URLs previsíveis, usa os **métodos e status do HTTP** com o significado certo e deixa claro como **paginar, errar, versionar e repetir** chamadas com segurança.

## Por que isso existe

A API é a parte do sistema que **mais custa mudar**: depois que apps, parceiros e outros times passam a usá-la, cada detalhe vira compromisso. Uma API mal desenhada gera chamadas demais, cobranças em dobro quando a rede falha, telas que travam ao listar e clientes quebrados a cada deploy. Nas entrevistas, a etapa "defina a API" serve justamente para ver se você pensa nesses detalhes antes de desenhar caixas.

## Analogia

Pense nos **endereços de uma cidade bem planejada**: `Rua dos Pedidos, número 981, apartamento itens`. Qualquer pessoa adivinha onde fica algo sem perguntar. Os métodos HTTP são as **ações** que você faz no endereço (visitar, entregar, reformar, demolir). Uma API ruim é uma cidade em que cada casa tem um nome inventado e você precisa ligar para alguém para descobrir onde fica.

## Como funciona

### 1. Recursos e URLs

- Use **substantivos no plural**: `/pedidos`, `/usuarios/42`.
- Aninhe só um nível, quando existe dono claro: `/pedidos/981/itens`. Mais que isso fica frágil; prefira filtros (`/itens?pedido=981`).
- Ações que não são CRUD viram **sub-recursos** ou recursos novos: `POST /pedidos/981/cancelamento` em vez de `POST /cancelarPedido`.
- Filtro, ordenação e campos vão na query: `GET /pedidos?status=pago&ordem=-criado_em`.

### 2. Métodos, segurança e idempotência

| Método | Uso | Seguro (não altera) | Idempotente |
|---|---|---|---|
| GET | Ler | Sim | Sim |
| POST | Criar, executar ação | Não | **Não** |
| PUT | Substituir inteiro | Não | Sim |
| PATCH | Alterar um pedaço | Não | Depende |
| DELETE | Apagar | Não | Sim |

**Idempotente** quer dizer que repetir a chamada deixa o servidor no mesmo estado. Isso importa porque a rede falha: o cliente não sabe se o pedido chegou e **tenta de novo**. Para POST, use uma **chave de idempotência**:

```
POST /pagamentos
Idempotency-Key: 7f3c9a1e-...
{ "pedido": 981, "valor_centavos": 4990 }
```

O servidor grava a chave junto com a resposta (na mesma transação do pagamento). Se a mesma chave chegar de novo, devolve a resposta guardada em vez de cobrar outra vez.

### 3. Status e erros

Use a família certa (2xx, 4xx, 5xx) e um formato de erro **único** em toda a API. O padrão **Problem Details** (RFC 9457) é uma boa escolha:

```
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.loja.com/erros/validacao",
  "title": "Dados inválidos",
  "status": 422,
  "erros": [{ "campo": "email", "mensagem": "formato inválido" }]
}
```

Status úteis além dos básicos: `201 Created` com cabeçalho `Location`, `202 Accepted` (vou processar depois, em fila), `204 No Content`, `409 Conflict` (estado em conflito), `412 Precondition Failed`, `429 Too Many Requests`.

### 4. Paginação

- **Offset** (`?page=3&size=20`): simples e permite pular para a página 50, mas fica lento em páginas altas e repete ou pula itens quando entram registros novos.
- **Cursor** (`?limite=20&cursor=eyJpZCI6OTgxfQ`): o servidor devolve um marcador do último item e continua dali (`WHERE id < 981 ORDER BY id DESC LIMIT 20`). É estável e rápido; é o que feeds e timelines usam.

```json
{ "dados": [ ... ], "proximo_cursor": "eyJpZCI6OTYxfQ" }
```

### 5. Versionamento e evolução

- Mudanças **compatíveis** (campo novo, endpoint novo) não exigem versão nova. Clientes devem **ignorar campos que não conhecem**.
- Mudanças **incompatíveis** (remover ou renomear campo, mudar tipo) exigem versão: na URL (`/v2/pedidos`, o mais comum) ou em cabeçalho.
- Avise a descontinuação com antecedência (cabeçalhos `Deprecation` e `Sunset`) e meça quem ainda usa a versão antiga.

### 6. Cache e concorrência

- `Cache-Control: max-age=60` em GETs públicos deixa CDN e navegador responderem sem chegar ao servidor.
- **ETag**: o servidor manda uma "impressão" da versão do recurso. O cliente pergunta `If-None-Match: "v7"` e recebe `304 Not Modified` sem corpo se nada mudou.
- **Atualização perdida**: dois usuários editam o mesmo pedido. Com `If-Match: "v7"` no PUT, o segundo recebe `412` em vez de apagar a alteração do primeiro (controle otimista).

### 7. Segurança e limites

- Sempre **HTTPS**. Autenticação por **token** no cabeçalho `Authorization: Bearer ...` (OAuth 2 / JWT), nunca na URL.
- **Rate limit** por cliente, com `429` e o cabeçalho `Retry-After`.
- Valide a entrada e **não exponha IDs sequenciais** quando isso revelar volume de negócio ou facilitar varredura; use UUID ou IDs opacos.

### 8. Modelo de maturidade de Richardson

- **Nível 0**: um endpoint só, tudo POST (estilo RPC sobre HTTP).
- **Nível 1**: recursos com URLs próprias.
- **Nível 2**: recursos + métodos e status HTTP corretos. É onde a maioria das boas APIs para.
- **Nível 3**: **HATEOAS**, a resposta traz links para as próximas ações (`"cancelar": "/pedidos/981/cancelamento"`). Elegante, mas pouco usado na prática.

### 9. Contrato

Descreva a API em **OpenAPI** (Swagger). Dele saem documentação, clientes gerados e testes de contrato. Se o arquivo for gerado a partir do código ou validado no CI, ele não fica desatualizado.

## Trade-offs

- **REST x gRPC x GraphQL.** REST é o melhor padrão para API **pública**: todo mundo sabe usar e o cache HTTP funciona. Entre serviços internos, gRPC costuma render mais (próxima lição). Para muitas telas com dados aninhados, GraphQL (lição de HTTP e APIs).
- **Offset x cursor.** Cursor é melhor para listas grandes e que mudam muito, mas não deixa pular para uma página qualquer.
- **Granularidade.** Endpoints muito finos geram muitas idas e voltas no celular; endpoints sob medida para cada tela acoplam o back-end ao front-end. Um **BFF** (backend for frontend) ou um parâmetro `?expandir=itens` equilibra isso.
- **Versão na URL x cabeçalho.** Na URL é visível, fácil de testar e de rotear no gateway; no cabeçalho deixa a URL "pura", mas é mais fácil de esquecer.
- **HATEOAS.** Desacopla o cliente das URLs, mas aumenta as respostas e quase nenhum cliente usa os links de verdade.
- **Síncrono x assíncrono.** Operações longas (gerar relatório, processar vídeo) não devem prender a conexão: responda `202 Accepted` com um recurso de status (`/tarefas/77`) para o cliente consultar, ou avise por webhook.

## Na entrevista

Na etapa da API, escreva de 3 a 5 endpoints com método, URL, entrada, saída e status, e **diga em voz alta** as decisões que mostram experiência:

```
POST /pedidos                  Idempotency-Key  -> 201 { id }
GET  /pedidos/{id}                               -> 200 { ... }
GET  /pedidos?cursor=&limite=20                  -> 200 { dados, proximo_cursor }
POST /pedidos/{id}/cancelamento                  -> 202
```

Frases que contam pontos: "o POST de pagamento recebe uma **chave de idempotência** porque o app vai repetir em caso de timeout", "a listagem usa **cursor**, não offset", "versiono na URL e só faço mudanças compatíveis dentro da versão", "limito por usuário e devolvo **429**".

## Pratique

1. Desenhe a API de um app de reserva de quadras esportivas: listar quadras, ver horários livres, reservar, cancelar. Inclua status e paginação.
2. O app mandou `POST /reservas` e a conexão caiu antes da resposta. Explique passo a passo como a chave de idempotência evita a reserva dupla, e onde você guardaria essa chave.
3. Escreva em SQL a consulta da "próxima página" com cursor para `GET /pedidos?cursor=...` ordenado por data de criação. Que índice ela precisa? (Cuidado com datas iguais: use `(criado_em, id)`.)
4. Você precisa renomear o campo `nome` para `nome_completo`. Descreva como fazer isso sem quebrar nenhum app que já está nas lojas.
