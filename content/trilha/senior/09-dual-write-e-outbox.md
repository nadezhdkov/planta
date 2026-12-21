---
title: Dual write e Transactional Outbox
resumo: "Gravar no banco e publicar uma mensagem não é atômico. Como o outbox (e o CDC) evita dados inconsistentes."
videos: outbox
quiz:
  - pergunta: "O cadastro grava o usuário no banco e depois publica 'usuario_criado' no Kafka. O processo cai entre as duas operações. O que acontece?"
    opcoes: ["O banco desfaz o usuário", "O usuário existe, mas nenhum e-mail de boas-vindas é enviado", "O Kafka desfaz o usuário", "Nada, é atômico"]
    certa: 1
    porque: "O banco e o Kafka são sistemas diferentes: o commit de um não envolve o outro. É o dual write."
  - pergunta: "Por que colocar o publish do Kafka dentro da transação do banco não resolve?"
    opcoes: ["Porque o Kafka é lento", "Porque o Kafka não participa da transação: a mensagem pode sair e o commit falhar depois", "Porque o banco não aceita", "Porque transações não existem em SQL"]
    certa: 1
    porque: "Se o commit falhar depois do envio, o usuário não existe, mas o evento já foi publicado."
  - pergunta: "No Transactional Outbox, o que vai dentro da transação?"
    opcoes: ["Só a mensagem no Kafka", "A gravação do dado e uma linha na tabela outbox com status pendente", "Só a tabela outbox", "O envio de e-mail"]
    certa: 1
    porque: "As duas gravações são do mesmo banco e valem juntas. Um processo separado envia as pendentes depois."
---

## Em uma frase

**Dual write** é gravar em dois sistemas diferentes sem garantia de que as duas gravações aconteçam juntas; o **Transactional Outbox** resolve guardando a mensagem no próprio banco, na mesma transação do dado.

## Por que isso existe

Um cadastro faz duas coisas: salva o usuário e avisa o resto do sistema (mandar e-mail, criar perfil, atualizar a busca). O código parece correto:

```
salvar_usuario()      // banco
publicar_evento()     // Kafka, fila, cache, API de e-mail
```

No caminho feliz funciona. Mas se o servidor cair **entre** as duas linhas, ou a fila estiver fora do ar, o usuário fica salvo e ninguém é avisado. No caminho inverso (publica antes e o banco falha), o e-mail de boas-vindas chega para uma conta que **não existe**. O erro é difícil de investigar em produção, porque o código "está certo" e a falha acontece raramente.

## Analogia

Escrever uma carta e anotar no caderno "carta enviada". Se você anota antes de ir ao correio e perde o ônibus, o caderno mente. Se você vai ao correio e esquece de anotar, manda duas cartas depois. A solução: **primeiro escrever no caderno o que precisa ser enviado** (tudo de uma vez, junto com o resto do trabalho) e deixar um carteiro conferir o caderno e entregar, marcando "entregue" **depois** que o correio confirmar.

## Como funciona

**Por que a transação do banco não basta.** O banco só garante atomicidade **dentro dele**. Se você envolver o publish numa transação, a mensagem pode sair e o `COMMIT` falhar logo depois. O resultado é o mesmo: inconsistência. Isso vale para qualquer combinação de banco com cache, Elasticsearch, fila ou API de terceiros.

**Transactional Outbox, passo a passo:**

1. Na **mesma transação**, grave o dado e uma linha numa tabela `outbox`:

```sql
BEGIN;
  INSERT INTO usuarios (id, email, senha_hash) VALUES (7, 'ana@x.com', '...');
  INSERT INTO outbox (tipo, payload, status)
  VALUES ('usuario_criado', '{"usuario_id": 7}', 'pendente');
COMMIT;      -- os dois, ou nenhum
```

2. Um processo separado (o **outbox consumer**) consulta periodicamente as linhas pendentes, em ordem, com limite:

```sql
SELECT id, tipo, payload FROM outbox WHERE status = 'pendente' ORDER BY id LIMIT 100;
```

3. Envia cada uma para a fila (Kafka, RabbitMQ, SQS).
4. **Só depois** de o envio confirmar, marca a linha como `processado`. Se o envio falhar, a linha continua pendente e é reenviada.

**Alternativa sem consulta periódica: CDC.** Uma ferramenta como o **Debezium** lê o **log de transações** do banco (o WAL do PostgreSQL) e publica cada mudança da tabela `outbox` no Kafka automaticamente (via Kafka Connect). Menos código seu, mais infraestrutura para operar.

## Trade-offs

- **Entrega "pelo menos uma vez".** Se o consumer enviar e cair antes de marcar `processado`, a mensagem vai de novo. Quem recebe precisa ser **idempotente** (tratar a mensagem repetida sem efeito duplo), por exemplo guardando o `id` do evento já processado.
- **Atraso.** O envio acontece depois do commit, em segundos ou milissegundos. O resto do sistema tem **consistência eventual**.
- **Ordem.** Ler por `id` mantém a ordem de uma única tabela. Para garantir ordem por entidade em vários consumers, particione a fila pela chave da entidade.
- **A tabela cresce.** Apague ou arquive linhas já processadas.
- **Custo extra no banco.** Cada escrita faz uma inserção a mais e a consulta periódica pesa. Em volume alto, prefira CDC.
- **Quando não precisa.** Se você pode aceitar perder o aviso de vez em quando (um contador de visitas, um log), ou se o consumidor consegue **reconstruir** o estado a partir do banco, o outbox é exagero.

## Na entrevista

Sempre que o desenho tiver uma seta do banco para uma fila (busca, e-mail, notificação, CQRS), diga: "aqui há **dual write**. Resolvo com **outbox** (ou Debezium), e o consumidor é idempotente". É uma das perguntas que mais derrubam candidatos, e responder antes de ser perguntado mostra experiência. O mesmo vale ao sincronizar o Elasticsearch com o PostgreSQL ou o banco de leitura de um CQRS.

## Pratique

1. Crie as tabelas `usuarios` e `outbox` num PostgreSQL local e rode a transação do exemplo.
2. Escreva (em qualquer linguagem) um loop do consumer: lê pendentes, "envia" (imprima na tela) e marca `processado`. Faça o envio falhar de propósito em 30% das vezes e confira que nada se perde.
3. Faça o envio **funcionar** mas mate o programa antes de marcar `processado`. Reinicie. O que acontece? Como o destino se protege da duplicata?
4. Desenhe no **draw.io** o fluxo cadastro → banco → outbox → Kafka → serviço de e-mail, marcando onde estão o commit e o ponto de falha.
