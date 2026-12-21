---
title: Eventos, filas e mensageria
resumo: Como deixar trabalho para depois, avisar vários serviços e lidar com mensagens repetidas.
videos: eventos
pratica: queue-smoothing
quiz:
  - pergunta: "Três trabalhadores dividem uma fila de etiquetas. Quem deve imprimir uma etiqueta em uma tentativa normal?"
    opcoes: ["Todos os três", "Um dos três", "Só quem criou a mensagem", "Ninguém até a fila encher"]
    certa: 1
    porque: "Na mesma fila os consumidores disputam tarefas. Uma entrega repetida ainda precisa de cuidado."
  - pergunta: "Estoque e fidelidade precisam receber cada aviso de venda. Qual desenho combina com isso?"
    opcoes: ["Uma fila com os dois competindo", "Uma tabela sem histórico", "Um único consumidor escolhido por sorteio", "Um tópico com uma assinatura para cada serviço"]
    certa: 3
    porque: "Cada assinatura recebe os avisos do tópico e pode avançar no próprio ritmo."
  - pergunta: "Um consumidor gravou pontos e caiu antes de confirmar a mensagem. Como evitar pontos em dobro?"
    opcoes: ["Aumentar o tempo de espera", "Reiniciar todos os consumidores", "Registrar o código do evento junto com o crédito na mesma transação", "Diminuir a fila"]
    certa: 2
    porque: "Ao receber o mesmo código de novo, o consumidor consegue reconhecer que aquele crédito já foi feito."
---

## Em uma frase

A **mensageria** permite que uma parte do sistema deixe uma mensagem para outra processar quando puder.

## Por que isso existe

Você compra um tênis. O pagamento foi aprovado e a loja registrou a venda. Agora ela precisa preparar a etiqueta, atualizar seus pontos e mandar um e-mail. Faz sentido deixar você olhando uma tela de carregamento até a impressora do depósito ficar livre?

A loja pode confirmar a compra assim que a parte essencial estiver salva. O restante acontece em segundo plano. Se a impressora parar, as etiquetas ficam esperando. Você ainda consegue consultar o pedido.

## Analogia

Na praça de alimentação, os cozinheiros pegam comandas de uma pilha. Cada comanda vai para um cozinheiro. Já um aviso no alto-falante chega a todos os restaurantes que estão ouvindo.

O livro de ocorrências é diferente dos dois. Quem chega no turno da noite pode voltar algumas páginas e ler o que aconteceu de manhã.

## Como funciona

Uma **mensagem** pode pedir uma ação, como "imprima a etiqueta 52". Pode também contar algo que já aconteceu, como "o pedido 52 foi pago". Esse segundo tipo é um **evento**.

Quem envia é o **produtor**. Quem recebe e faz o trabalho é o **consumidor**. Um programa que fica buscando trabalho em segundo plano também é chamado de **worker**.

```
[API] --> [Fila de etiquetas] --> [Worker] --> [Impressora]

                               +--> [Estoque]
[API] --> [Tópico de vendas] --+
                               +--> [Fidelidade]
```

Na **fila**, vários workers podem dividir o trabalho. Um pega a próxima etiqueta disponível e confirma quando termina. Na **publicação e assinatura** (pub/sub), o produtor publica em um canal chamado tópico. Cada assinatura interessada recebe sua própria entrega. Estoque e fidelidade precisam saber da mesma venda.

Em um **log de eventos**, como os usados pelo Kafka, as mensagens ficam registradas em sequência dentro de cada partição. Cada grupo de consumidores marca a posição até onde leu. Enquanto as mensagens estiverem guardadas, um grupo pode voltar a uma posição anterior e refazer um relatório. A ordem entre partições diferentes pode variar.

E se o worker cair? Na entrega **pelo menos uma vez** (at-least-once), uma mensagem sem confirmação pode voltar. Pense no crédito de pontos.

