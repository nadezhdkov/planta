---
title: "S3: guardar as fotos do app"
resumo: Criar um bucket, enviar um arquivo, listar e gerar um link temporário — o que todo app de fotos faz.
licao: pleno/05-blob-e-cdn
---

**Ideia**: arquivos (fotos, vídeos, PDFs) não vão para o banco de dados. Vão para um **armazenamento de objetos**: na AWS, o **S3**. Cada arquivo é um **objeto** dentro de um **bucket** (um "balde" com nome único).

## Passo a passo

1. Crie um arquivo para enviar:

   ```bash
   echo "minha primeira foto" > foto.txt
   ```

2. Crie o bucket (`mb` = make bucket):

   ```bash
   ./labs/aws s3 mb s3://fotos-do-app
   ```

3. Envie o arquivo e liste o que tem lá:

   ```bash
   ./labs/aws s3 cp foto.txt s3://fotos-do-app/usuarios/42/foto.txt
   ./labs/aws s3 ls s3://fotos-do-app --recursive
   ```

   Repare: `usuarios/42/` parece uma pasta, mas no S3 é só **parte do nome** do objeto (o "prefixo").

4. Gere um **link temporário** (presigned URL), válido por 5 minutos:

   ```bash
   ./labs/aws s3 presign s3://fotos-do-app/usuarios/42/foto.txt --expires-in 300
   ```

   Copie o link e abra no navegador (ou `curl "<link>"`). Você vê o conteúdo.

5. Apague:

   ```bash
   ./labs/aws s3 rm s3://fotos-do-app/usuarios/42/foto.txt
   ```

## Por que isso importa no System Design

- O **link temporário** é como apps grandes fazem upload e download: o **celular manda o arquivo direto para o S3**, sem passar pelo seu servidor. Seu servidor só gera o link (e confere se o usuário pode). Isso tira um peso enorme da API.
- Na frente do bucket costuma ficar uma **CDN** (CloudFront), que guarda cópias perto dos usuários. Veja o cenário **cdn-imagens** no simulador.

## Desafio

Desenhe no draw.io o fluxo de upload de uma foto de perfil usando link temporário: app → API (pede o link) → app → S3 (envia) → API (avisa que terminou).
