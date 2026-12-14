---
title: Shards e skew
summary: Três bancos dividem os dados. Some a capacidade deles e parece sobrar, até uma chave ficar popular.
---

900 requisições por segundo passam por um **roteador de shards** até três bancos de 400 cada: 1.200 no total.

### Experimente

1. Aperte **▶ Play**. Divisão igual, 300 por shard, tudo verde.
2. Clique no **roteador** e aumente o **Skew** para 50%. O Shard 1 passa a receber 600 por segundo e aparecem erros, enquanto os Shards 2 e 3 ficam meio ociosos. A capacidade total não mudou; a **distribuição** mudou.
3. Aumente o tráfego dos usuários para 1.500 com skew em 0: os três shards dividem o problema igualmente e chegam ao limite juntos.
4. Com skew em 50% e tráfego em 900, dá para consertar sem mexer no roteador? Aumente a capacidade do Shard 1, que é o que uma máquina maior para o shard quente significa.

### Na vida real

- Adicionar shards só ajuda se a carga **se espalha**. Um usuário famoso, "hoje" como chave ou um produto popular concentra o tráfego.
- Soluções: uma chave melhor (mais valores distintos), adicionar um sufixo aleatório para espalhar uma chave quente, cachear a chave quente, ou movê-la para um shard próprio e maior.
