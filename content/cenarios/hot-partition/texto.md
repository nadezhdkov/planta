---
title: Partição quente
summary: Os dados estão divididos em quatro shards, mas uma chave recebe 40% do tráfego e o shard dela derrete.
---

Os dados estão divididos (**shardeados**) entre quatro bancos pela chave: cada usuário, produto ou post mora num shard, escolhido pelo hash do id. Juntos eles aguentam 2.000 requisições por segundo; os usuários mandam 1.600. No papel, 80% cada.

Mas o tráfego não é igual. Uma chave, digamos o perfil de uma celebridade ou um produto em promoção, recebe **40% de todas as requisições**, e toda requisição dessa chave vai para o mesmo shard.

### Experimente

1. Aperte **▶ Rodar**. O Shard 1 está vermelho; os outros estão tranquilos em uns 50%.
2. Clique em **Banco de dados** na paleta e ligue o roteador nele: um quinto shard. Ajuda? Quase nada: a chave quente continua morando no Shard 1.
3. Clique no **Shard router** e ligue **Dividir a chave quente**. Em sistemas reais isso significa gravar a chave quente como várias sub-chaves (`post:42#1` … `post:42#4`) e ler de qualquer uma, ou colocar um cache na frente para as leituras. Agora a carga fica igual de novo.

### A ideia

Sharding só escala se as chaves se espalham **por igual**. Procure as chaves quentes nos seus dados (clientes grandes, posts virais, "hoje" numa chave baseada em data) antes de escolher a chave de shard.
