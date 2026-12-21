---
title: Índices e plano de execução
resumo: "Por que uma consulta fica lenta, como o índice (B-tree) ajuda, como ler o EXPLAIN e os erros que anulam o índice."
quiz:
  - pergunta: "A busca WHERE email = 'ana@x.com' numa tabela de 10 milhões de linhas leva 3 segundos. O EXPLAIN mostra 'Seq Scan'. O que fazer?"
    opcoes: ["Aumentar a memória do servidor, só", "Criar um índice em email", "Trocar SELECT por SELECT *", "Apagar linhas antigas"]
    certa: 1
    porque: "Seq Scan é a leitura da tabela inteira. O índice leva direto às linhas com aquele e-mail."
  - pergunta: "Existe um índice em criado_em. Por que WHERE date(criado_em) = '2025-05-01' ainda é lento?"
    opcoes: ["Índice não funciona com datas", "A função aplicada à coluna impede o uso do índice; use uma faixa (criado_em >= ... AND criado_em < ...)", "O índice está corrompido", "É preciso um índice por dia"]
    certa: 1
    porque: "O índice guarda os valores originais da coluna. Se você os transforma, o banco não consegue procurar direto."
  - pergunta: "Um índice composto em (cliente_id, criado_em) ajuda em qual consulta?"
    opcoes: ["WHERE criado_em > '2025-01-01', sozinho", "WHERE cliente_id = 7 ORDER BY criado_em DESC LIMIT 20", "WHERE nome = 'Ana'", "Nenhuma"]
    certa: 1
    porque: "O índice composto vale da esquerda para a direita. Com cliente_id fixo, as linhas já estão em ordem de criado_em."
---

## Em uma frase

Um **índice** é uma estrutura extra, ordenada, que permite ao banco achar linhas sem ler a tabela inteira, e o **plano de execução** (`EXPLAIN`) mostra o caminho que o banco escolheu.

## Por que isso existe

Sem índice, para achar o e-mail `ana@x.com` entre 10 milhões de usuários o banco precisa olhar linha por linha (um **table scan**). Com 100 linhas ninguém percebe; com 10 milhões, são segundos, e com 500 consultas por segundo o banco satura e a API dá timeout. É o gargalo mais comum e mais barato de resolver em sistemas reais.

## Analogia

O índice remissivo no fim de um livro. Para achar "idempotência", você não lê as 400 páginas: abre o índice, que está em ordem alfabética, e vai direto à página 212. O preço: o índice ocupa páginas, e quando o autor muda o livro, precisa atualizar o índice também.

## Como funciona

### B-tree: a estrutura por trás

O índice padrão (B-tree) é uma árvore ordenada. Achar um valor entre 10 milhões leva uns 3 a 4 saltos na árvore, não 10 milhões de comparações. Ela serve para `=`, `<`, `>`, `BETWEEN`, `ORDER BY` e `LIKE 'abc%'` (começa com).

```sql
CREATE INDEX idx_clientes_email ON clientes (email);
CREATE INDEX idx_pedidos_cliente ON pedidos (cliente_id);   -- FKs: o PostgreSQL NÃO cria sozinho
CREATE UNIQUE INDEX idx_clientes_email_u ON clientes (email);   -- índice + regra de unicidade
```

Chave primária e `UNIQUE` já criam índice automaticamente.

### Ler o EXPLAIN

```sql
EXPLAIN SELECT * FROM pedidos WHERE cliente_id = 7;
```

O resultado (formato do PostgreSQL, números ilustrativos) muda conforme o índice:

```
Seq Scan on pedidos  (cost=0.00..18334.00 rows=48 ...)         <- sem índice: lê tudo
  Filter: (cliente_id = 7)

Index Scan using idx_pedidos_cliente on pedidos  (cost=0.43..12.9 rows=48 ...)   <- com índice
```

Palavras que importam: **Seq Scan** (tabela inteira), **Index Scan** (usa o índice), **Index Only Scan** (nem toca a tabela: o índice já tem as colunas pedidas), **Nested Loop / Hash Join / Merge Join** (como os JOINs são feitos), **Sort** (ordenou na memória ou no disco). Use `EXPLAIN ANALYZE` para **executar** e ver tempos reais. No SQLite: `EXPLAIN QUERY PLAN`.

### Índice composto: a ordem das colunas importa

```sql
CREATE INDEX idx_pedidos_cliente_data ON pedidos (cliente_id, criado_em);
```

Funciona como uma lista telefônica ordenada por sobrenome e, dentro dele, por nome. Ajuda em:

- `WHERE cliente_id = 7` (usa a primeira coluna);
- `WHERE cliente_id = 7 AND criado_em >= '2025-05-01'`;
- `WHERE cliente_id = 7 ORDER BY criado_em DESC LIMIT 20` (as linhas já estão em ordem: o banco lê 20 e para).

