---
title: "JOIN: juntar tabelas"
resumo: "Combinar clientes, pedidos e produtos numa consulta só, e saber quando uma linha some ou se multiplica."
quiz:
  - pergunta: "Você quer listar TODOS os clientes, inclusive os que nunca compraram, com a quantidade de pedidos (0 para quem não tem). Qual JOIN?"
    opcoes: ["INNER JOIN de clientes com pedidos", "LEFT JOIN de clientes com pedidos", "INNER JOIN de pedidos com clientes", "CROSS JOIN"]
    certa: 1
    porque: "O LEFT JOIN mantém todas as linhas da tabela da esquerda. Quando não há par na direita, as colunas dela vêm NULL."
  - pergunta: "Ana tem 2 pedidos e 3 itens no total. SELECT c.nome, COUNT(*) FROM clientes c JOIN pedidos p ... JOIN itens i ... GROUP BY c.nome mostra 3. O que está contando?"
    opcoes: ["Os pedidos", "As linhas do resultado do JOIN (uma por item)", "Os clientes", "Um erro do banco"]
    certa: 1
    porque: "Cada JOIN com uma tabela 'de muitos' multiplica as linhas. Para contar pedidos use COUNT(DISTINCT p.id)."
  - pergunta: "Como achar os clientes que nunca fizeram um pedido?"
    opcoes: ["LEFT JOIN pedidos e filtrar WHERE p.id IS NULL", "INNER JOIN pedidos e filtrar WHERE p.id = 0", "SELECT * FROM clientes WHERE pedidos = 0", "GROUP BY sem HAVING"]
    certa: 0
    porque: "Quem não tem pedido fica com as colunas de pedidos NULL no LEFT JOIN. NOT EXISTS faz o mesmo e costuma ser igualmente rápido."
---

## Em uma frase

Um **JOIN** liga linhas de duas tabelas usando uma coluna em comum (normalmente uma chave estrangeira apontando para uma chave primária).

## Por que isso existe

Os dados ficam separados de propósito: o nome da Ana está **uma vez** em `clientes`, e `pedidos` só guarda o `cliente_id`. Assim, se ela mudar de cidade, você corrige uma linha. O preço dessa organização é que, para mostrar "o pedido 10 é da Ana", você precisa **juntar** as tabelas na hora de perguntar.

## Analogia

Duas listas: uma com crachá e nome, outra com crachá e as salas que a pessoa visitou. O JOIN é colocar as listas lado a lado e ligar as linhas que têm o mesmo número de crachá.

## Como funciona

### INNER JOIN: só quem tem par dos dois lados

```sql
SELECT c.nome, p.id AS pedido, p.status
FROM clientes c
JOIN pedidos p ON p.cliente_id = c.id
ORDER BY p.id;
```

| nome | pedido | status |
|---|---|---|
| Ana | 10 | pago |
| Ana | 11 | pago |
| Bia | 12 | cancelado |
| Caio | 13 | pago |
| Duda | 14 | pendente |
| Bia | 15 | pago |

O **Edu** não aparece: ele não tem pedidos, então não tem par. (`c` e `p` são apelidos das tabelas, para escrever menos.)

### LEFT JOIN: mantém tudo da esquerda

```sql
SELECT c.nome, COUNT(p.id) AS pedidos
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
GROUP BY c.id, c.nome
ORDER BY pedidos DESC, c.nome;
-- Ana 2 | Bia 2 | Caio 1 | Duda 1 | Edu 0
```

Agora o Edu aparece com 0. Repare em `COUNT(p.id)` e não `COUNT(*)`: `COUNT(*)` contaria a linha do Edu como 1; `COUNT(p.id)` ignora o NULL e dá 0.

### Achar quem **não** tem relação (anti-join)

```sql
-- clientes sem nenhum pedido
SELECT c.nome FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
WHERE p.id IS NULL;                          -- Edu

-- o mesmo, com NOT EXISTS (muito usado)
SELECT c.nome FROM clientes c
WHERE NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id);

-- produtos que nunca foram vendidos
SELECT p.nome FROM produtos p
LEFT JOIN itens i ON i.produto_id = p.id
WHERE i.pedido_id IS NULL;                   -- Teclado
```

