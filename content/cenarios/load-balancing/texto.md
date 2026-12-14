---
title: Balanceamento e falha
summary: Dois servidores dividem a carga até um deles cair.
---

Chegam 1.500 requisições por segundo. Cada servidor aguenta 1.000, então dois servidores ficam em 75%. Tranquilo.

### Experimente

1. Aperte **▶ Rodar**. Tudo verde.
2. Clique em **API 1** e ligue **Fora do ar** (o servidor caiu). O balanceador manda tudo para a API 2: 1.500 requisições para um servidor que aguenta 1.000. Ele fica vermelho e as requisições falham.
3. Desligue o **Health check** do balanceador, com a API 1 ainda fora. Agora metade das requisições vai para um servidor morto.
4. Resolva: arraste um novo **Servidor de aplicação** da paleta, ligue o balanceador nele e ele no banco. Com três servidores, perder um ainda deixa 2.000 de capacidade.

### A ideia

Planeje capacidade **N+1**: servidores suficientes para sobreviver à perda de um. E é o health check que faz o balanceador perceber que um servidor sumiu.
