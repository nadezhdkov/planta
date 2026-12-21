---
title: Transações e concorrência
resumo: "ACID na prática, BEGIN/COMMIT/ROLLBACK, isolamento e como impedir venda dupla, saldo errado e deadlock."
quiz:
  - pergunta: "Transferir R$ 100 de Ana para Bia são dois UPDATEs. Por que ficam dentro de uma transação?"
    opcoes: ["Para ficar mais rápido", "Para que ou os dois acontecem, ou nenhum (se cair no meio, tudo é desfeito)", "Para evitar o uso de índices", "Para o banco ordenar os resultados"]
    certa: 1
    porque: "É a atomicidade: sem ela, uma queda entre os dois comandos tira dinheiro de uma conta e não coloca na outra."
  - pergunta: "Duas pessoas compram o último ingresso ao mesmo tempo. Qual solução garante que só uma consegue?"
    opcoes: ["SELECT para ver se há vaga e depois UPDATE", "UPDATE ... SET qtd = qtd - 1 WHERE id = ? AND qtd >= 1 e conferir as linhas afetadas", "Reiniciar o servidor", "Mostrar um aviso na tela"]
    certa: 1
    porque: "Conferir e baixar numa operação só elimina a brecha entre o SELECT e o UPDATE em que a outra pessoa entra."
  - pergunta: "Duas transações esperam uma pela outra, cada uma segurando a linha que a outra quer. Como se chama isso?"
    opcoes: ["Rollback", "Deadlock", "Commit", "Cache miss"]
    certa: 1
    porque: "O banco detecta o ciclo, derruba uma das transações com erro e a outra segue. Seu código deve estar pronto para tentar de novo."
  - pergunta: "A compra foi confirmada (COMMIT) e um segundo depois o servidor do banco ficou sem energia. Qual letra do ACID garante que a compra não se perdeu?"
    opcoes: ["Atomicidade", "Consistência", "Isolamento", "Durabilidade"]
    certa: 3
    porque: "Durabilidade: antes de responder ao COMMIT, o banco grava a mudança num log em disco (o WAL, no PostgreSQL). Ao religar, ele refaz o que estava no log."
  - pergunta: "Você roda um UPDATE solto no psql, sem BEGIN, e ele dá certo. O que aconteceu?"
    opcoes: ["Nada foi gravado até você digitar COMMIT", "O autocommit transformou o comando numa transação própria e confirmou na hora", "O banco ignorou o comando", "O comando ficou numa fila"]
    certa: 1
    porque: "Com autocommit ligado (o padrão do PostgreSQL e da maioria dos drivers), cada comando fora de um BEGIN é uma transação de um comando só."
---

## Em uma frase

Uma **transação** agrupa várias operações num bloco "tudo ou nada", e o **isolamento** define o quanto transações simultâneas enxergam o trabalho umas das outras.

## Por que isso existe

Em um sistema real, dezenas de pessoas escrevem ao mesmo tempo e os servidores caem sem avisar. Sem transações, você teria dinheiro que sai de uma conta e some, estoque negativo, pedidos sem itens. Transação é a promessa de que o banco, mesmo assim, continua **coerente**.

## Analogia

Uma ida ao caixa para pagar um boleto: o atendente confere o boleto, tira o dinheiro da sua conta e carimba o comprovante. Se faltar luz no meio, ou **tudo** vale, ou **nada** vale: ninguém sai com o dinheiro debitado e sem comprovante. E enquanto ele atende você, o outro caixa não mexe na mesma conta.

## Como funciona

### ACID, em quatro linhas

- **A**tomicidade: tudo ou nada.
- **C**onsistência: as regras do banco (`CHECK`, `UNIQUE`, FK) continuam valendo depois de cada transação.
- **I**solamento: transações ao mesmo tempo não se atrapalham (na medida do nível escolhido).
- **D**urabilidade: o que foi confirmado (`COMMIT`) sobrevive a uma queda.

### BEGIN, COMMIT, ROLLBACK

```sql
BEGIN;
  UPDATE contas SET saldo = saldo - 100 WHERE id = 1 AND saldo >= 100;
  UPDATE contas SET saldo = saldo + 100 WHERE id = 2;
COMMIT;        -- ou ROLLBACK; para desfazer tudo
```

