---
title: 10 exercícios de SQL de entrevista
resumo: "Perguntas clássicas com resposta e o raciocínio por trás de cada uma, todas sobre a loja de exemplo."
quiz:
  - pergunta: "Para achar linhas duplicadas por e-mail, qual combinação resolve?"
    opcoes: ["GROUP BY email HAVING COUNT(*) > 1", "ORDER BY email LIMIT 1", "WHERE email IS NULL", "JOIN consigo mesmo sem condição"]
    certa: 0
    porque: "Agrupa por e-mail e mantém só os grupos com mais de uma linha."
  - pergunta: "Na pergunta 'quantos pedidos por cliente, incluindo quem tem zero', por que usar LEFT JOIN e COUNT(p.id)?"
    opcoes: ["O INNER JOIN esconderia quem não comprou, e COUNT(*) contaria 1 para o cliente sem pedidos", "É só estilo", "O LEFT JOIN é sempre mais rápido", "COUNT(p.id) soma os ids"]
    certa: 0
    porque: "O LEFT JOIN mantém o cliente sem pedido, e COUNT(p.id) ignora o NULL que vem da direita."
  - pergunta: "Qual é a primeira coisa a fazer numa pergunta de SQL na entrevista?"
    opcoes: ["Digitar a resposta sem falar", "Perguntar as tabelas, as chaves e o que fazer com empates e NULL", "Pedir para pular", "Decorar a sintaxe"]
    certa: 1
    porque: "Esclarecer o enunciado é metade da avaliação, igual em System Design."
---

## Em uma frase

Quase toda pergunta de SQL de entrevista é uma combinação de **filtrar, agrupar, juntar e numerar**, e dez exercícios cobrem a maior parte delas.

## Por que isso existe

Em processos seletivos de backend, a etapa técnica costuma ter uma ou duas consultas. O que se avalia não é a sintaxe decorada: é se você entende **a forma dos dados** (quantas linhas cada JOIN gera, onde NULL aparece) e se explica o raciocínio em voz alta. Praticar o molde de cada pergunta tira a pressão.

## Analogia

Treino de escalas no instrumento. Ninguém toca as escalas no show, mas quem as treinou toca qualquer música com mais calma.

## Como funciona

**Antes de escrever, pergunte:** quais são as tabelas e as chaves? Pode haver empate? E valores NULL? O resultado precisa incluir quem tem zero? Depois, escreva em etapas (um CTE por etapa) e teste com 2 ou 3 linhas na cabeça.

Use a loja de exemplo da lição 1 para conferir cada resposta.

**1. Clientes sem nenhum pedido.**

```sql
SELECT c.nome FROM clientes c
WHERE NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id);       -- Edu
```

**2. Pedidos por cliente, incluindo quem tem zero.**

```sql
SELECT c.nome, COUNT(p.id) AS pedidos
FROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id
GROUP BY c.id, c.nome;                      -- Ana 2, Bia 2, Caio 1, Duda 1, Edu 0
```

**3. Os 3 produtos mais caros.**

```sql
SELECT nome, preco FROM produtos ORDER BY preco DESC LIMIT 3;               -- Teclado, Mochila, Fone
```

Se perguntarem sobre **empates**, mude para `DENSE_RANK() OVER (ORDER BY preco DESC) <= 3` e mostre que pode voltar mais de 3 linhas.

**4. O segundo maior preço.**

```sql
SELECT MAX(preco) FROM produtos WHERE preco < (SELECT MAX(preco) FROM produtos);   -- 120
-- ou: SELECT DISTINCT preco FROM produtos ORDER BY preco DESC LIMIT 1 OFFSET 1;
```

**5. Linhas duplicadas.** (Exemplo: clientes com mais de um pedido.)

```sql
SELECT cliente_id, COUNT(*) FROM pedidos GROUP BY cliente_id HAVING COUNT(*) > 1;   -- 1 e 2
```

**6. O pedido mais recente de cada cliente.**

```sql
WITH r AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY cliente_id ORDER BY criado_em DESC) AS rn FROM pedidos
)
SELECT id, cliente_id, criado_em FROM r WHERE rn = 1;
```

**7. Receita por categoria, só de pedidos pagos.**

```sql
SELECT pr.categoria, SUM(i.quantidade * i.preco_unit) AS receita
FROM itens i
JOIN produtos pr ON pr.id = i.produto_id
JOIN pedidos  pe ON pe.id = i.pedido_id
WHERE pe.status = 'pago'
GROUP BY pr.categoria ORDER BY receita DESC;      -- papelaria 145, acessorios 120, eletronicos 80
```

**8. Produtos nunca vendidos.**

```sql
SELECT p.nome FROM produtos p
LEFT JOIN itens i ON i.produto_id = p.id
WHERE i.pedido_id IS NULL;                         -- Teclado
```

**9. Total acumulado de vendas por pedido.**

```sql
WITH t AS (SELECT pedido_id, SUM(quantidade * preco_unit) AS total FROM itens GROUP BY pedido_id)
SELECT pedido_id, total, SUM(total) OVER (ORDER BY pedido_id) AS acumulado FROM t;   -- 55, 175, 255, 355, 415, 485
```

**10. Clientes com o maior número de pedidos pagos.**

```sql
SELECT c.nome, COUNT(*) AS n
FROM clientes c JOIN pedidos p ON p.cliente_id = c.id
WHERE p.status = 'pago'
GROUP BY c.id, c.nome
HAVING COUNT(*) = (
  SELECT MAX(n) FROM (SELECT COUNT(*) AS n FROM pedidos WHERE status = 'pago' GROUP BY cliente_id) x
);                                                  -- Ana (2)
```

(Se o enunciado disser "o" cliente, e houver empate, **pergunte**.)

## Trade-offs

- **Resposta mais curta nem sempre é melhor.** Um CTE com três etapas é mais fácil de explicar e de corrigir do que uma subconsulta aninhada de uma linha só.
- **`NOT EXISTS` ou `LEFT JOIN ... IS NULL`?** Os dois estão certos e o otimizador costuma tratar parecido. Escolha o que você explica melhor. Evite `NOT IN (subconsulta)` quando a subconsulta puder devolver NULL: o resultado vira vazio.
- **Janela ou subconsulta?** A janela é mais legível para "top N por grupo". A subconsulta com `MAX` serve para o caso simples.
- **Velocidade importa menos que a correção no papel**, mas cite o índice que a consulta usaria. Isso conecta SQL com System Design.

## Na entrevista

Roteiro de 4 passos para qualquer pergunta: **(1)** repita o enunciado e esclareça empates, NULL e "incluir zeros"; **(2)** diga quais tabelas e que JOIN; **(3)** escreva por etapas e comente o que cada uma devolve; **(4)** diga como testaria e qual índice ajudaria. E, se o exercício parecer grande, resolva primeiro a versão pequena e depois generalize.

## Pratique

Sem consultar as respostas acima:

1. Os **3 clientes que mais gastaram** em pedidos pagos, com o valor. (Ana 175, Caio 100, Bia 70)
2. O **ticket médio** (média do total por pedido) dos pedidos pagos. (`(55+120+100+70)/4 = 86,25`)
3. Os clientes que compraram **papelaria e também eletrônicos**. (Bia e Caio, contando todos os pedidos; Ana comprou papelaria e acessórios, então fica de fora)
4. Para cada cliente, a **data do primeiro** e a do **último** pedido.
5. Os pedidos **cujo total é maior que a média** de todos os pedidos.
