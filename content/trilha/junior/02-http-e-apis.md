---
title: HTTP e APIs
resumo: A língua que cliente e servidor falam, e como desenhar endpoints que fazem sentido.
videos: http-e-apis
quiz:
  - pergunta: Qual método HTTP você usa para criar um pedido novo numa loja?
    opcoes: [GET, POST, DELETE, HEAD]
    certa: 1
    porque: POST cria algo novo. GET só lê, DELETE apaga.
  - pergunta: "O servidor respondeu 404. O que isso quer dizer?"
    opcoes: [Deu tudo certo, O servidor caiu, O que você pediu não existe, Você precisa fazer login]
    certa: 2
    porque: "404 = não encontrado. Falta de login é 401; servidor com problema é 5xx."
  - pergunta: Qual destes endpoints segue melhor o estilo REST?
    opcoes: ["POST /criarUsuario", "GET /usuarios/42", "GET /pegarUsuarioPorId?id=42", "POST /usuarios/apagar/42"]
    certa: 1
    porque: Em REST a URL é o recurso (substantivo) e o método HTTP diz a ação. GET /usuarios/42 lê o usuário 42.
---

## Em uma frase

**HTTP** é o formato das mensagens entre cliente e servidor; uma **API** é a lista de pedidos que o seu servidor aceita.

## Por que isso existe

Se cada app inventasse seu próprio jeito de pedir as coisas, nada conversaria com nada. O HTTP é um combinado mundial: todo navegador, celular e servidor sabe ler. E a API é o **cardápio** do seu sistema: diz o que dá para pedir e o que volta.

## Analogia

O **cardápio** da lanchonete é a API. Você não entra na cozinha nem sabe a receita; só escolhe um item do cardápio (endpoint), diz os detalhes (corpo da requisição) e recebe o prato (resposta). Se pedir algo que não está no cardápio, o atendente diz "não temos" (404).

## Como funciona

Uma requisição HTTP tem:

- **Método**: o que você quer fazer.
- **URL**: em quê.
- **Cabeçalhos**: informações extras (quem é você, que formato aceita).
- **Corpo**: os dados, normalmente em **JSON**.

```
POST /pedidos HTTP/1.1
Authorization: Bearer abc123
Content-Type: application/json

{ "produto": 7, "quantidade": 2 }
```

A resposta traz um **código de status** e normalmente um JSON:

```
HTTP/1.1 201 Created
{ "id": 981, "status": "aguardando pagamento" }
```

### Métodos que você mais vai usar

| Método | Para quê | Exemplo |
|---|---|---|
| GET | Ler | `GET /pedidos/981` |
| POST | Criar | `POST /pedidos` |
| PUT / PATCH | Alterar (inteiro / um pedaço) | `PATCH /pedidos/981` |
| DELETE | Apagar | `DELETE /pedidos/981` |

### Códigos de status (decore as famílias)

- **2xx** deu certo (200 OK, 201 criado, 204 sem conteúdo)
- **4xx** o **cliente** errou (400 dados inválidos, 401 sem login, 403 sem permissão, 404 não existe, 429 pediu demais)
- **5xx** o **servidor** errou (500 erro interno, 503 indisponível)

### REST, gRPC e outros

**REST** é o estilo mais comum: URLs são substantivos (`/usuarios`, `/pedidos`) e o método é o verbo (como projetar uma API REST completa está no nível Pleno). Existem outros: **gRPC** (mais rápido, usado entre serviços internos; tem lição própria no nível Pleno), **GraphQL** (o cliente escolhe os campos) e **WebSocket** (conexão aberta, lição 7). Para começar, REST resolve quase tudo.

## Trade-offs

- **Paginação**: nunca devolva "todos os pedidos". Use `GET /pedidos?limite=20&cursor=...`.
- **Versão**: `/v1/pedidos` deixa você mudar a API sem quebrar apps antigos.
- **Idempotência**: se o celular perder a conexão e mandar o mesmo POST duas vezes, o cliente pode ser cobrado duas vezes. APIs de pagamento aceitam uma **chave de idempotência** para reconhecer a repetição.

## Aprofunde: REST ou GraphQL?

Imagine uma tela que mostra a **foto e o nome** de todos os participantes de um evento. Em REST você tem duas saídas ruins: uma requisição por pessoa (muitas idas e voltas, o famoso **N+1**) ou um endpoint sob medida para essa tela (que cresce a cada tela nova). O **GraphQL** nasceu no Facebook para esse caso: o front-end envia **uma consulta** com os campos que quer e o servidor responde só com eles. Isso evita o **over-fetching** (dados demais) e o **under-fetching** (dados de menos, que obrigam a nova chamada).

| | REST | GraphQL |
|---|---|---|
| Endpoints | Vários (`/users/123`) | Um só, quase sempre `POST` |
| Quem escolhe os campos | O servidor | O cliente |
| Cache | Fácil (é HTTP; o `GET` pode ser guardado) | Mais difícil (tudo é `POST` no mesmo endereço) |
| Contrato | OpenAPI/Swagger, que pode ficar desatualizado | O *schema* é o contrato e a fonte de verdade |
| Curva de aprendizado | Baixa, ecossistema enorme | Maior; menos gente experiente |
| Custo para começar | Baixo | Alto |

**Como escolher?** Para CRUD, MVP e times pequenos, REST costuma ser a escolha certa. O GraphQL compensa quando há **muitas telas**, **dados muito aninhados** (usuário → amigos → posts → comentários) ou **vários times** que precisam trabalhar sem esperar um pelo outro: o *schema* funciona como uma membrana entre front-end e back-end. A pergunta de entrevista não é "qual é melhor", e sim **"qual problema eu tenho?"**. Copiar a Netflix ou o Facebook sem ter o mesmo problema é só moda.

## Na entrevista

Depois do desenho inicial, liste os **endpoints principais** (3 a 5 bastam), com método, URL, o que entra e o que sai. Exemplo para um encurtador de URL:

```
POST /links        { "url": "https://..." }  ->  201 { "codigo": "aB3x9" }
GET  /{codigo}                                ->  301 Location: https://...
```

Isso mostra que você sabe **como o cliente usa o sistema**, que é o que o entrevistador quer ver.

## Pratique

Na página **Desenhar**, faça o desenho cliente → API → banco e escreva ao lado os endpoints de uma **lista de tarefas**: criar tarefa, listar tarefas, marcar como feita, apagar. Qual método e qual status cada um devolve?
