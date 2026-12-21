---
title: "Modelagem: chaves, relações e normalização"
resumo: "Desenhar as tabelas certas: chave primária, chave estrangeira, relações 1:N e N:N, e quando repetir dados de propósito."
quiz:
  - pergunta: "Um pedido tem vários produtos e um produto aparece em vários pedidos. Como modelar?"
    opcoes: ["Uma coluna 'produtos' em pedidos com os nomes separados por vírgula", "Uma tabela intermediária (itens) com pedido_id e produto_id", "Uma tabela por pedido", "Repetir o pedido em cada linha de produto"]
    certa: 1
    porque: "Relação muitos-para-muitos vira uma tabela de ligação com duas chaves estrangeiras, e o par (pedido, produto) é a chave primária."
  - pergunta: "O que a chave estrangeira (FOREIGN KEY) garante?"
    opcoes: ["Que a consulta é rápida", "Que o valor aponta para uma linha que existe na outra tabela", "Que o dado é criptografado", "Que não há duplicatas"]
    certa: 1
    porque: "O banco recusa um pedido com cliente_id 999 se não existe o cliente 999. A integridade fica no banco, não só no código."
  - pergunta: "Por que guardar preco_unit dentro de itens, se o produto já tem um preço?"
    opcoes: ["Foi esquecimento", "O preço do produto muda; o pedido precisa lembrar quanto custou NAQUELE dia", "Para economizar espaço", "O banco exige"]
    certa: 1
    porque: "Repetir o dado é correto quando ele é um fato histórico. É uma cópia consciente, não um erro de normalização."
---

## Em uma frase

**Modelar** é decidir quais tabelas existem, o que identifica cada linha (chave primária) e como as tabelas se apontam (chave estrangeira), sem repetir dados à toa.

## Por que isso existe

Imagine guardar tudo numa planilha só: cada pedido repete o nome, a cidade e o e-mail do cliente. Quando a Ana muda de cidade, você corrige 40 linhas e esquece 2. Agora o sistema tem duas verdades. Modelar bem faz cada fato morar **em um lugar só**, e o banco ajuda a manter isso (com chaves e restrições).

## Analogia

Uma biblioteca. O livro tem um **código de tombo** único (chave primária). A ficha de empréstimo não copia o título e o autor do livro: ela anota só o código de tombo (chave estrangeira). Se o título for corrigido no catálogo, todas as fichas já mostram certo.

## Como funciona

### Chave primária (PK)

Identifica **uma** linha, para sempre. Não repete e não é NULL. Costuma ser um número gerado pelo banco (`id`) ou um UUID. Em `itens`, o par `(pedido_id, produto_id)` é a chave: o mesmo produto não aparece duas vezes no mesmo pedido.

### Chave estrangeira (FK)

Uma coluna que **aponta** para a chave de outra tabela.

```sql
CREATE TABLE pedidos (
  id         INTEGER PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id),   -- FK
  ...
);
```

Com a FK, `INSERT INTO pedidos ... cliente_id = 999` falha se não existe o cliente 999. E apagar um cliente que tem pedidos é recusado (ou você define `ON DELETE CASCADE`/`SET NULL`, com cuidado).

### Os três tipos de relação

| Relação | Exemplo | Como fica |
|---|---|---|
| **1 para N** | Um cliente tem vários pedidos | FK no lado "N": `pedidos.cliente_id` |
| **N para N** | Pedidos têm vários produtos e vice-versa | Tabela de ligação: `itens(pedido_id, produto_id)` |
| **1 para 1** | Cliente e seu perfil detalhado | FK única, ou as colunas na mesma tabela |

### Normalização, em linguagem simples

- **Cada coluna guarda um valor só.** Nada de `produtos = 'Caderno, Caneta'` (isso impede buscar, somar e indexar).
- **Cada tabela fala de uma coisa só.** Cidade do cliente fica em `clientes`, não em `pedidos`.
- **Uma coluna não-chave depende da chave inteira e de nada além dela.** Se `pedidos` tivesse `cidade_do_cliente`, ela dependeria do cliente, não do pedido. Está no lugar errado.

O resultado são tabelas pequenas, sem repetição, onde corrigir um dado é mexer em uma linha.

### Quando repetir o dado é certo

`itens.preco_unit` repete o preço do produto, de propósito. Se o Caderno subir de R$ 20 para R$ 25 amanhã, os pedidos antigos **precisam** continuar mostrando 20, porque foi o que o cliente pagou. O mesmo vale para o endereço de entrega num pedido. Repetir um **fato histórico** é correto; repetir um dado **atual** (o nome do cliente) é bagunça.

### Restrições que protegem você

```sql
preco  NUMERIC(10,2) NOT NULL CHECK (preco >= 0)        -- não aceita preço negativo
status TEXT NOT NULL CHECK (status IN ('pendente','pago','cancelado'))
email  TEXT NOT NULL UNIQUE                              -- não aceita e-mail repetido
```

Uma regra que o banco garante vale para **todos** os programas que escrevem nele (a API, o script de migração, o analista que abriu o console). Uma regra só no código vale só até alguém esquecer dela.

## Trade-offs

- **Normalizar deixa a escrita simples e a leitura mais cara** (mais JOINs). **Desnormalizar** faz o contrário. Em um sistema com 100 leituras para 1 escrita, é comum manter o banco normalizado como fonte da verdade e criar uma cópia desnormalizada para ler (veja **CQRS**).
- **ID sequencial ou UUID?** O sequencial é pequeno e rápido de indexar, mas é previsível (alguém troca `/pedido/10` por `/pedido/11`) e atrapalha quando vários bancos geram IDs ao mesmo tempo. UUIDs (ou IDs do tipo Snowflake) evitam isso, ao custo de ocupar mais espaço. O encurtador de URL mostra os dois lados.
- **Chave natural ou artificial?** Usar o e-mail como chave parece lógico até a pessoa trocar de e-mail. Prefira um `id` estável e deixe o e-mail com `UNIQUE`.
- **Apagar de verdade ou marcar como apagado?** `deleted_at` (soft delete) preserva o histórico e permite desfazer, mas toda consulta precisa lembrar do filtro `WHERE deleted_at IS NULL`.
- **FKs custam um pouco por escrita** (o banco confere). Alguns sistemas com sharding as removem e conferem no código. Isso é uma troca consciente, não o padrão.

## Na entrevista

Desenhe 2 a 4 tabelas, marque PK e FK, e diga **qual coluna tem índice** e por quê. Exemplo, para um app de reservas: `usuarios(id PK, email UNIQUE)`, `eventos(id PK, nome, data)`, `ingressos(id PK, evento_id FK, assento, status)` com `UNIQUE (evento_id, assento)` para impedir vender o mesmo assento duas vezes. Uma `UNIQUE` bem posta resolve uma condição de corrida inteira (veja a lição de transações).

## Pratique

1. Na loja, tente `INSERT INTO pedidos VALUES (99, 999, '2025-07-01', 'pago')`. O banco recusa? Por quê? (No SQLite, ligue com `PRAGMA foreign_keys = ON;` antes.)
2. Tente inserir um produto com preço `-5` e um pedido com status `'enviado'`. Quais restrições barram?
3. Desenhe, em papel, as tabelas de um **sistema de biblioteca** (livros, sócios, empréstimos). Quais relações são 1:N e quais são N:N? Onde fica cada FK?
4. Escreva o `CREATE TABLE` de `avaliacoes` (um cliente avalia um produto de 1 a 5 e só pode avaliar uma vez cada produto).
