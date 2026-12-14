---
title: "DynamoDB: o banco do encurtador de URL"
resumo: Uma tabela por chave, leitura em milissegundos, e como impedir que dois links ganhem o mesmo código.
licao: pleno/04-sql-vs-nosql
---

**Ideia**: num encurtador, toda leitura é "me dá a URL do código X". Isso é exatamente o que um banco **chave-valor** faz bem. Na AWS: **DynamoDB**. No Azure: **Cosmos DB**.

## Passo a passo

1. Crie a tabela. Só precisa dizer qual é a **chave** (`codigo`, do tipo texto `S`). O modo `PAY_PER_REQUEST` é o "sob demanda" que você viu no simulador:

   ```bash
   ./labs/aws dynamodb create-table --table-name links \
     --attribute-definitions AttributeName=codigo,AttributeType=S \
     --key-schema AttributeName=codigo,KeyType=HASH \
     --billing-mode PAY_PER_REQUEST
   ```

2. Grave um link:

   ```bash
   ./labs/aws dynamodb put-item --table-name links \
     --item '{"codigo": {"S": "aB3x9"}, "url": {"S": "https://exemplo.com"}}'
   ```

3. Leia pelo código:

   ```bash
   ./labs/aws dynamodb get-item --table-name links --key '{"codigo": {"S": "aB3x9"}}'
   ```

4. Agora o problema: outro usuário gerou, por azar, o **mesmo código**. Um `put-item` normal **sobrescreve** o link do primeiro usuário sem avisar. Grave com uma **condição** — "só grave se esse código ainda não existir":

   ```bash
   ./labs/aws dynamodb put-item --table-name links \
     --item '{"codigo": {"S": "aB3x9"}, "url": {"S": "https://outro-site.com"}}' \
     --condition-expression "attribute_not_exists(codigo)"
   ```

   Resultado: `ConditionalCheckFailedException`. O banco recusou. Seu código gera outro código e tenta de novo.

## Por que isso importa no System Design

- A **escrita condicional** resolve uma corrida entre dois pedidos sem precisar de trava (lock). É uma resposta ótima na entrevista do encurtador.
- Tente buscar "todos os links criados ontem". Não dá com `get-item`: você precisaria de um **índice secundário** ou de um `scan` (ler a tabela inteira, caro). Esse é o trade-off do NoSQL: rapidíssimo pela chave, limitado para consultas livres.
