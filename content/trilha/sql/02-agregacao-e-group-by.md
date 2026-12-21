---
title: Agregação e GROUP BY
resumo: "Transformar muitas linhas em um número (contar, somar, média) e agrupar por categoria, cliente ou mês."
quiz:
  - pergunta: "Você quer só os clientes com 2 ou mais pedidos pagos. Onde entra essa condição?"
    opcoes: ["No WHERE, com COUNT(*) >= 2", "No HAVING, depois do GROUP BY", "No ORDER BY", "No FROM"]
    certa: 1
    porque: "WHERE filtra linhas antes de agrupar e não enxerga o resultado de COUNT. HAVING filtra os grupos depois."
  - pergunta: "SELECT cliente_id, nome, COUNT(*) FROM pedidos GROUP BY cliente_id dá erro no PostgreSQL. Por quê?"
    opcoes: ["COUNT não funciona com GROUP BY", "A coluna nome não está no GROUP BY nem dentro de uma função de agregação", "Falta um ORDER BY", "cliente_id não pode ser agrupado"]
    certa: 1
    porque: "Cada grupo vira uma linha. O banco não sabe qual 'nome' mostrar se ele não faz parte do grupo."
  - pergunta: "Qual é a ordem em que o banco executa os pedaços da consulta?"
    opcoes: ["SELECT, FROM, WHERE, GROUP BY", "FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY", "WHERE, FROM, SELECT, HAVING", "GROUP BY, WHERE, FROM, SELECT"]
    certa: 1
    porque: "Primeiro as linhas (FROM), depois o filtro (WHERE), depois os grupos (GROUP BY e HAVING) e só no fim o que mostrar (SELECT) e a ordem."
---

## Em uma frase

Uma **agregação** resume várias linhas em um valor (quantos, quanto, média), e o **GROUP BY** faz esse resumo uma vez por grupo.

## Por que isso existe

Quase toda pergunta de negócio é um resumo: quanto vendemos por mês? Quais clientes compram mais? Quantos pedidos estão pendentes? Sem agregação, você traria milhões de linhas para o servidor e somaria no código. Com ela, o banco soma perto dos dados e devolve uma linha. É menos rede, menos memória e menos código.

## Analogia

Um fiscal de caixa recebe uma pilha de notas. Primeiro **separa** em montes (um por cliente: é o `GROUP BY`) e depois **escreve um total** em cada monte (`SUM`, `COUNT`, `AVG`). O `HAVING` é descartar os montes que não passam de um valor.

## Como funciona

As funções de agregação mais comuns: `COUNT`, `SUM`, `AVG`, `MIN` e `MAX`.

```sql
-- sem GROUP BY: o resultado é uma linha só
SELECT COUNT(*) AS pedidos, COUNT(DISTINCT cliente_id) AS clientes FROM pedidos;
-- 6 pedidos, 4 clientes diferentes

SELECT SUM(quantidade * preco_unit) AS total FROM itens;     -- 485
```

Com `GROUP BY` você tem uma linha por grupo:

```sql
SELECT categoria, COUNT(*) AS qtd, AVG(preco) AS media
FROM produtos
GROUP BY categoria
ORDER BY qtd DESC;
```

| categoria | qtd | media |
|---|---|---|
| eletronicos | 3 | 96,67 |
| papelaria | 2 | 12,50 |
| acessorios | 1 | 120,00 |

Total de cada pedido (soma das linhas de `itens`):

```sql
SELECT pedido_id, SUM(quantidade * preco_unit) AS total
FROM itens
GROUP BY pedido_id
ORDER BY pedido_id;
-- 10: 55 | 11: 120 | 12: 80 | 13: 100 | 14: 60 | 15: 70
```

### WHERE contra HAVING

- `WHERE` filtra **linhas**, antes de agrupar.
- `HAVING` filtra **grupos**, depois de agrupar (é o único lugar onde dá para usar `COUNT(*) >= 2`).

```sql
-- clientes com 2 ou mais pedidos PAGOS
SELECT cliente_id, COUNT(*) AS n
FROM pedidos
WHERE status = 'pago'          -- 1º: descarta pendentes e cancelados
GROUP BY cliente_id            -- 2º: agrupa
HAVING COUNT(*) >= 2;          -- 3º: só grupos com 2 ou mais   -> cliente 1 (Ana)
```

### A regra do GROUP BY

Depois de agrupar, cada grupo vira **uma linha**. Então o `SELECT` só pode ter (1) colunas que estão no `GROUP BY` e (2) funções de agregação. Se você escrever `SELECT cliente_id, criado_em, COUNT(*) ... GROUP BY cliente_id`, o banco pergunta: "qual `criado_em` mostrar, se o grupo tem vários?". (O MySQL antigo escolhia um qualquer, o que escondia bugs. O PostgreSQL e o SQLite moderno recusam ou avisam.)

### Agrupando por mês

```sql
SELECT substr(criado_em, 1, 7) AS mes, COUNT(*) AS pedidos   -- no PostgreSQL: date_trunc('month', criado_em)
FROM pedidos
GROUP BY mes
ORDER BY mes;
-- 2025-05: 3 | 2025-06: 3
```

## Trade-offs

- **Agregar sobre muitas linhas custa leitura.** Um `COUNT(*)` numa tabela de 500 milhões de linhas pode demorar segundos. Se o painel precisa mostrar isso o tempo todo, guarde o total pronto (uma tabela de resumo, um cache ou um contador atualizado a cada escrita). É o mesmo raciocínio da lição de **CQRS**: leitura cara ganha um modelo próprio.
- **`COUNT(DISTINCT x)` é bem mais caro que `COUNT(*)`**, porque o banco precisa lembrar os valores já vistos.
- **`AVG` esconde a distribuição.** Média de 100 ms pode esconder 1% das requisições em 5 segundos. Para latência, use percentis (p95, p99), que os bancos expõem como `percentile_cont` e afins.
- **Cuidado com NULL:** `SUM` e `AVG` ignoram NULL. Uma média que "parece certa" pode estar sobre menos linhas do que você imaginava.

## Na entrevista

Perguntas comuns: "mostre os 5 clientes que mais gastaram", "quantos pedidos por dia nos últimos 30 dias", "quais categorias vendem mais que a média". Todas são `GROUP BY` + `ORDER BY` + `LIMIT`. Diga em voz alta a ordem: "primeiro filtro as linhas, depois agrupo, depois filtro os grupos". Isso mostra controle.

## Pratique

1. Quantos pedidos existem em cada **status**? (cancelado 1, pago 4, pendente 1)
2. Qual a **receita de cada categoria**, contando só pedidos pagos? Dica: junte `itens`, `produtos` e `pedidos` (a lição seguinte ensina o JOIN). (papelaria 145, acessorios 120, eletronicos 80)
3. Quais **cidades** têm mais de um cliente? (Fortaleza e Recife)
4. Qual o **preço médio** de cada categoria, só das categorias com média acima de 50? (eletronicos 96,67 e acessorios 120)
