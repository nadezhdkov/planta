---
title: INSERT, UPDATE e DELETE
resumo: "Criar, alterar e apagar dados com segurança: WHERE obrigatório, upsert, RETURNING e como contar linhas afetadas."
quiz:
  - pergunta: "Você rodou UPDATE produtos SET preco = 0 e esqueceu o WHERE. O que aconteceu?"
    opcoes: ["Nada, o banco exige WHERE", "Todos os produtos ficaram com preço 0", "Só o primeiro produto mudou", "O banco desfez sozinho"]
    certa: 1
    porque: "Sem WHERE, a alteração vale para a tabela inteira. Por isso se testa com SELECT antes e se usa transação."
  - pergunta: "O que faz INSERT ... ON CONFLICT (produto_id) DO UPDATE ...?"
    opcoes: ["Apaga a linha antiga e cria outra", "Insere se a chave não existe; se existe, atualiza (upsert)", "Ignora o erro e não faz nada", "Cria uma tabela nova"]
    certa: 1
    porque: "É uma operação atômica de 'cria ou atualiza'. Evita o par 'SELECT para ver se existe, depois INSERT', que falha com duas requisições ao mesmo tempo."
  - pergunta: "UPDATE estoque SET qtd = qtd - 1 WHERE produto_id = 1 AND qtd >= 1 afetou 0 linhas. O que significa?"
    opcoes: ["O banco travou", "Não havia estoque: a venda deve ser recusada", "O produto foi apagado", "A consulta deu certo e vendeu"]
    certa: 1
    porque: "A condição faz parte do UPDATE. Se ninguém satisfez, 0 linhas mudaram, e você sabe que perdeu a disputa pelo último item."
---

## Em uma frase

`INSERT` cria linhas, `UPDATE` altera e `DELETE` apaga, e a parte difícil é fazer isso **sem estragar dados** quando muita gente escreve ao mesmo tempo.

## Por que isso existe

Ler é a metade do trabalho. O outro lado é registrar pedidos, baixar estoque e corrigir cadastros. E aqui moram os bugs caros: o `UPDATE` sem `WHERE`, a venda dupla do último item, o pedido criado sem os itens.

## Analogia

Um caderno de registros com caneta, sem borracha. Um `INSERT` é uma linha nova. Um `UPDATE` é riscar e reescrever. Um `DELETE` é arrancar a página. Quem faz isso com pressa e sem conferir a página certa estraga o caderno.

## Como funciona

### INSERT

```sql
INSERT INTO clientes (id, nome, cidade, criado_em)
VALUES (6, 'Fabi', 'Natal', '2025-07-01');

-- várias linhas de uma vez (mais rápido do que um INSERT por linha)
INSERT INTO produtos (id, nome, categoria, preco) VALUES
  (7, 'Lápis',  'papelaria', 2.00),
  (8, 'Régua',  'papelaria', 4.00);
```

Quase sempre o `id` é gerado pelo banco (`SERIAL`, `GENERATED ... AS IDENTITY` ou `AUTOINCREMENT`), e você nem o informa. Para saber o `id` criado, o PostgreSQL tem `RETURNING`:

```sql
INSERT INTO clientes (nome, cidade, criado_em) VALUES ('Gil', 'Natal', '2025-07-02') RETURNING id;
```

### UPDATE: sempre com WHERE

```sql
UPDATE produtos SET preco = 22.00 WHERE id = 1;
```

Hábito de segurança: **escreva primeiro um `SELECT` com o mesmo `WHERE`** e confira quantas linhas voltam. Só então troque por `UPDATE`. E rode dentro de uma transação (`BEGIN;` ... confere ... `COMMIT;` ou `ROLLBACK;`).

### DELETE

```sql
DELETE FROM pedidos WHERE status = 'cancelado' AND criado_em < '2024-01-01';
```

Em sistemas reais, apagar de verdade é raro. Se `itens` aponta para o pedido (FK), o banco recusa apagar o pedido antes dos itens. E muita empresa prefere guardar `deleted_at` (soft delete) para auditoria e para poder desfazer.

