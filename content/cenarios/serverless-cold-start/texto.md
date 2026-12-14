---
title: Serverless, cold start e limite de cópias
summary: Uma API feita com funções (Lambda / Azure Functions). Veja as cópias ligarem, a demora da primeira vez e os pedidos recusados quando passa do limite.
---

Numa **função serverless** você não liga servidor nenhum. Quando chega um pedido, a nuvem liga uma **cópia** da função, roda e depois de um tempo parada ela é desligada. Você paga **só pelo tempo que rodou**.

Duas coisas pegam muita gente de surpresa:

- **Cold start**: ligar uma cópia nova demora (aqui, 800 ms). O primeiro pedido que cai nela espera.
- **Limite de cópias ao mesmo tempo** (concorrência): passou do limite, o pedido é **recusado** (na AWS, erro 429 "throttling").

Quantas cópias você precisa? Uma conta simples: **pedidos por segundo × segundos que cada um leva**. 200 pedidos/s × 0,08 s = **16 cópias**. Nas rajadas o tráfego vai a 4×: 800 × 0,08 = **64 cópias**, mas o limite é 20.

### Experimente

1. Aperte **Rodar**. Veja a latência pular nas rajadas (cold start) e aparecer erro vermelho (limite de 20 cópias).
2. Clique na **Função** e suba o **limite de cópias** para 80. Os erros somem. Repare no painel de custo: continua barato.
3. Agora reduza o **tempo de cada execução** para 20 ms (código mais rápido). Você precisa de 4× menos cópias. Código mais rápido = mais barato no serverless.
4. Coloque o tráfego em 3000 pedidos/s sem rajadas e compare o custo com o cenário de servidor comum. Com tráfego alto e constante, servidor costuma sair mais barato.

### Na vida real

- AWS Lambda: limite padrão de **1000** execuções simultâneas por conta e região (pode pedir aumento).
- Para evitar cold start existe **provisioned concurrency** (AWS) e **plano Premium** (Azure): você paga para deixar cópias quentes.
- Funções têm tempo máximo de execução (Lambda: 15 minutos). Trabalho longo vai para um worker.
