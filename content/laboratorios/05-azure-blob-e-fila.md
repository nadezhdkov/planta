---
title: "Azure: Blob Storage e Queue Storage no Azurite"
resumo: Os mesmos conceitos do S3 e do SQS, com os nomes e comandos do Azure.
licao: pleno/05-blob-e-cdn
---

**Ideia**: as nuvens têm produtos parecidos com nomes diferentes. Se você entendeu S3 e SQS, já entende Blob Storage e Queue Storage.

| AWS | Azure | Ideia |
|---|---|---|
| S3 bucket | Storage account + **container** | Lugar onde ficam os arquivos |
| Objeto | **Blob** | Um arquivo |
| Presigned URL | **SAS token** | Link temporário com permissão |
| SQS | **Queue Storage** (simples) ou **Service Bus** (completo) | Fila |

## Passo a passo — arquivos

```bash
echo "foto de teste" > foto.txt
./labs/az storage container create --name fotos
./labs/az storage blob upload --container-name fotos --name usuarios/42/foto.txt --file foto.txt
./labs/az storage blob list --container-name fotos --query "[].name"
```

## Passo a passo — fila

```bash
./labs/az storage queue create --name pedidos
./labs/az storage message put --queue-name pedidos --content '{"pedido": 7}'
./labs/az storage message get --queue-name pedidos
```

Assim como no SQS, a mensagem que você pegou fica **invisível** por um tempo e volta se não for apagada (`az storage message delete`).

## Por que isso importa no System Design

Na entrevista você pode falar em termos genéricos ("armazenamento de objetos", "fila"). Se a empresa usa Azure, dizer **Blob Storage** e **Service Bus** mostra que você conhece o ecossistema. A aba **Nuvem** tem a tabela completa de tradução.
