---
title: gRPC e Protocol Buffers
resumo: "Chamar uma função em outro serviço como se fosse local: contrato em .proto, mensagens binárias, HTTP/2 e streaming."
videos: grpc
quiz:
  - pergunta: "Onde o gRPC costuma brilhar mais?"
    opcoes: ["Na API pública consumida direto pelo navegador", "Na comunicação interna entre microsserviços", "Para servir arquivos estáticos", "Para substituir o banco de dados"]
    certa: 1
    porque: "Entre serviços internos você controla os dois lados, ganha contrato tipado e mensagens menores. O navegador não fala gRPC puro sem um proxy (gRPC-Web)."
  - pergunta: "O que é o arquivo .proto?"
    opcoes: ["Um log de requisições", "O contrato: define serviços, métodos e mensagens, e dele se gera o código do cliente e do servidor", "Uma configuração do load balancer", "Um formato de imagem"]
    certa: 1
    porque: "O Protocol Buffers é a linguagem de definição (IDL). O compilador protoc gera stubs em Go, Java, Python, TypeScript e outras linguagens."
  - pergunta: "Por que os campos de uma mensagem Protobuf têm números (`string nome = 1;`)?"
    opcoes: ["Para ordenar alfabeticamente", "No fio vai o número, não o nome do campo; por isso nunca se reutiliza um número já usado", "Para limitar o tamanho do texto", "É só um comentário"]
    certa: 1
    porque: "O número identifica o campo no binário. Renomear é seguro; trocar ou reaproveitar o número quebra clientes antigos."
  - pergunta: "Qual recurso do HTTP/2 o gRPC usa para fazer streaming e várias chamadas numa conexão só?"
    opcoes: ["Cookies", "Multiplexação de streams sobre uma conexão TCP", "Redirecionamento 301", "Cache do navegador"]
    certa: 1
    porque: "O HTTP/2 multiplexa várias chamadas na mesma conexão e permite fluxos longos nos dois sentidos."
---

## Em uma frase

O **gRPC** deixa um serviço chamar uma **função** de outro serviço como se ela fosse local, com um **contrato tipado** escrito em Protocol Buffers e mensagens **binárias** sobre **HTTP/2**.

## Por que isso existe

Com microsserviços, um único clique pode virar dezenas de chamadas internas. Em REST com JSON, cada chamada envia texto verboso, os nomes dos campos se repetem em toda mensagem e cada time escreve o próprio cliente HTTP, muitas vezes com o contrato só na documentação (que fica desatualizada). O Google usava há anos um sistema interno chamado Stubby para resolver isso e, em 2015, abriu uma versão dele: o gRPC.

## Analogia

REST é mandar uma **carta escrita à mão**: qualquer um lê, mas é longa e cada pessoa escreve de um jeito. gRPC é preencher um **formulário padronizado** com campos numerados: os dois lados sabem de antemão o que vai em cada campo, então dá para mandar só os números e os valores, bem mais rápido de ler e escrever. A desvantagem é que, sem o modelo do formulário (o `.proto`), ninguém entende o papel.

## Como funciona

1. **Contrato primeiro.** Você escreve um arquivo `.proto` com os serviços e as mensagens:

```proto
syntax = "proto3";

service Pedidos {
  rpc Buscar (BuscarPedido) returns (Pedido);
  rpc Acompanhar (BuscarPedido) returns (stream StatusPedido);
}

message BuscarPedido {
  string id = 1;
}

message Pedido {
  string id = 1;
  int64 total_centavos = 2;
  repeated string itens = 3;
}

message StatusPedido {
  string etapa = 1;   // "pago", "enviado", "entregue"
}
```

