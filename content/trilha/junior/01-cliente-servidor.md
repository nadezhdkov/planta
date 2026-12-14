---
title: Cliente e servidor
resumo: O que acontece quando você abre um site, do clique até a página aparecer.
videos: cliente-servidor
pratica: sandbox
quiz:
  - pergunta: Você abre o Instagram no celular. Quem é o cliente?
    opcoes: [O servidor do Instagram, O app no seu celular, O banco de dados, A internet]
    certa: 1
    porque: O cliente é quem pede. O app no celular pede o feed; o servidor do Instagram responde.
  - pergunta: Por que a senha do usuário é conferida no servidor e não só no app?
    opcoes: [Porque o servidor é mais rápido, Porque o app não sabe fazer contas, Porque qualquer pessoa pode alterar o código que roda no aparelho dela, Porque é mais barato]
    certa: 2
    porque: Tudo que roda no cliente pode ser modificado pelo usuário. Regras importantes ficam no servidor, que é seu.
  - pergunta: O servidor está lento. O que o usuário sente?
    opcoes: [Nada, O app demora para mostrar a resposta, O celular esquenta, A internet cai]
    certa: 1
    porque: O cliente fica esperando a resposta. Servidor lento = tela de carregando.
---

## Em uma frase

O **cliente** pede, o **servidor** responde. Quase todo sistema que você vai desenhar é uma conversa desse tipo.

## Por que isso existe

Imagine se cada celular guardasse **todos** os posts do Instagram. Não cabe, ficaria desatualizado na hora e qualquer pessoa poderia mexer nos dados. Então os dados e as regras ficam num lugar central, o **servidor**, e cada aparelho só **pede o que precisa**.

## Analogia

Uma lanchonete:

- **Você (cliente)** faz o pedido no balcão.
- **A cozinha (servidor)** prepara e devolve.
- **A despensa (banco de dados)** é onde ficam os ingredientes. Você nunca entra nela; só a cozinha entra.

## Como funciona

1. Você digita `instagram.com` e aperta Enter.
2. O navegador descobre o endereço do servidor (isso é o **DNS**, lição 4).
3. O navegador manda um **pedido** (requisição HTTP): "me dá a página inicial".
4. O servidor confere quem você é, busca seus posts no **banco de dados** e monta a resposta.
5. A resposta volta, e o navegador desenha a tela.

Tudo isso costuma levar menos de um segundo. Cada etapa custa tempo; esse tempo total se chama **latência**.

```
[Celular] --pedido--> [Servidor] --consulta--> [Banco de dados]
[Celular] <-resposta- [Servidor] <--dados----- [Banco de dados]
```

## Trade-offs: o que dá para colocar no cliente?

| No cliente (app/navegador) | No servidor |
|---|---|
| Desenhar a tela, animações | Regras de negócio (preço, permissões) |
| Validação rápida ("e-mail vazio") | Validação de verdade (o cliente pode mentir) |
| Guardar preferências pequenas | Dados de todos os usuários |

Regra de ouro: **nunca confie no cliente**. Ele é útil para deixar a experiência rápida, mas a decisão final é do servidor.

## Na entrevista

Quase toda resposta de System Design começa com este desenho: **cliente → servidor → banco**. Desenhe ele primeiro, explique o fluxo de um pedido, e só depois adicione peças (cache, fila, load balancer) **quando tiver um motivo**.

## Pratique

Abra o simulador com o cenário **sandbox**: usuários → API → banco. Aperte Rodar e depois:

1. Aumente os **pedidos por segundo** dos usuários até a API ficar vermelha. O que acontece com a latência?
2. Marque o banco como **fora do ar**. O que os usuários veem?
