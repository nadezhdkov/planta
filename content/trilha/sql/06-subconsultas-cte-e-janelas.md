---
title: Subconsultas, CTE e funções de janela
resumo: "Consultas dentro de consultas, WITH para organizar e ROW_NUMBER, RANK e LAG para o top N por grupo das entrevistas."
quiz:
  - pergunta: "Você quer o pedido mais recente de CADA cliente. Qual ferramenta resolve de forma limpa?"
    opcoes: ["GROUP BY cliente_id com MAX(id), sem mais nada", "ROW_NUMBER() OVER (PARTITION BY cliente_id ORDER BY criado_em DESC) e filtrar rn = 1", "ORDER BY criado_em LIMIT 1", "DISTINCT cliente_id"]
    certa: 1
    porque: "A função de janela numera as linhas dentro de cada cliente sem juntá-las; filtrar rn = 1 deixa o mais recente de cada um."
  - pergunta: "Qual a diferença entre uma função de janela (SUM() OVER) e um GROUP BY com SUM?"
    opcoes: ["Nenhuma", "O GROUP BY reduz o grupo a uma linha; a janela mantém todas as linhas e acrescenta o cálculo em cada uma", "A janela só funciona em PostgreSQL", "O GROUP BY é sempre mais lento"]
    certa: 1
    porque: "Com a janela você vê cada pedido e, ao lado, o acumulado, a posição ou o valor da linha anterior."
  - pergunta: "Para que serve um CTE (WITH nome AS (...))?"
    opcoes: ["Deixar a consulta mais rápida sempre", "Dar nome a uma etapa e deixar a consulta legível, por partes", "Criar uma tabela permanente", "Substituir o índice"]
    certa: 1
    porque: "É como uma variável para uma consulta: organiza o raciocínio. Em geral, não muda a velocidade; muda a clareza."
---

## Em uma frase

**Subconsultas** e **CTEs** deixam você resolver um problema em etapas, e as **funções de janela** calculam sobre um grupo de linhas **sem esconder** as linhas.

## Por que isso existe

Perguntas reais têm mais de um passo: "produtos acima do preço médio", "o último pedido de cada cliente", "o acumulado de vendas dia a dia". Em vez de executar três consultas e juntar no código, você descreve tudo numa só e o banco faz perto dos dados.

## Analogia

Resolver um problema de matemática no caderno: primeiro você calcula o total de cada pedido (etapa 1), depois usa esse resultado para achar o maior (etapa 2). O CTE é escrever "etapa 1" com um título. A função de janela é uma coluna a mais ao lado de cada linha, como a posição do aluno na turma ao lado de cada nota.

## Como funciona

### Subconsulta: uma consulta dentro de outra

```sql
-- produtos mais caros que a média
SELECT nome, preco FROM produtos
WHERE preco > (SELECT AVG(preco) FROM produtos)
ORDER BY preco;                          -- Fone 80, Mochila 120, Teclado 150

-- clientes que já tiveram pedido cancelado
SELECT nome FROM clientes
WHERE id IN (SELECT cliente_id FROM pedidos WHERE status = 'cancelado');   -- Bia
```

### CTE: dar nome às etapas

```sql
WITH total_pedido AS (
  SELECT pedido_id, SUM(quantidade * preco_unit) AS total
  FROM itens
  GROUP BY pedido_id
)
SELECT p.id, c.nome, t.total
FROM pedidos p
JOIN clientes c      ON c.id = p.cliente_id
JOIN total_pedido t  ON t.pedido_id = p.id
WHERE p.status = 'pago'
ORDER BY t.total DESC;
-- 11 Ana 120 | 13 Caio 100 | 15 Bia 70 | 10 Ana 55
```

Leia de cima para baixo: "primeiro calculo o total de cada pedido; depois uso isso". Você pode encadear vários CTEs separados por vírgula.

### Funções de janela

Uma função de janela termina com `OVER (...)`. Dentro do `OVER`, `PARTITION BY` define os grupos (como o `GROUP BY`, mas sem juntar as linhas) e `ORDER BY` define a ordem dentro do grupo.

**Numerar dentro de cada grupo** (`ROW_NUMBER`):

