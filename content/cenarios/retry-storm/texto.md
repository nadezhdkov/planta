---
title: Tempestade de retentativas
summary: Um pico de tráfego de dois segundos causa uma queda que nunca acaba, porque todos os clientes tentam de novo.
---

Os usuários mandam 800 requisições por segundo para uma API que aguenta 1.000. Folga de sobra. Cada cliente **desiste depois de 1 segundo** e **tenta de novo até 3 vezes**. Parece razoável.

### Experimente

1. Aperte **▶ Rodar** e espere alguns segundos. Tudo verde.
2. Aperte **Pico** na barra de cima: por 2 segundos, o tráfego vai a 2,5× (saiu uma notificação push).
3. Observe. O pico passou, mas os erros não param. Durante o pico as requisições esperaram mais de 1 segundo, então os clientes tentaram de novo; cada requisição que falhou voltou como até 3 retentativas, e a API agora recebe bem mais que 1.000 por segundo. As requisições esperam na fila mais de 1 segundo, os clientes desistem **mesmo com a API ainda trabalhando nelas** e tentam de novo. A API fica ocupada com trabalho que ninguém está esperando. Isso é uma *falha metaestável*: o gatilho sumiu, a queda continua.
4. Aperte **↺ Recomeçar**. Clique em **Usuários**, ligue **Backoff com jitter** e dê outro pico. Agora as retentativas esperam mais a cada vez e ficam espalhadas. Ele se recupera? Aqui não: o backoff espalha as retentativas, mas ainda são até 4 tentativas por requisição.
5. Desligue o backoff e ligue o **Orçamento de retentativas**: as retentativas podem ser no máximo 10% do tráfego. Dê outro pico.
6. Ou resolva no servidor: desligue o orçamento e, na **API**, coloque **Descarte de carga** em 500 ms. A API recusa trabalho que esperaria mais de meio segundo, falhando rápido em vez de responder tarde demais.

### Na vida real

- Use **backoff exponencial com jitter** *e* um **orçamento de retentativas** (ou um *circuit breaker*) nos clientes.
- Tente de novo em **uma camada** só. Três camadas tentando 3 vezes cada transformam uma requisição em 64.
- Servidores devem **descartar carga**: recusar rápido é mais gentil do que responder depois que quem pediu já foi embora.
