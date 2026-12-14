---
title: Fotos com CDN e armazenamento de objetos
summary: Um app de fotos. As imagens ficam num bucket (S3 / Blob Storage) e a CDN guarda cópias perto dos usuários.
---

As fotos de um app ficam num **armazenamento de objetos** (Amazon S3, Azure Blob Storage). Ele guarda qualquer quantidade de arquivo, mas cada leitura demora um pouco e o bucket tem um limite de leituras por segundo.

A **CDN** (CloudFront, Front Door) tem servidores no mundo todo. Quando alguém pede uma foto, a CDN confere se já tem uma cópia (**hit**). Se não tem (**miss**), busca no bucket uma vez e guarda.

Neste cenário a CDN começa com **0% de acerto**: tudo vai para o bucket, que só aguenta 2000 leituras/s, e o tráfego é 3000/s.

### Experimente

1. Aperte **Rodar**: o bucket fica vermelho e a latência sobe.
2. Clique na **CDN** e suba a taxa de acerto para **90%**. Agora só 300 pedidos/s chegam no bucket e a latência cai para perto de 15 ms.
3. Olhe o painel de custo. Quem manda os dados para a internet paga a transferência: sem CDN é o bucket, com CDN é a CDN (e o caminho bucket → CDN é grátis). O total fica **parecido**. O ganho da CDN não é preço: é **velocidade** para o usuário e **tirar carga** do bucket.

### Na vida real

- Arquivos que mudam usam um nome novo (ex.: `foto-v2.jpg`) em vez de "apagar o cache" da CDN.
- **Cache hit ratio** é uma métrica que o time acompanha: abaixo de ~80% algo está errado (cabeçalhos de cache, URLs com parâmetros aleatórios).