### Juntar três ou mais tabelas

Quanto cada cliente gastou em pedidos pagos:

```sql
SELECT c.nome, SUM(i.quantidade * i.preco_unit) AS gasto
FROM clientes c
JOIN pedidos p ON p.cliente_id = c.id
JOIN itens   i ON i.pedido_id  = p.id
WHERE p.status = 'pago'
GROUP BY c.id, c.nome
ORDER BY gasto DESC;
-- Ana 175 | Caio 100 | Bia 70
```

### A armadilha: o JOIN multiplica linhas

Se um pedido tem 3 itens, o JOIN com `itens` gera 3 linhas desse pedido. Contar sem pensar dá errado:

```sql
SELECT c.nome, COUNT(*) AS linhas FROM clientes c
JOIN pedidos p ON p.cliente_id = c.id
JOIN itens i   ON i.pedido_id = p.id
GROUP BY c.id, c.nome;                 -- Ana 3  (ela tem 2 pedidos!)

-- correto: conte pedidos distintos
SELECT c.nome, COUNT(DISTINCT p.id) AS pedidos FROM ... ;   -- Ana 2
```

Somar um valor do **pedido** (como `frete`) depois de juntar com `itens` tem o mesmo problema: o frete seria somado uma vez por item. Regra de bolso: antes de agregar, pergunte "quantas linhas cada entidade vira depois deste JOIN?".

### Self join: a tabela com ela mesma

```sql
-- pares de clientes da mesma cidade
SELECT a.nome, b.nome, a.cidade
FROM clientes a JOIN clientes b ON a.cidade = b.cidade AND a.id < b.id;
-- Ana e Caio (Fortaleza) | Bia e Edu (Recife)
```

O `a.id < b.id` evita mostrar o mesmo par duas vezes e uma pessoa com ela mesma.

## Trade-offs

- **JOIN é barato quando as colunas de ligação têm índice.** A chave primária já tem; a **chave estrangeira geralmente não** (no PostgreSQL, você cria). Sem índice em `pedidos.cliente_id`, buscar os pedidos de uma pessoa lê a tabela inteira.
- **JOIN entre bancos diferentes não existe.** Depois de dividir os dados em shards, ou em microsserviços com banco próprio, a consulta que juntava tudo vira várias chamadas e junção no código. Por isso o sharding escolhe uma chave que mantenha os dados relacionados juntos (veja a lição de Sharding).
- **Desnormalizar** (copiar o nome do cliente dentro de `pedidos`) evita o JOIN e deixa a leitura rápida, ao custo de manter as cópias iguais. É a troca que o CQRS faz de propósito.
- **`LEFT JOIN` com filtro no `WHERE` na tabela da direita** (`WHERE p.status = 'pago'`) descarta as linhas NULL e vira um INNER JOIN sem querer. Para manter o LEFT, ponha a condição no `ON`.

## Na entrevista

"Liste os clientes sem pedidos" e "gasto total por cliente" são clássicos. Antes de escrever, diga qual relação existe (1 cliente tem N pedidos, 1 pedido tem N itens) e qual JOIN usa. E, se o desenho tiver sharding ou microsserviços, comente: "aqui esse JOIN não cabe em um banco só, então eu guardo o nome do cliente no pedido".

## Pratique

1. Liste o **nome do cliente e a data** de cada pedido pago. (Ana 05-01, Ana 05-20, Caio 06-02, Bia 06-15)
2. Quais **produtos** o Caio comprou? Junte `pedidos`, `itens` e `produtos`. (Caderno e Fone)
3. Qual o **pedido de maior valor**, com o nome de quem comprou? (pedido 11, Ana, 120)
4. Quantos **itens** (soma de `quantidade`) a Bia comprou em pedidos pagos? (11)
5. Mude o LEFT JOIN dos clientes para INNER e observe quem some. Depois ponha `WHERE p.status = 'pago'` no LEFT JOIN e veja o Edu sumir de novo.