Se a conexão cair antes do `COMMIT`, o banco desfaz sozinho. No código de aplicação, o padrão é: abre transação, faz tudo, `COMMIT` se deu certo, `ROLLBACK` na exceção.

### Autocommit

Por padrão, o PostgreSQL e a maioria dos drivers trabalham com **autocommit**: cada comando que você manda **fora** de um `BEGIN` vira uma transação de um comando só, confirmada na hora. Por isso um `UPDATE` solto no `psql` já fica gravado.

O perigo aparece quando a operação tem **vários** comandos. Com autocommit, dois `UPDATE`s da transferência viram duas transações independentes: se a aplicação cair entre eles, o primeiro fica gravado e o segundo não. Quando os comandos precisam andar juntos, abra a transação explicitamente (`BEGIN`, ou `@Transactional` no Spring, ou `conn.setAutoCommit(false)` no JDBC).

### Como isso cai na entrevista: 4 perguntas, 4 letras

A pergunta de transação muda de forma, mas quase sempre testa **uma** das quatro letras. Reconheça qual é e a resposta sai:

| Se perguntarem… | É a letra… | Responda com |
|---|---|---|
| "A compra mexe em várias tabelas. Como evitar dado pela metade se falhar no meio?" | **A**tomicidade | transação: `BEGIN` … `COMMIT`, `ROLLBACK` no erro |
| "Como garantir que nunca fique um produto com estoque negativo?" | **C**onsistência | regra no banco: `CHECK (qtd >= 0)`, `UNIQUE`, chave estrangeira |
| "Como impedir que duas pessoas comprem o último ingresso ao mesmo tempo?" | **I**solamento | `UPDATE` condicional, `FOR UPDATE` ou nível de isolamento mais forte |
| "Como o banco garante que uma compra confirmada não some numa queda de energia?" | **D**urabilidade | o `COMMIT` só responde depois de gravar no log em disco (WAL) |

### Condições de corrida: o que dá errado sem cuidado

**Venda dupla (check-then-act):**

```
A: SELECT qtd FROM estoque WHERE produto_id=1   -> 1
B: SELECT qtd FROM estoque WHERE produto_id=1   -> 1
A: UPDATE estoque SET qtd = 0 ...               -> vendeu
B: UPDATE estoque SET qtd = 0 ...               -> vendeu de novo!
```

**Três remédios, do mais simples ao mais pesado:**

1. **Operação condicional única** (preferida): `UPDATE estoque SET qtd = qtd - 1 WHERE produto_id = 1 AND qtd >= 1;` e confira se **1 linha** foi afetada. Zero linhas = perdeu a disputa.
2. **Restrição do banco:** uma `UNIQUE (evento_id, assento)` torna impossível inserir a mesma reserva duas vezes. A segunda inserção falha, e você trata o erro.
3. **Bloqueio explícito:** `SELECT ... FOR UPDATE` trava as linhas lidas até o fim da transação; quem chegar depois **espera**. Resolve fluxos complexos, mas segura a linha e pode causar espera longa e deadlock.

### Níveis de isolamento (visão prática)

Cada nível impede um tipo de **anomalia** (o nome em inglês é o que aparece nas entrevistas):

- **Leitura suja** (*dirty read*): ler o que outra transação escreveu e ainda não confirmou.
- **Leitura não repetível** (*non-repeatable read*): ler a mesma linha duas vezes e receber valores diferentes.
- **Leitura fantasma** (*phantom read*): repetir uma consulta e aparecerem linhas novas.

| Nível | O que impede | Observação |
|---|---|---|
| **Read Uncommitted** | quase nada | permite leitura suja; o PostgreSQL trata como Read Committed |
| **Read Committed** (padrão do PostgreSQL) | leitura suja | duas leituras seguidas podem dar valores diferentes |
| **Repeatable Read** | a mesma leitura mudar dentro da transação | no PostgreSQL, uma transação pode falhar ao escrever sobre dado alterado e precisa tentar de novo |
| **Serializable** | todas as anomalias: o resultado é como se rodassem uma de cada vez | o mais seguro e o mais custoso; exige repetir transações que falham |

