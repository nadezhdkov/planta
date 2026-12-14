---
title: "Opcional: usar o LocalStack"
resumo: Uma imitação da AWS mais completa. Grátis para estudo, mas pede uma conta.
---

O **LocalStack** imita mais serviços da AWS que o moto e com mais detalhes. Desde 2026 ele pede um **token de autenticação**, que você consegue criando uma conta gratuita no plano para estudo (Hobby) em `app.localstack.cloud`.

Se não quiser criar conta, continue no moto: todos os laboratórios funcionam nele.

## Passo a passo

1. Crie a conta grátis e copie o **auth token** do painel.
2. Guarde o token num arquivo `.env` na pasta do projeto (ele **não** vai para o git):

   ```bash
   echo "LOCALSTACK_AUTH_TOKEN=<seu token>" > .env
   ```

3. Ligue o LocalStack:

   ```bash
   docker compose up -d localstack
   ```

4. Use os mesmos comandos dos laboratórios, apontando para ele:

   ```bash
   AWS_ENDPOINT=http://localhost:4566 ./labs/aws s3 ls
   ```

   Nos comandos de fila, troque `http://localhost:5000` por `http://localhost:4566` nos endereços.
