---
title: Tabelas e SELECT
resumo: "Montar a loja de exemplo e fazer as primeiras perguntas ao banco com SELECT, WHERE, ORDER BY e LIMIT."
quiz:
  - pergunta: "Você quer só os clientes de Recife, do nome A ao Z. Qual consulta serve?"
    opcoes: ["SELECT nome FROM clientes WHERE cidade = 'Recife' ORDER BY nome", "SELECT nome FROM clientes ORDER BY cidade = 'Recife'", "SELECT cidade FROM clientes WHERE nome = 'Recife'", "SELECT * FROM clientes LIMIT 'Recife'"]
    certa: 0
    porque: "WHERE filtra as linhas e ORDER BY ordena o que sobrou. Sem ORDER BY a ordem não é garantida."
  - pergunta: "A tabela tem 3 produtos com preço e 1 com preço NULL. O que devolve WHERE preco = NULL?"
    opcoes: ["O produto sem preço", "Todos os produtos", "Nenhuma linha", "Um erro de sintaxe"]
    certa: 2
    porque: "NULL significa 'desconhecido'. Comparar desconhecido com qualquer coisa dá desconhecido, que o WHERE trata como falso. Use IS NULL."
  - pergunta: "Qual é a diferença entre COUNT(*) e COUNT(preco)?"
    opcoes: ["Nenhuma", "COUNT(*) conta todas as linhas; COUNT(preco) ignora as que têm preço NULL", "COUNT(preco) soma os preços", "COUNT(*) só conta linhas únicas"]
    certa: 1
    porque: "COUNT(coluna) só conta valores que não são NULL. COUNT(*) conta linhas."
---

## Em uma frase

**SQL** é a linguagem em que você descreve **o que** quer de um banco relacional (e não **como** buscar), e o banco decide o caminho.

## Por que isso existe

Quase todo sistema do mundo guarda dinheiro, pedidos, usuários e estoque em tabelas. SQL é a forma padrão de perguntar e de alterar esses dados, e funciona do mesmo jeito (com pequenas diferenças) no PostgreSQL, MySQL, SQL Server, Oracle e SQLite. Aprender uma vez serve para a carreira inteira. E em entrevista de System Design, quase todo desenho tem um banco: quem sabe escrever a consulta consegue explicar **por que** o desenho funciona.

## Analogia

Uma planilha com várias abas. Cada aba é uma **tabela**, cada linha é um **registro** e cada coluna é um **campo** com um tipo (texto, número, data). Em vez de filtrar com o mouse, você escreve a pergunta: "me dê o nome e a cidade das pessoas da aba Clientes que moram em Fortaleza, em ordem alfabética".

## Como funciona

### 1. Monte a loja de exemplo