Quanto mais forte o nível, mais coordenação e menos concorrência. Quase todo sistema usa o padrão e resolve os pontos críticos com `UPDATE` condicional, `UNIQUE` ou `FOR UPDATE`.

### Atualização perdida (lost update)

```
A lê saldo = 100       B lê saldo = 100
A grava saldo = 150    B grava saldo = 130   -> o +50 de A sumiu
```

Evite escrevendo `SET saldo = saldo + 50` (o banco aplica sobre o valor **atual**) em vez de ler, calcular no código e gravar. Ou use uma coluna `versao` (bloqueio otimista): `UPDATE ... SET ..., versao = versao + 1 WHERE id = ? AND versao = 7`; zero linhas afetadas significa que alguém mudou antes, então releia e tente de novo.

### Deadlock

A trava a linha 1 e quer a 2; B trava a linha 2 e quer a 1. Ninguém avança. O banco detecta, **cancela uma** e devolve erro. Como se prevenir: sempre travar as linhas **na mesma ordem** (por `id` crescente), manter a transação **curta** e **tentar de novo** quando o erro vier.

### Transação não atravessa sistemas

O `COMMIT` só vale **dentro do banco**. Se, depois de gravar o pedido, você publica uma mensagem no Kafka ou chama uma API de e-mail, essa segunda parte **não** participa da transação. É o problema do **dual write**. A saída é o **Transactional Outbox**: gravar a mensagem numa tabela `outbox` **na mesma transação** do pedido e deixar outro processo enviá-la depois.

```sql
BEGIN;
  INSERT INTO pedidos (id, cliente_id, criado_em, status) VALUES (20, 1, '2025-07-01', 'pendente');
  INSERT INTO outbox (tipo, payload, status) VALUES ('pedido_criado', '{"pedido_id":20}', 'pendente');
COMMIT;      -- os dois, ou nenhum
```

## Trade-offs

- **Transação longa é cara:** segura bloqueios, impede a limpeza de versões antigas (VACUUM) e aumenta a chance de deadlock. Nunca deixe uma transação aberta enquanto chama uma API externa ou espera uma pessoa clicar.
- **Isolamento forte** dá segurança e custa vazão; **isolamento fraco** dá vazão e exige que você pense nas anomalias. Escolha pelo risco do dado: saldo bancário não é contagem de curtidas.
- **Transações distribuídas** (entre bancos ou serviços) são caras e frágeis. Em microsserviços se usa o padrão **Saga** (passos com ações de desfazer) e consistência eventual. Se você precisa de transação entre dois "serviços", talvez eles sejam um só.
- **Réplicas de leitura** podem estar um pouco atrasadas: uma leitura logo depois da escrita pode não ver o dado novo. Para "ler o que acabei de gravar", leia no primário.
- **Bancos NoSQL** variam: alguns têm transações limitadas ou só dentro de uma partição. Confirme o que cabe numa transação antes de apostar nela.

## Na entrevista

Para "não pode vender duas vezes", "não pode sacar mais que o saldo" ou "o pedido precisa criar itens e baixar estoque juntos", responda em três passos: **(1)** quais operações precisam ser atômicas; **(2)** qual mecanismo (`UPDATE` condicional, `UNIQUE`, transação, `FOR UPDATE`); **(3)** o que acontece quando perde a disputa (devolve erro 409, tenta de novo, entra numa fila). Em fluxos que tocam outro sistema, fale em **outbox** e **idempotência**.

## Pratique

1. Abra duas sessões do `psql` e faça um `SELECT ... FOR UPDATE` na mesma linha em ambas. O que a segunda sessão faz? E quando a primeira dá `COMMIT`?
2. Crie `contas(id, saldo CHECK (saldo >= 0))`. Tente transferir mais do que o saldo dentro de `BEGIN`. Qual erro aparece, e o que o `ROLLBACK` desfaz?
3. Provoque um deadlock com duas sessões: na A, atualize a conta 1 e depois a 2; na B, a 2 e depois a 1 (intercalando os comandos). Qual sessão o banco cancela?
4. Simule o **lost update**: duas sessões leem o saldo, calculam no "código" e gravam. Depois refaça com `SET saldo = saldo + 50`.