**Não** ajuda em `WHERE criado_em >= ...` sozinho (ninguém começou pelo sobrenome). Regra de bolso: colunas de **igualdade primeiro**, de faixa/ordem depois.

### O que anula um índice (consulta "não sargável")

| Escrita | Problema | Melhor |
|---|---|---|
| `WHERE date(criado_em) = '2025-05-01'` | função sobre a coluna | `criado_em >= '2025-05-01' AND criado_em < '2025-05-02'` |
| `WHERE LOWER(email) = 'ana@x.com'` | função sobre a coluna | índice de expressão `ON (LOWER(email))`, ou guarde o e-mail já em minúsculas |
| `WHERE nome LIKE '%ana%'` | `%` no começo | índice de texto (trigram, full text) |
| `WHERE preco + 10 > 100` | conta sobre a coluna | `preco > 90` |
| `WHERE telefone = 11999990000` (coluna é texto) | conversão de tipo | compare com o mesmo tipo |

### Busca de texto: LIKE contra full text

`LIKE '%termo%'` faz table scan, como no exemplo do Ticketmaster: para buscar "show do Coldplay" tolerando erro de digitação, o PostgreSQL tem full text search básico, e sistemas maiores usam o **Elasticsearch**, que mantém um **índice invertido** (palavra → lista de linhas onde aparece) e é sincronizado com o banco por **CDC**.

### Paginação sem derrubar o banco

```sql
-- OFFSET: o banco lê e descarta as 100.000 primeiras linhas, a cada página
SELECT * FROM pedidos ORDER BY id LIMIT 20 OFFSET 100000;

-- keyset: "me dê os próximos 20 depois do último id que eu vi"
SELECT * FROM pedidos WHERE id > 100020 ORDER BY id LIMIT 20;
```

A segunda forma usa o índice e é igualmente rápida na página 1 e na 5.000.

### O problema N+1

Buscar 50 pedidos (1 consulta) e depois, para cada um, buscar o cliente (50 consultas) são **51 idas e voltas ao banco**. Resolva com um JOIN, ou com `WHERE id IN (...)` em lote. É o mesmo "N+1" que aparece em REST contra GraphQL: quem pede dado relacionado em chamadas separadas paga latência de rede N vezes.

## Trade-offs

- **Índice custa escrita e espaço.** Todo `INSERT`, `UPDATE` e `DELETE` atualiza cada índice da tabela. Uma tabela com 10 índices escreve bem mais devagar. Indexe o que você **busca, ordena ou junta** com frequência, não todas as colunas.
- **Índice em coluna de poucos valores** (como `status` com 3 valores, ou um booleano) ajuda pouco: se 40% das linhas são `pago`, ler pelo índice é pior que ler a tabela. Aí vale o **índice parcial** (`WHERE status = 'pendente'`) quando você só busca o raro.
- **O banco pode ignorar seu índice**, se achar que ler a tabela é mais barato. Isso é normal em tabelas pequenas. O `EXPLAIN` mostra o que ele decidiu.
- **Consultas lentas crescem em silêncio.** O que leva 5 ms com 10 mil linhas leva 5 s com 10 milhões. Monitore as consultas mais lentas (`pg_stat_statements`) em vez de adivinhar.
- **Índice não salva um banco único para sempre.** Passado o limite de uma máquina, você precisa de réplicas de leitura, cache e, por fim, sharding.

## Na entrevista

Nunca diga só "eu coloco um índice". Diga **em qual coluna, por quê e o que custa**: "a consulta mais comum do encurtador é `WHERE codigo = ?`, então `codigo` é a chave primária e já vem indexada; não indexo `criado_em` porque ninguém busca por ele, e cada índice a mais deixa a escrita mais lenta". Quando o entrevistador disser "a consulta está lenta", o roteiro é: `EXPLAIN` → vejo Seq Scan → índice certo (composto, na ordem certa) → só depois cache, réplica e sharding.

## Pratique

Com a loja de exemplo (é pequena, então rode o plano só para **ler o formato**):

1. Rode `EXPLAIN QUERY PLAN SELECT * FROM pedidos WHERE cliente_id = 1;` (SQLite) ou `EXPLAIN` (PostgreSQL). Crie `idx_pedidos_cliente` e rode de novo. O que mudou?
2. Para ver diferença de verdade, no PostgreSQL gere 2 milhões de linhas: `CREATE TABLE teste AS SELECT g AS id, (random()*100000)::int AS cliente_id FROM generate_series(1, 2000000) g;`. Meça `EXPLAIN ANALYZE SELECT * FROM teste WHERE cliente_id = 500;` antes e depois de `CREATE INDEX ... ON teste (cliente_id);`.
3. Reescreva `WHERE substr(criado_em, 1, 7) = '2025-05'` de forma que um índice em `criado_em` possa ser usado. (`criado_em >= '2025-05-01' AND criado_em < '2025-06-01'`)
4. Que índice você criaria para "os 20 pedidos mais recentes de um cliente"? (`(cliente_id, criado_em DESC)`)