```sql
SELECT id, cliente_id, criado_em,
       ROW_NUMBER() OVER (PARTITION BY cliente_id ORDER BY criado_em DESC) AS rn
FROM pedidos;
```

| id | cliente_id | criado_em | rn |
|---|---|---|---|
| 11 | 1 | 2025-05-20 | 1 |
| 10 | 1 | 2025-05-01 | 2 |
| 15 | 2 | 2025-06-15 | 1 |
| 12 | 2 | 2025-05-21 | 2 |
| 13 | 3 | 2025-06-02 | 1 |
| 14 | 4 | 2025-06-10 | 1 |

### O padrão que mais cai em entrevista: "top N por grupo"

Para ficar só com o mais recente de cada cliente, embrulhe numa CTE e filtre `rn = 1` (não dá para usar a janela direto no `WHERE`):

```sql
WITH r AS (
  SELECT id, cliente_id, criado_em,
         ROW_NUMBER() OVER (PARTITION BY cliente_id ORDER BY criado_em DESC) AS rn
  FROM pedidos
)
SELECT id, cliente_id, criado_em FROM r WHERE rn = 1;
-- 11, 15, 13, 14
```

Mudando para `rn <= 2` você tem "os 2 mais recentes". O mesmo molde responde "os 2 produtos mais caros de cada categoria".

### Outras janelas úteis

```sql
-- acumulado (running total): vendas somadas pedido a pedido
SELECT pedido_id, total, SUM(total) OVER (ORDER BY pedido_id) AS acumulado FROM t;
-- 55, 175, 255, 355, 415, 485

-- ranking com empate: RANK() dá a mesma posição e pula a seguinte; DENSE_RANK() não pula
SELECT pedido_id, total, RANK() OVER (ORDER BY total DESC) AS pos FROM t;

-- valor da linha anterior: LAG(). Quanto tempo entre um pedido e o seguinte do mesmo cliente?
SELECT id, criado_em, LAG(criado_em) OVER (PARTITION BY cliente_id ORDER BY criado_em) AS anterior FROM pedidos;
```

(`t` é o CTE com o total por pedido, como no exemplo acima.)

### Segundo maior valor, sem janela

```sql
SELECT MAX(preco) FROM produtos WHERE preco < (SELECT MAX(preco) FROM produtos);   -- 120
```

## Trade-offs

- **Subconsulta correlacionada** (que usa uma coluna da consulta de fora e roda "uma vez por linha") pode ser lenta em tabelas grandes. Em muitos casos, um JOIN ou uma janela faz o mesmo mais rápido. Meça com `EXPLAIN` antes de decidir.
- **CTE organiza, mas nem sempre acelera.** Nas versões mais antigas do PostgreSQL (antes da 12) o CTE era sempre materializado, o que podia piorar a consulta. Hoje o otimizador costuma tratá-lo como uma subconsulta normal.
- **Funções de janela precisam ordenar os dados.** Sobre milhões de linhas, isso custa memória e disco. Um índice nas colunas do `PARTITION BY` e do `ORDER BY` ajuda.
- **Consulta muito esperta é difícil de manter.** Se uma pessoa nova do time não consegue ler em 1 minuto, quebre em CTEs com nomes claros.

## Na entrevista

Três perguntas que se repetem: **"o último registro de cada grupo"**, **"os N maiores por categoria"** e **"o segundo maior salário"**. Aprenda o molde `ROW_NUMBER() ... WHERE rn <= N` e use-o sem pensar. Mencione a diferença entre `ROW_NUMBER`, `RANK` e `DENSE_RANK` quando houver empate: mostra que você pensou no caso especial.

## Pratique

1. Liste os **2 produtos mais caros de cada categoria**. (acessorios: Mochila; eletronicos: Teclado e Fone; papelaria: Caderno e Caneta)
2. Mostre, para cada pedido, o **total** e a **diferença para o total do pedido anterior** do mesmo cliente (use `LAG` sobre o CTE de totais).
3. Qual o **cliente com mais pedidos pagos**? Resolva com subconsulta e depois com `RANK()`. (Ana)
4. Calcule a **porcentagem** que cada categoria representa na receita dos pedidos pagos. Dica: `SUM(receita) OVER ()` dá o total geral sem agrupar.
