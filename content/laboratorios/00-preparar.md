---
title: Preparar o computador
resumo: Ligar a "nuvem de mentira" no seu PC, de graça e sem conta em lugar nenhum.
---

Nos laboratórios você usa os **mesmos comandos** da AWS e do Azure de verdade, mas apontando para imitações que rodam no seu computador:

| Imitação | Imita | Endereço | Custo |
|---|---|---|---|
| **moto** | AWS (S3, SQS, DynamoDB, Lambda e outros) | `http://localhost:5000` | grátis, open source, sem conta |
| **Azurite** | Azure Storage (Blob, Queue, Table) | portas 10000 a 10002 | grátis, da própria Microsoft |
| **LocalStack** (opcional) | AWS, mais completo | `http://localhost:4566` | pede uma conta grátis (veja o laboratório 06) |

## Do que você precisa

- **Docker** funcionando (`docker run hello-world` deve dar certo).
- Um terminal aberto na pasta do projeto `planta`.

Você **não** precisa instalar a AWS CLI nem a Azure CLI: os scripts `labs/aws` e `labs/az` rodam as ferramentas oficiais dentro do Docker.

## Passo a passo

1. Ligue as imitações:

   ```bash
   docker compose up -d moto azurite
   ```

2. Confira se o moto respondeu (deve mostrar uma lista vazia, sem erro):

   ```bash
   ./labs/aws s3 ls
   ```

   A primeira vez demora porque o Docker baixa a imagem da AWS CLI.

3. Confira o Azurite:

   ```bash
   ./labs/az storage container list
   ```

   Deve devolver `[]`.

## Coisas para saber

- As chaves de acesso nos scripts são **falsas de propósito** (`test` / a chave pública de desenvolvimento do Azurite). Nada aqui encosta numa conta de verdade, então nada é cobrado.
- O moto guarda tudo **na memória**: se ele reiniciar, o que você criou some. Isso é bom para treinar: dá para recomeçar do zero com `docker compose restart moto`.
- Para desligar tudo: `docker compose down`.
