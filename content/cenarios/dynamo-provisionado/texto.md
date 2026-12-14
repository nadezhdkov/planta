---
title: NoSQL provisionado ou sob demanda?
summary: Uma tabela DynamoDB / Cosmos DB com capacidade fixa recebe rajadas. Compare pagar capacidade fixa com pagar por pedido.
---

Bancos NoSQL gerenciados (DynamoDB, Cosmos DB) têm dois jeitos de cobrar:

- **Provisionado**: você reserva uma capacidade (por exemplo 1000 leituras/s) e paga por ela **o mês inteiro**, usando ou não. Passou disso, os pedidos são recusados.
- **Sob demanda**: a tabela cresce sozinha e você paga **por pedido**. Mais simples, mas cada pedido custa mais.

O tráfego normal aqui é 800/s, com rajadas de 3200/s.

### Experimente

1. Aperte **Rodar**. Nas rajadas a tabela recusa pedidos.
2. Ligue **Sob demanda** na tabela. Os erros somem. Compare o custo no painel.
3. Desligue e tente o provisionado com capacidade 3500. Também funciona, mas você paga as 3500 o tempo todo, mesmo quando o tráfego está em 800.
4. Pergunta para pensar: se o tráfego fosse sempre 800 e nunca tivesse rajada, qual sairia mais barato?

### Na vida real

- Muita gente começa em **sob demanda** e passa para provisionado (com auto scaling) quando o tráfego fica previsível.
- Em NoSQL a **chave** decide tudo: se quase todo mundo usa a mesma chave, ela vira uma partição quente, mesmo com capacidade sobrando.