1. O consumidor recebe o evento 98 e soma dez pontos.
2. Ele cai depois de salvar o crédito e antes de confirmar a mensagem.
3. Outro consumidor recebe o evento 98. Se somar de novo, a pessoa ganha vinte pontos.

Para tornar a operação **idempotente**, repetir a mesma mensagem precisa produzir o mesmo efeito final. Grave o código do evento em uma coluna com regra de unicidade e some os pontos na mesma transação. Se aquele código já entrou, pule o crédito e confirme a mensagem.

## Trade-offs: quanto trabalho pode esperar?

| Necessidade | Escolha | Custo |
|---|---|---|
| Dividir tarefas | Fila | A entrega pode atrasar |
| Avisar vários interessados | Pub/sub | Cada assinatura precisa acompanhar suas falhas |
| Reler o histórico | Log | Guardar mensagens ocupa espaço |

Uma fila ajuda a absorver picos curtos. Se chegam 400 tarefas por segundo e saem 300 o dia todo, a fila cresce 100 tarefas por segundo até encher. E se a tela precisa saber agora se o pagamento passou, confirmar que uma mensagem entrou na fila ainda deixa a pergunta em aberto.

## Aprofunde: por que trocar chamadas HTTP por eventos

Num marketplace, o serviço de **pedidos** chama, em sequência e por HTTP, estoque, notificação, nota fiscal e expedição. Os problemas aparecem rápido:

- **Latência somada.** 380 ms do estoque + 420 ms da notificação + 2,5 s da nota fiscal (que fala com a prefeitura) são **3,5 segundos** de espera para a pessoa.
- **Efeito cascata.** Se a nota fiscal cai, o pedido dá timeout e a falha sobe para quem depende dele.
- **Desfazer é difícil.** Se o quarto passo falha, os três primeiros precisam ser revertidos (padrão **Saga**, com código manual).
- **Black Friday.** Cada pedido gera outras chamadas (100 mil viram 500 mil) e escalar tudo junto só adia o problema. O auto scaling reage tarde: quando as máquinas sobem, as requisições já se perderam.
- **Acoplamento.** Mudar um endpoint quebra os vizinhos: um **monólito distribuído**.

**Na arquitetura orientada a eventos**, o pedido publica o fato "**pedido criado**" num broker (RabbitMQ, Kafka, EventBridge) e responde. Estoque, notificação e nota fiscal **reagem** cada um no seu ritmo. A expedição não reage ao pedido criado, e sim a "**nota fiscal emitida**", porque a regra de negócio exige nota antes do envio. O broker **absorve o pico** e você escala só os consumidores que estão acumulando mensagens. Um serviço novo (recomendações, por exemplo) entra apenas escutando um evento que já existe.

**Nomeie eventos no passado** (`PedidoCriado`, `NotaFiscalEmitida`), porque são fatos. Modele-os com DDD (veja a lição de monólito) e *Event Storming*. Eventos não servem a sistemas pequenos nem a times sem maturidade: sem domínio bem conhecido, você cria um labirinto de mensagens. E chamadas HTTP pontuais (como webhooks) continuam existindo; o **núcleo** é que passa a ser orientado a eventos.

## Na entrevista

Mostre onde o consumidor confirma a mensagem. Quem entrevista pode perguntar sobre uma mensagem inválida que falha sempre. Depois de algumas tentativas, separe essa mensagem para análise e avise o time. Acompanhe a idade da mensagem mais antiga. Uma fila pequena também pode esconder um pedido parado há horas.

## Pratique

Abra **Filas absorvem picos** e aperte **Rodar**.

1. Observe a **Fila** durante uma rajada de 1.200 pedidos por segundo e nos oito segundos seguintes. Entre rajadas, chegam 150 pedidos por segundo. O **Worker** consegue processar até 450 por segundo.
2. Reduza a **Capacidade** do worker para 200. Compare o tamanho da fila no fim de três ciclos de dez segundos.
3. Volte para 450. Veja quanto tempo leva para esvaziar a fila sem passar da capacidade de 500 do banco.