### Upsert: "cria, ou atualiza se já existir"

```sql
INSERT INTO estoque (produto_id, qtd) VALUES (2, 10)
ON CONFLICT (produto_id) DO UPDATE SET qtd = estoque.qtd + excluded.qtd;
```

Se `produto_id = 2` não existe, insere. Se existe, soma 10. (No MySQL: `ON DUPLICATE KEY UPDATE`.) É **atômico**: o banco resolve a disputa. A alternativa "faço um `SELECT` para ver se existe e depois um `INSERT`" falha quando duas requisições fazem o `SELECT` ao mesmo tempo, e as duas inserem.

### O UPDATE condicional: vender o último item

```sql
UPDATE estoque SET qtd = qtd - 1
WHERE produto_id = 1 AND qtd >= 1;
```

O banco diz quantas linhas mudou (`UPDATE 1` ou `UPDATE 0`; no código, o "rows affected"). Se foi **1**, você ganhou o item. Se foi **0**, outra pessoa levou o último e você recusa a venda. A conferência e a baixa acontecem **numa operação só**, sem brecha entre elas. Compare com o jeito ingênuo: `SELECT qtd` (deu 1), "ok, tem", `UPDATE qtd = 0`. Entre o `SELECT` e o `UPDATE`, outra pessoa fez o mesmo, e vendeu-se duas vezes.

### Idempotência: o mesmo comando duas vezes

Uma API que cria pedido pode receber a mesma requisição duas vezes (o cliente clicou duas vezes, ou a rede repetiu). Duas saídas: uma coluna `UNIQUE` em `chave_idempotencia` (a segunda inserção falha de forma limpa) ou `INSERT ... ON CONFLICT DO NOTHING`. É a mesma ideia da lição de filas: processar a mensagem repetida sem efeito duplo.

## Trade-offs

- **Um INSERT por linha em loop é lento** (cada um é uma ida e volta). Agrupe em lotes de centenas de linhas ou use `COPY` (PostgreSQL) para cargas grandes.
- **Cada índice deixa a escrita um pouco mais lenta**, porque o banco atualiza o índice junto. Tabela com 10 índices escreve bem mais devagar do que com 2.
- **`UPDATE` e `DELETE` grandes** (milhões de linhas) seguram bloqueios e incham o log. Faça em lotes (`WHERE id BETWEEN ... `) para não parar o sistema.
- **`DELETE` de verdade perde o histórico**; soft delete preserva, mas espalha o filtro `deleted_at IS NULL` por todas as consultas.
- **Dual write:** gravar no banco **e** publicar numa fila são duas escritas em sistemas diferentes, e uma pode falhar sozinha. A solução é o **outbox**, que usa o `INSERT` na mesma transação (veja a lição de Outbox, nível Sênior).

## Na entrevista

Quando o enunciado diz "não pode vender o mesmo item duas vezes", responda com o `UPDATE` condicional ou com uma `UNIQUE (evento_id, assento)` e diga como trata o "0 linhas afetadas". É mais simples e mais convincente do que "uso um lock distribuído". Se o problema é "o mesmo pedido chegou duas vezes", fale em idempotência com `UNIQUE`.

## Pratique

1. Crie a tabela `estoque` (`produto_id` PK, `qtd` com `CHECK (qtd >= 0)`), insira o produto 1 com `qtd = 1` e rode o `UPDATE` condicional **duas vezes**. O que acontece na segunda?
2. Faça o upsert de reposição do produto 2 duas vezes seguidas e confira o total.
3. Rode `UPDATE produtos SET preco = preco * 1.1 WHERE categoria = 'eletronicos'` dentro de `BEGIN; ... ROLLBACK;` e confira, antes do rollback, os novos preços.
4. Tente `DELETE FROM pedidos WHERE id = 10`. O banco deixa? (Com FK ligada, não: existem `itens` apontando.) Como você apagaria o pedido e os itens com segurança?
