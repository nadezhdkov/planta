---
title: Filas absorvem picos
summary: O tráfego vem em rajadas; uma fila deixa o banco trabalhar num ritmo constante.
---

Os usuários mandam pedidos em **rajadas**: a cada 10 segundos, por 2 segundos o tráfego vai a 4× (1.200 por segundo) e depois acalma. O banco aguenta 500 por segundo.

A API não grava direto no banco. Ela coloca cada pedido numa **fila** e responde o usuário na hora. Um **worker** pega os pedidos da fila num ritmo constante de 450 por segundo.

### Experimente

1. Aperte **▶ Rodar**. Durante uma rajada a fila cresce; depois o worker esvazia. O banco nunca passa do limite e os usuários recebem resposta rápida.
2. Agora tire a fila: selecione a ligação **API → Fila** e aperte Delete, depois ligue a **API** direto no **Banco**. Rode de novo. Toda rajada sobrecarrega o banco.
3. Coloque a fila de volta e baixe o worker para 200. A fila nunca esvazia: na média, chega trabalho mais rápido do que ele é feito. Filas absorvem *picos*, não uma falta *permanente* de capacidade.

### Trade-off

Com fila, o trabalho acontece *depois*. Tudo bem para mandar e-mail ou processar pedidos; não serve para mostrar o saldo do usuário agora.
