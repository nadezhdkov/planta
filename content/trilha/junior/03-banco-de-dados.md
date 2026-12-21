---
title: Banco de dados
resumo: Onde os dados moram, por que existem tabelas, índices e transações.
videos: banco-de-dados
pratica: sandbox
quiz:
  - pergunta: Uma busca por e-mail na tabela de 10 milhões de usuários está lenta. O que mais ajuda?
    opcoes: [Comprar um servidor maior, Criar um índice na coluna e-mail, Apagar usuários antigos, Usar mais colunas]
    certa: 1
    porque: Sem índice o banco olha linha por linha. Com índice ele vai direto, como o índice de um livro.
  - pergunta: Na transferência de R$ 100 de Ana para Bia, o sistema caiu entre tirar da Ana e colocar na Bia. Com transação, o que acontece?
    opcoes: [Ana perde R$ 100, Bia ganha R$ 100 a mais, Nada muda — a operação é desfeita inteira, O banco apaga as duas contas]
    certa: 2
    porque: Transação é "tudo ou nada". Se não termina, é desfeita (rollback).
  - pergunta: Qual destas operações costuma ser mais lenta?
    opcoes: [Ler da memória RAM, Ler do disco do banco de dados, Somar dois números, Ler uma variável]
    certa: 1
    porque: Disco e rede são milhares de vezes mais lentos que memória. É por isso que cache existe.
---

## Em uma frase

O **banco de dados** guarda os dados de forma organizada e segura, para o servidor ler e escrever sem perder nada.

## Por que isso existe

O servidor pode reiniciar a qualquer momento (deploy, queda, atualização). Tudo que está só na memória dele **some**. O banco grava em disco, aguenta muita gente ao mesmo tempo e garante que duas pessoas mexendo no mesmo dado não façam bagunça.

## Analogia

O **arquivo de fichas** de um consultório. Cada gaveta é uma **tabela** (pacientes, consultas), cada ficha é uma **linha**, cada campo da ficha é uma **coluna**. O índice alfabético na frente da gaveta é o **índice** do banco: sem ele, você abriria ficha por ficha.

## Como funciona

Num banco **relacional** (PostgreSQL, MySQL, SQL Server), os dados ficam em tabelas que se ligam por **chaves**:

```
usuarios                     pedidos
+----+-------+               +-----+------------+-------+
| id | nome  |               | id  | usuario_id | total |
+----+-------+               +-----+------------+-------+
| 1  | Ana   | <-------------| 10  | 1          | 59.90 |
| 2  | Bia   |               | 11  | 1          | 12.00 |
+----+-------+               +-----+------------+-------+
```

E você pergunta com **SQL**:

```sql
SELECT nome, total
FROM pedidos JOIN usuarios ON usuarios.id = pedidos.usuario_id
WHERE usuarios.id = 1;
```

> **Quer aprender SQL de verdade?** Faça a trilha **SQL** (nove lições, da primeira consulta a índices e transações) em paralelo com esta lição. Ela usa uma loja de exemplo que você roda no seu computador.

### Três ideias que você precisa ter

1. **Índice**: estrutura extra que deixa a busca por uma coluna rápida. Custa espaço e deixa a escrita um pouco mais lenta, então você cria nas colunas que **busca muito**.
2. **Transação**: várias operações que acontecem **todas ou nenhuma**. É o "A" de **ACID** (atomicidade). As quatro letras, o autocommit e os níveis de isolamento caem muito em entrevista de júnior: estude a lição **Transações e concorrência**, na trilha de SQL.
3. **Esquema**: a forma das tabelas. Num desenho de sistema você mostra as tabelas principais e as colunas mais importantes.

### Números para ter na cabeça

| Operação | Tempo aproximado |
|---|---|
| Ler da memória | 0,0001 ms |
| Consulta simples com índice no banco | 1 a 5 ms |
| Consulta sem índice numa tabela grande | centenas de ms ou segundos |
| Ida e volta pela internet (Brasil → EUA) | 100 a 150 ms |

## Trade-offs

- **Um banco só é um ponto único de falha**: se ele cair, tudo cai. Mais tarde você vai ver réplicas (nível Sênior).
- **Banco relacional** é ótimo quando os dados se relacionam e precisam ser consistentes (dinheiro, estoque). Quando o volume é gigante e o acesso é sempre por uma chave, um **NoSQL** pode ser melhor (nível Pleno).
- **Não guarde arquivos grandes** (fotos, vídeos) no banco: eles vão para um armazenamento de objetos (S3, Blob Storage), e o banco guarda só o link.

## Na entrevista

Mostre o **esquema mínimo**: as 2 a 4 tabelas principais, as colunas que importam e qual coluna tem índice. Por exemplo, num encurtador de URL:

```
links(codigo PK, url_original, criado_em, usuario_id)
```

`codigo` é a chave primária porque toda leitura é "me dá a URL deste código".

## Pratique

No simulador, cenário **sandbox**: o banco aguenta 500 pedidos/s. Coloque os usuários em 800/s e veja quem fica vermelho primeiro. Depois aumente a **capacidade** do banco (como se você tivesse criado um índice que deixou cada consulta mais leve) e veja a latência voltar.
