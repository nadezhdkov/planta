---
title: Tempo real (polling e WebSocket)
resumo: Como avisar o outro jogador que é a vez dele — o exemplo do xadrez online.
videos: tempo-real
quiz:
  - pergunta: No xadrez online, o jogador 2 pergunta ao servidor a cada 5 segundos "já é minha vez?". Como se chama isso?
    opcoes: [WebSocket, Polling, Cache, Sharding]
    certa: 1
    porque: Polling é perguntar de tempos em tempos. É simples e funciona, mas gasta pedidos e tem atraso.
  - pergunta: Por que o servidor também precisa bloquear jogadas fora da vez, mesmo que o app já bloqueie?
    opcoes: [Para deixar mais lento, Porque o cliente pode ser modificado e mandar jogadas mesmo assim, Porque o banco pede, Não precisa]
    certa: 1
    porque: Nunca confie no cliente. A regra "é a sua vez?" mora no servidor.
  - pergunta: Um chat com 1 milhão de pessoas conectadas, mensagens precisam chegar em menos de 1 segundo. Qual técnica?
    opcoes: [Polling a cada 30 s, WebSocket, E-mail, Recarregar a página]
    certa: 1
    porque: WebSocket mantém uma conexão aberta e o servidor empurra a mensagem na hora.
---

## Em uma frase

Quando o servidor precisa **avisar** o cliente, você escolhe entre o cliente **perguntar de vez em quando** (polling) ou manter **uma conexão aberta** (WebSocket / SSE).

## Por que isso existe

HTTP normal é: cliente pergunta, servidor responde. O servidor **não consegue** começar a conversa. Mas muitos sistemas precisam disso: chat, notificações, placar ao vivo, o jogador 2 descobrir que o jogador 1 já jogou.

## Analogia

- **Polling**: a criança no carro perguntando "já chegamos?" a cada minuto.
- **Long polling**: pergunta uma vez e o motorista só responde quando chegar (ou depois de um tempo, aí pergunta de novo).
- **WebSocket**: uma ligação telefônica aberta; qualquer um fala a qualquer hora.
- **SSE** (Server-Sent Events): um rádio; o servidor fala, o cliente só escuta.

## Como funciona — o xadrez online

O exemplo vem do vídeo do Augusto Galego: dois jogadores, um servidor. Regras:

1. Na vez do jogador 1, só ele pode jogar.
2. Quando ele joga, o jogador 2 precisa **ficar sabendo** e passa a ser a vez dele.
3. O servidor **recusa** jogada de quem não está na vez (mesmo que o app tente).

```
Jogador 1 --POST /partidas/7/jogadas {e2e4}--> [Servidor] --grava--> [Banco]
                                                   |
Jogador 2 <-------- "o adversário jogou e2e4" ------+   (como chega? escolha abaixo)
```

| Técnica | Como o jogador 2 fica sabendo | Atraso | Custo |
|---|---|---|---|
| Polling (a cada 5 s) | `GET /partidas/7` repetido | até 5 s | muitos pedidos vazios |
| Long polling | `GET` que fica pendurado até ter novidade | baixo | conexões presas |
| SSE | servidor manda eventos numa conexão aberta | baixo | só servidor → cliente |
| WebSocket | conexão aberta dos dois lados | muito baixo | servidor guarda conexões |

**Para xadrez, polling funciona.** O vídeo diz isso: um júnior que propõe polling e explica o atraso está raciocinando certo. Se o entrevistador pedir menos atraso, você sobe para WebSocket.

## Trade-offs

- **Polling**: simples, funciona em qualquer lugar, mas gasta (1 milhão de usuários × 1 pedido a cada 5 s = 200 mil pedidos/s, quase todos dizendo "nada novo").
- **WebSocket**: tempo real de verdade, mas cada conexão aberta ocupa memória no servidor, e se você tem vários servidores precisa descobrir **em qual deles** o jogador 2 está conectado (normalmente com um pub/sub, como Redis).
- **Fonte da verdade**: a jogada é gravada no banco **antes** de avisar o outro. Se o aviso se perder, o jogador 2 recarrega e vê o estado certo.

## Na entrevista

Diga a solução mais simples que resolve, **com o atraso dela**, e mostre que conhece a próxima: "Começo com polling a cada 2 s porque são só 2 jogadores; se precisar de tempo real, troco por WebSocket e uso Redis pub/sub para achar o servidor do adversário."

## Pratique

Na página **Desenhar**, faça o xadrez online: dois jogadores, servidor, banco. Escreva os endpoints (`POST /partidas`, `POST /partidas/{id}/jogadas`, `GET /partidas/{id}`) e marque onde fica a regra "é a sua vez?". Depois faça uma segunda versão com WebSocket.