Todas as lições de SQL usam as mesmas quatro tabelas: **clientes**, **produtos**, **pedidos** e **itens** (uma linha por produto dentro de um pedido). Rode o script abaixo uma vez. Você pode usar o **SQLite** (`sqlite3 loja.db < loja.sql`, sem instalar servidor) ou o **PostgreSQL** (`docker run --rm -it -e POSTGRES_PASSWORD=x postgres` e depois `psql`). Um site como o [sqliteonline.com](https://sqliteonline.com) também serve.

```sql
CREATE TABLE clientes (
  id        INTEGER PRIMARY KEY,
  nome      TEXT NOT NULL,
  cidade    TEXT NOT NULL,
  criado_em DATE NOT NULL
);
CREATE TABLE produtos (
  id        INTEGER PRIMARY KEY,
  nome      TEXT NOT NULL,
  categoria TEXT NOT NULL,
  preco     NUMERIC(10,2) NOT NULL CHECK (preco >= 0)
);
CREATE TABLE pedidos (
  id         INTEGER PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id),
  criado_em  DATE NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('pendente', 'pago', 'cancelado'))
);
CREATE TABLE itens (
  pedido_id  INTEGER NOT NULL REFERENCES pedidos(id),
  produto_id INTEGER NOT NULL REFERENCES produtos(id),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unit NUMERIC(10,2) NOT NULL,
  PRIMARY KEY (pedido_id, produto_id)
);

INSERT INTO clientes VALUES
  (1, 'Ana',  'Fortaleza', '2025-01-10'),
  (2, 'Bia',  'Recife',    '2025-02-03'),
  (3, 'Caio', 'Fortaleza', '2025-02-20'),
  (4, 'Duda', 'São Paulo', '2025-03-15'),
  (5, 'Edu',  'Recife',    '2025-04-01');
INSERT INTO produtos VALUES
  (1, 'Caderno', 'papelaria',   20.00),
  (2, 'Caneta',  'papelaria',    5.00),
  (3, 'Mochila', 'acessorios', 120.00),
  (4, 'Fone',    'eletronicos', 80.00),
  (5, 'Mouse',   'eletronicos', 60.00),
  (6, 'Teclado', 'eletronicos',150.00);
INSERT INTO pedidos VALUES
  (10, 1, '2025-05-01', 'pago'),
  (11, 1, '2025-05-20', 'pago'),
  (12, 2, '2025-05-21', 'cancelado'),
  (13, 3, '2025-06-02', 'pago'),
  (14, 4, '2025-06-10', 'pendente'),
  (15, 2, '2025-06-15', 'pago');
INSERT INTO itens VALUES
  (10, 1,  2,  20.00),
  (10, 2,  3,   5.00),
  (11, 3,  1, 120.00),
  (12, 4,  1,  80.00),
  (13, 1,  1,  20.00),
  (13, 4,  1,  80.00),
  (14, 5,  1,  60.00),
  (15, 2, 10,   5.00),
  (15, 1,  1,  20.00);
```

### 2. A consulta básica

```sql
SELECT nome, cidade        -- quais colunas
FROM clientes              -- de qual tabela
WHERE cidade = 'Fortaleza' -- quais linhas
ORDER BY nome;             -- em que ordem
```

| nome | cidade |
|---|---|
| Ana | Fortaleza |
| Caio | Fortaleza |

Cada pedaço é opcional, menos `SELECT`. A ordem em que você **escreve** é fixa: `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT`.

### 3. Filtros que você vai usar toda hora

```sql
-- vários critérios
SELECT nome, preco FROM produtos
WHERE categoria = 'eletronicos' AND preco < 100
ORDER BY preco DESC;                       -- Fone 80, Mouse 60

-- lista de valores e faixa de datas
SELECT id, status FROM pedidos
WHERE status IN ('pago', 'pendente')
  AND criado_em BETWEEN '2025-05-01' AND '2025-05-31';   -- pedidos 10 e 11

-- começa com C (o % significa "qualquer coisa")
SELECT nome FROM produtos WHERE nome LIKE 'C%';          -- Caderno, Caneta

-- os 3 mais caros
SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 3;

-- valores distintos e colunas calculadas
SELECT DISTINCT cidade FROM clientes;
SELECT nome, preco * 0.9 AS preco_promo FROM produtos WHERE categoria = 'papelaria';
```

### 4. NULL: o valor que não é valor

`NULL` quer dizer "não sei" ou "não existe". Ele se comporta diferente de tudo:

- `preco = NULL` **nunca** é verdadeiro. Use `preco IS NULL` ou `preco IS NOT NULL`.
- `COUNT(*)` conta linhas; `COUNT(preco)` ignora as linhas em que `preco` é NULL.
- `NULL + 5` é NULL. Use `COALESCE(preco, 0)` para trocar NULL por um valor padrão.

Por isso o esquema da loja usa `NOT NULL` na maioria das colunas: se o dado é obrigatório, o banco recusa a linha sem ele.

### 5. A ordem em que o banco pensa

Você escreve `SELECT` primeiro, mas o banco **executa** assim: `FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`. Por isso um apelido criado no `SELECT` (como `preco_promo`) não pode ser usado no `WHERE`. Guarde essa ordem: ela explica metade dos erros de iniciante.

## Trade-offs

- **`SELECT *` é prático no teste e ruim em produção.** Traz colunas que você não usa (mais rede, mais memória) e quebra quando alguém adiciona uma coluna. Liste as colunas.
- **`LIKE '%texto%'`** (com `%` no começo) obriga o banco a olhar a tabela inteira. Para busca de texto de verdade existem índices próprios (lição de índices).
- **Sem `ORDER BY`, a ordem não é garantida**, mesmo que pareça estável no seu teste.
- **Tipos importam.** Dinheiro em `NUMERIC` (ou em centavos inteiros), nunca em `FLOAT`, que acumula erro de arredondamento.

## Na entrevista

Quando você desenhar o banco, escreva o esquema e **a consulta mais comum**. Por exemplo, no encurtador de URL: `SELECT url_original FROM links WHERE codigo = 'aB3xK9q'`. Ela mostra que toda leitura é por uma coluna só, e isso justifica o índice (ou a chave primária) nessa coluna. Quem mostra a consulta mostra que entendeu o acesso.

## Pratique

Rode o script da loja e escreva as consultas abaixo (as respostas estão entre parênteses; tente antes de olhar).

1. Os clientes de **Recife**. (Bia e Edu)
2. Os produtos de papelaria **ou** de acessórios, do mais caro para o mais barato. (Mochila, Caderno, Caneta)
3. Os pedidos **cancelados ou pendentes**. (12 e 14)
4. O produto **mais barato** (use `ORDER BY` e `LIMIT 1`). (Caneta)
5. Quantos clientes existem? Quantas **cidades diferentes**? (5 e 3)
