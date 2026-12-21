---
title: Armazenamento de objetos e CDN
resumo: Como enviar uma foto direto para o armazenamento e entregar cópias perto de quem vai abrir a imagem.
videos: blob-e-cdn
pratica: cdn-imagens
quiz:
  - pergunta: "Para que serve uma URL assinada de envio?"
    opcoes: ["Diminuir a resolução da foto", "Permitir uma operação específica por tempo limitado", "Guardar a senha do usuário", "Apagar todas as cópias antigas"]
    certa: 1
    porque: "A API autoriza o envio para um destino sem entregar ao app as credenciais permanentes do armazenamento."
  - pergunta: "A CDN atende 90% de 3.000 leituras por segundo com cópias locais. Quantas chegam à origem no exemplo?"
    opcoes: ["2.700", "30", "300", "3.000"]
    certa: 2
    porque: "Sobram 10% das leituras. Cada uma dessas 300 buscas precisa ir à origem."
  - pergunta: "A capa antiga ainda vale por uma hora no cache. Como publicar uma nova agora?"
    opcoes: ["Aumentar o prazo da antiga", "Reiniciar o banco", "Trocar o nome do autor", "Publicar com outro nome e atualizar o link"]
    certa: 3
    porque: "Uma URL nova identifica outra imagem. A página atualizada passa a pedir essa versão."
---

## Em uma frase

O **armazenamento de objetos** guarda os arquivos e a **CDN** entrega cópias perto de quem vai usá-los.

## Por que isso existe

Uma confeiteira cadastra a foto de um bolo no seu app. A imagem tem 4 MB. No dia seguinte, dez mil pessoas abrem a página da loja. Se cada pessoa baixar a foto inteira uma vez, são 40 GB de dados transferidos só para mostrar aquele bolo.

Se tudo passar pelo servidor que recebe as encomendas, ele vai gastar parte da capacidade de rede entregando a mesma imagem. E quem mora longe desse servidor vai esperar mais para ver o cardápio. Dá para separar o trabalho de vender do trabalho de entregar arquivos.

## Analogia

Pense em uma editora que guarda a versão original de um livro. Quando uma livraria do seu bairro recebe o primeiro pedido, pede exemplares à editora. Os próximos leitores podem levar um exemplar na hora.

Se a autora corrigir uma receita, as cópias da primeira edição continuam na prateleira. Dar um número à nova edição ajuda o leitor a pedir a versão certa.

## Como funciona

Um **objeto** é um arquivo acompanhado de informações como o tipo do conteúdo. O arquivo pode ser uma foto, um vídeo ou um PDF. Você também vai ouvir o nome **blob** para esse bloco de dados.

Os objetos ficam em um recipiente chamado **bucket**. Cada um tem uma chave, como `loja-8/bolo-v1.jpg`. No banco da loja, a linha do produto guarda essa chave junto com o nome e o preço.

Para enviar a foto, o app pode usar uma **URL assinada** (presigned URL).

1. A confeiteira escolhe a foto. O app pede permissão à API para enviar uma imagem daquela loja.
2. A API confere quem pode editar o cardápio. Escolhe uma chave nova e gera um link que permite enviar o arquivo para aquela chave por cinco minutos.
3. O app envia a imagem direto para o bucket. A API verifica o arquivo recebido antes de publicar a referência no cardápio.

Quem tiver o link pode usá-lo enquanto ele valer. Por isso o prazo é curto e a permissão fica restrita à operação necessária.

Na hora de abrir a foto, entra a **CDN**, uma rede de servidores espalhados por vários lugares.

```
[Celular] --> [CDN] -- se faltar a foto --> [Bucket de fotos]
```

Quando a CDN já tem uma cópia válida, acontece um **hit**. Quando precisa buscar a foto na origem, acontece um **miss**. Guardar uma cópia para aproveitar depois é fazer **cache**.

## Trade-offs: por quanto tempo guardar a cópia?

Para uma foto pública, o servidor pode mandar o cabeçalho HTTP `Cache-Control: public, max-age=3600`. Isso permite que caches compartilhados guardem a resposta e a tratem como atual por uma hora.

| Escolha | Vantagem | Cuidado |
|---|---|---|
| Prazo curto | Uma troca aparece mais cedo | A origem recebe mais consultas |
| Prazo longo | Muitas visitas aproveitam a cópia | O mesmo link pode mostrar a foto antiga |

Se a foto mudar, publique `bolo-v2.jpg` e troque o link no cardápio. Para um documento particular, evite a regra pública da foto. Confira a permissão de leitura e use `Cache-Control: no-store` quando a resposta não deve ser armazenada em cache.

## Aprofunde: enviar arquivos grandes sem passar pelo servidor

Mandar um vídeo de 2 GB no corpo de uma requisição para a sua API não funciona: esbarra no limite de tamanho (erro `413`), em timeouts (`408`, `504`), na sobrecarga do servidor e, se for em base64, num aumento de cerca de 33% no tamanho. E se a conexão cair aos 99%, recomeça do zero.

**O desenho que se repete em Google Drive e YouTube:**

1. O cliente envia à API **só os metadados** (nome, tamanho, tipo). A API cria o registro com status `pending` e pede ao armazenamento de objetos uma **URL pré-assinada por parte** (*multipart upload*).
2. O cliente divide o arquivo em partes (algo como 5 a 10 MB) e envia **cada parte direto ao S3**, sem passar pelo seu servidor.
3. Se a conexão cair, uma consulta de partes já recebidas (`list parts`) mostra o que falta, e o envio **continua de onde parou**.
4. Ao terminar, o armazenamento avisa (evento), e uma função atualiza o registro para `completed`.
5. Para baixar, a API gera uma **URL pré-assinada de leitura, com validade**. O endereço real do arquivo nunca é exposto.

**Vídeo:** depois do upload, uma etapa de **transcodificação** gera versões em várias resoluções, divididas em segmentos curtos (2 a 6 segundos), mais um **manifesto** que lista tudo. O player lê o manifesto, mede a banda e **troca de resolução a cada segmento** (*streaming adaptativo*, em formatos como DASH ou HLS). A **CDN** guarda manifesto e segmentos para o S3 não ser acessado a cada visualização.

**Contas rápidas** (cálculo de guardanapo): 20 milhões de usuários com 15 GB cada são cerca de 300 PB. 3 milhões de uploads por dia são cerca de 35 escritas por segundo no banco, o que um PostgreSQL comum aguenta sem esforço. O arquivo mora no armazenamento de objetos; o **banco guarda só os metadados** e o link.

## Na entrevista

Desenhe o envio e a leitura separadamente. Explique quem autoriza cada operação. Depois faça a conta de quantas leituras chegam ao bucket. Se cada pessoa abrir um arquivo diferente uma única vez, quanto a CDN vai conseguir reaproveitar?

## Pratique

Abra **Fotos com CDN e armazenamento de objetos**.

1. Aperte **Rodar**. Com a **Taxa de acerto** em 0%, compare as 3.000 leituras por segundo com a capacidade do **Bucket de fotos**.
2. Na **CDN**, suba a taxa para 90%. Confira se chegam 300 leituras por segundo ao bucket e observe a latência.
3. Reduza para 50%. Antes de olhar o painel, calcule se o bucket de 2.000 leituras por segundo vai dar conta.