2. **Geração de código.** O compilador `protoc` gera, a partir do `.proto`, um **stub** (cliente) e uma interface de servidor em várias linguagens. O serviço em Go e o cliente em Java usam o mesmo contrato, e erro de tipo aparece na compilação, não em produção.
3. **Serialização binária.** A mensagem vai em **Protocol Buffers**: no fio vão o **número do campo** e o valor, não o nome. A mensagem fica bem menor que o JSON equivalente e é mais rápida de ler e escrever.
4. **Transporte em HTTP/2.** Uma conexão TCP carrega **várias chamadas ao mesmo tempo** (multiplexação), com cabeçalhos comprimidos.
5. **Quatro tipos de chamada:**
   - **Unária**: uma pergunta, uma resposta (como um GET).
   - **Streaming do servidor**: uma pergunta, várias respostas (`Acompanhar` acima envia cada mudança de status).
   - **Streaming do cliente**: o cliente envia muitas mensagens (upload de leituras de sensor) e recebe uma resposta.
   - **Bidirecional**: os dois lados mandam mensagens quando quiserem (chat, jogo).
6. **Extras embutidos.** Cada chamada leva um **deadline** (prazo máximo), que se propaga para as chamadas seguintes; há **cancelamento**, **metadados** (como cabeçalhos, para token de autenticação) e **códigos de status** próprios (`NOT_FOUND`, `DEADLINE_EXCEEDED`, `UNAVAILABLE`).

Um desenho comum: o navegador e o app falam **REST/JSON** com o **API Gateway**, e o gateway e os serviços internos falam **gRPC** entre si.

## Trade-offs

- **Navegador.** O navegador não controla o HTTP/2 no nível que o gRPC precisa. É preciso o **gRPC-Web** com um proxy (como o Envoy) ou um gateway que traduza para REST. Para API pública, REST continua mais simples.
- **Legibilidade.** Binário não se lê no `curl` nem no DevTools. Você depende de ferramentas como `grpcurl`, Postman ou do reflection do servidor.
- **Evolução do contrato.** Adicionar campos novos é seguro (clientes antigos ignoram). **Nunca reutilize o número** de um campo apagado: marque-o como `reserved`. Renomear campo é seguro; mudar o tipo não é.
- **Load balancer.** A conexão HTTP/2 fica aberta muito tempo, então um balanceador de camada 4 (por conexão) manda tudo para o mesmo servidor. Use balanceamento por **requisição** (camada 7, como Envoy) ou balanceamento no próprio cliente.
- **Cache.** Por ser `POST` e binário, as chamadas não aproveitam o cache HTTP de CDNs e navegadores como um `GET` em REST.
- **Acoplamento.** O contrato compartilhado precisa de um lugar central (um repositório de `.proto`) e de cuidado com versões.

| | REST + JSON | gRPC + Protobuf |
|---|---|---|
| Contrato | Opcional (OpenAPI) | Obrigatório (`.proto`) |
| Formato | Texto, legível | Binário, compacto |
| Transporte | HTTP/1.1 ou 2 | HTTP/2 |
| Streaming | Limitado (SSE, WebSocket à parte) | Nativo, nos dois sentidos |
| Navegador | Direto | Precisa de gRPC-Web ou gateway |
| Melhor uso | API pública | Serviço com serviço |

## Na entrevista

Quando o desenho tiver vários serviços internos, diga algo como: "Para fora, exponho **REST** no API Gateway, porque é simples para os clientes e aproveita cache. Entre os serviços uso **gRPC**: contrato tipado no `.proto`, mensagens menores, HTTP/2 com multiplexação e **deadlines** que se propagam, o que evita chamadas penduradas em cascata". Se o problema tiver atualização contínua (rastrear entrega, cotações), lembre que o **streaming do servidor** do gRPC resolve isso entre serviços.

## Pratique

1. Escreva um `.proto` para um serviço de `Usuarios` com `Criar`, `Buscar` e `Listar` (este último com streaming do servidor).
2. Você precisa remover o campo `telefone = 4` de uma mensagem. Como faz isso sem quebrar clientes antigos? (Dica: `reserved 4;`.)
3. Um serviço A chama B, que chama C. O usuário desistiu depois de 2 segundos. Como deadlines e cancelamento evitam que B e C continuem trabalhando à toa?
4. Desenhe um sistema de entrega de comida e marque em cada seta se ela usa REST, gRPC ou WebSocket, justificando.
