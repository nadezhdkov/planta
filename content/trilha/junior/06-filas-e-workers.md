---
title: Filas e workers
resumo: Responder o usuário agora e fazer o trabalho pesado depois, no ritmo que o sistema aguenta.
videos: filas-e-workers
pratica: queue-smoothing
quiz:
  - pergunta: Depois do cadastro, o sistema manda um e-mail de boas-vindas que leva 3 segundos. Qual o melhor desenho?
    opcoes: [O usuário espera os 3 segundos na tela de cadastro, A API coloca uma mensagem numa fila e um worker manda o e-mail, Não mandar e-mail, Mandar o e-mail pelo navegador]
    certa: 1
    porque: O usuário não precisa esperar o e-mail sair. A fila deixa a resposta rápida e o worker faz o resto.
  - pergunta: Um worker processou a mensagem, mas caiu antes de avisar a fila. A fila entrega a mesma mensagem de novo. Como evitar mandar o e-mail duas vezes?
    opcoes: [Desligar a fila, Tornar o processamento idempotente (anotar o que já foi feito e pular repetidos), Aumentar a fila, Usar UDP]
    certa: 1
    porque: Filas normalmente entregam "pelo menos uma vez". O worker precisa aguentar repetição — isso é idempotência.
  - pergunta: A fila está crescendo sem parar durante o dia todo. O que isso indica?
    opcoes: [Está tudo bem, Os workers processam mais devagar do que as mensagens chegam, A fila é pequena demais, O banco é rápido demais]
    certa: 1
    porque: Se entra mais do que sai, a fila cresce para sempre. Precisa de mais workers (ou workers mais rápidos).
---

## Em uma frase

A **fila** guarda tarefas para depois; o **worker** pega uma por uma e faz o trabalho, sem o usuário ficar esperando.

## Por que isso existe

Muita coisa não precisa acontecer **durante** o pedido do usuário: mandar e-mail, gerar PDF, redimensionar foto, emitir nota fiscal. Se a API fizer tudo na hora:

- o usuário espera mais;
- um pico de pedidos derruba quem faz o trabalho pesado;
- se o serviço de e-mail cair, o cadastro inteiro falha.

Com uma fila, a API só anota "tem trabalho" e responde. O trabalho acontece logo depois, no ritmo que o sistema aguenta.

## Analogia

O **espeto de comandas** da lanchonete. O caixa anota o pedido, pendura no espeto e já atende o próximo cliente. A cozinha pega as comandas na ordem e prepara. Se chegam 30 pedidos de uma vez, o espeto enche, mas o caixa não trava e a cozinha não pega fogo.

## Como funciona

```
[Usuário] -> [API] --mensagem--> [ Fila ] --> [Worker] -> [Serviço de e-mail]
              |                                    |
              +-- responde "ok!" na hora           +-- confirma (ack) quando terminou
```

1. A API grava a mensagem na fila: `{ "tipo": "boas-vindas", "usuario": 42 }`.
2. A fila guarda até alguém pegar.
3. O worker pega, faz o trabalho e **confirma** (ack). Só então a mensagem sai da fila.
4. Se o worker cair antes de confirmar, a mensagem volta para a fila e outro worker tenta.

Produtos de fila: **Amazon SQS**, **Azure Queue Storage / Service Bus**, **RabbitMQ**. Kafka é parecido, mas é outro bicho (nível Sênior).

### Palavras que você vai ouvir

- **Assíncrono**: o pedido termina antes do trabalho.
- **Pelo menos uma vez** (at-least-once): a mesma mensagem pode chegar duas vezes. O worker precisa ser **idempotente**.
- **DLQ** (dead letter queue): fila para onde vão as mensagens que falharam muitas vezes, para alguém olhar.
- **Backlog**: quantas mensagens estão esperando.

## Trade-offs

| Ganha | Paga |
|---|---|
| Resposta rápida para o usuário | O resultado não sai na hora |
| Aguenta picos (a fila absorve) | Mais uma peça para cuidar |
| Se o worker cair, nada se perde | Mensagens podem repetir (precisa idempotência) |
| Escala os workers separado da API | Depurar fica mais difícil (o erro aparece depois) |

**Quando NÃO usar**: quando o usuário precisa do resultado agora (ex.: "o login deu certo?"). Fila é para trabalho que pode esperar segundos ou minutos.

## Na entrevista

Sempre que ouvir "processar", "enviar", "gerar", "notificar" ou "pico de tráfego", pense: **isso precisa ser na hora?** Se não, desenhe fila + worker e diga por quê. Exemplo: "o upload responde logo e coloca a foto numa fila; workers geram as miniaturas".

## Pratique

No simulador, cenário **queue-smoothing**:

1. Rode e observe a fila crescer nas rajadas e esvaziar depois, sem o banco ficar vermelho.
2. Diminua a **capacidade** do worker para 250. Agora entra mais do que sai: veja a fila crescer até lotar.
3. Apague a fila e ligue a API direto no worker. O que acontece nas rajadas?
