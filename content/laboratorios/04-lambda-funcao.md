---
title: "Lambda: sua primeira função serverless"
resumo: Criar uma função, chamar, e sentir na pele o que é um cold start.
licao: pleno/08-serverless
---

**Ideia**: você manda só o código de uma função. A nuvem liga uma cópia quando alguém chama, e você paga por execução. Na AWS: **Lambda**. No Azure: **Functions**.

A função de exemplo já está em `labs/funcoes/ola/app.py`:

```python
def handler(event, context):
    nome = event.get("nome", "mundo")
    return {"statusCode": 200, "body": json.dumps({"mensagem": f"Olá, {nome}!"})}
```

`handler` é o ponto de entrada; `event` é o que veio no pedido.

## Passo a passo

1. Empacote a função num zip (a Lambda recebe o código assim):

   ```bash
   cd labs/funcoes/ola
   python3 -c "import zipfile; z = zipfile.ZipFile('ola.zip', 'w'); z.write('app.py'); z.close()"
   ```

2. Toda função precisa de um **papel** (role) dizendo o que ela pode fazer. Crie um:

   ```bash
   ../../aws iam create-role --role-name lambda-role --assume-role-policy-document \
     '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
   ```

3. Crie a função:

   ```bash
   ../../aws lambda create-function --function-name ola --runtime python3.12 \
     --handler app.handler --zip-file fileb://ola.zip \
     --role arn:aws:iam::123456789012:role/lambda-role
   ```

4. Chame a função:

   ```bash
   ../../aws lambda invoke --function-name ola \
     --cli-binary-format raw-in-base64-out --payload '{"nome": "Ana"}' resposta.json
   cat resposta.json
   ```

   **A primeira chamada pode levar mais de 1 minuto.** O moto roda cada função num contêiner Docker, e na primeira vez ele baixa a imagem do Python. Isso é um **cold start** exagerado: a mesma ideia da vida real (ligar uma cópia nova custa tempo), só que bem maior. As próximas levam alguns segundos.

5. Mude o código (troque "Olá" por "Oi"), recrie o zip e atualize:

   ```bash
   python3 -c "import zipfile; z = zipfile.ZipFile('ola.zip', 'w'); z.write('app.py'); z.close()"
   ../../aws lambda update-function-code --function-name ola --zip-file fileb://ola.zip
   ```

## Por que isso importa no System Design

- Na AWS de verdade um cold start de Python leva **centenas de milissegundos**, e uma cópia quente responde em poucos milissegundos. Veja o cenário **serverless-cold-start** no simulador para brincar com isso e com o limite de cópias.
- Serverless brilha com tráfego irregular (paga zero parado) e trabalho curto. Tráfego alto e constante costuma sair mais barato em servidor comum: compare no painel de custo do simulador.
