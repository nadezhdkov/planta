---
title: "SQS: fila de pedidos e a fila dos que falharam"
resumo: Mandar e receber mensagens, ver uma mensagem voltar quando ninguém confirma, e cair na DLQ.
licao: junior/06-filas-e-workers
---

**Ideia**: a API coloca uma mensagem na fila e responde o usuário na hora. Um worker pega depois. Na AWS a fila mais simples é o **SQS**.

## Passo a passo

1. Crie a fila e guarde o endereço dela numa variável:

   ```bash
   ./labs/aws sqs create-queue --queue-name pedidos
   Q=http://localhost:5000/123456789012/pedidos
   ```

2. Mande uma mensagem (o que a API faria):

   ```bash
   ./labs/aws sqs send-message --queue-url $Q --message-body '{"pedido": 1, "total": 59.9}'
   ```

3. Receba (o que o worker faria):

   ```bash
   ./labs/aws sqs receive-message --queue-url $Q
   ```

   Anote o `ReceiptHandle`: é o "comprovante" de que você pegou a mensagem.

4. Rode o `receive-message` de novo logo em seguida. A mensagem **não aparece**: ela está "invisível" enquanto alguém trabalha nela (o *visibility timeout*, 30 s por padrão). Espere 30 segundos e rode de novo: **ela voltou**, porque ninguém confirmou.

5. Confirme que terminou (apaga da fila):

   ```bash
   ./labs/aws sqs delete-message --queue-url $Q --receipt-handle "<cole o ReceiptHandle>"
   ```

## A fila dos que falharam (DLQ)

E se uma mensagem sempre dá erro? Ela voltaria para sempre. A solução é uma **dead letter queue**: depois de N tentativas, a mensagem vai para outra fila, para alguém olhar.

```bash
./labs/aws sqs create-queue --queue-name pagamentos-dlq
DLQ_ARN=$(./labs/aws sqs get-queue-attributes --queue-url http://localhost:5000/123456789012/pagamentos-dlq \
  --attribute-names QueueArn --query Attributes.QueueArn --output text)

./labs/aws sqs create-queue --queue-name pagamentos --attributes \
  "{\"VisibilityTimeout\":\"1\",\"RedrivePolicy\":\"{\\\"deadLetterTargetArn\\\":\\\"$DLQ_ARN\\\",\\\"maxReceiveCount\\\":\\\"2\\\"}\"}"
P=http://localhost:5000/123456789012/pagamentos

./labs/aws sqs send-message --queue-url $P --message-body 'pagamento-com-defeito'
```

Agora finja ser um worker que **falha** (recebe e não confirma), três vezes, com 2 segundos entre elas:

```bash
./labs/aws sqs receive-message --queue-url $P --query 'Messages[0].Body' --output text   # 1ª
./labs/aws sqs receive-message --queue-url $P --query 'Messages[0].Body' --output text   # 2ª
./labs/aws sqs receive-message --queue-url $P --query 'Messages[0].Body' --output text   # 3ª: None
./labs/aws sqs receive-message --queue-url http://localhost:5000/123456789012/pagamentos-dlq --query 'Messages[0].Body' --output text
```

Na terceira vez ela sumiu da fila principal e apareceu na **DLQ**.

## Por que isso importa no System Design

- Filas entregam **pelo menos uma vez**: o passo 4 mostrou uma mensagem voltando. Seu worker precisa aguentar receber a mesma mensagem duas vezes (idempotência).
- Sem DLQ, uma mensagem com defeito trava o worker para sempre. Toda fila séria tem uma.

## No Azure

A mesma ideia no Azurite (Azure Queue Storage):

```bash
./labs/az storage queue create --name pedidos
./labs/az storage message put --queue-name pedidos --content '{"pedido": 1}'
./labs/az storage message get --queue-name pedidos
```
