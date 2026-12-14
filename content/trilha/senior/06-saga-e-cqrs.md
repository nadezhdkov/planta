---
title: Saga e CQRS
resumo: Como desfazer uma compra em etapas e preparar uma consulta rápida para acompanhar o pedido.
videos: saga-cqrs
quiz:
  - pergunta: "A reserva de estoque deu certo, mas o pagamento foi recusado em definitivo. Qual é uma compensação possível?"
    opcoes: ["Cobrar outra vez", "Liberar a reserva", "Apagar o histórico inteiro", "Marcar o pedido como enviado"]
    certa: 1
    porque: "Liberar os itens desfaz o efeito da reserva e preserva o registro do que ocorreu."
  - pergunta: "Quem decide a próxima etapa em uma saga orquestrada?"
    opcoes: ["Cada tela do app", "O banco de consultas", "Um coordenador do fluxo", "O último cliente atendido"]
    certa: 2
    porque: "O coordenador registra o andamento e pede a próxima ação ou uma compensação."
  - pergunta: "Por que uma tela com CQRS pode mostrar um pedido antigo?"
    opcoes: ["Toda leitura apaga uma escrita", "O app precisa de outra senha", "CQRS proíbe atualizações", "A cópia de leitura pode ainda não ter recebido a mudança"]
    certa: 3
    porque: "Se a atualização da consulta acontece em segundo plano, há um intervalo entre a gravação e a exibição."
---

## Em uma frase

Uma **saga** coordena uma operação feita em etapas por vários serviços. **CQRS** separa o jeito de mudar dados do jeito de consultá-los.

## Por que isso existe

Você comprou uma geladeira. A loja reservou a última unidade e recebeu o pagamento. Na hora de marcar a entrega, a transportadora informou que parou de atender seu bairro.

Se todas as mudanças estivessem dentro de uma única transação de banco, seria possível cancelar essa transação antes da confirmação. Aqui, estoque, pagamento e entrega têm bancos próprios. A cobrança já foi confirmada. Desfazer uma alteração no banco da loja não devolve o dinheiro.

E enquanto a equipe resolve isso, você vai abrir a página do pedido várias vezes. O que ela deve mostrar?

## Analogia

Pense em organizar uma viagem. Você reserva a pousada, compra a passagem e tenta alugar um carro. Se o carro for indispensável e não houver nenhum disponível, precisa cancelar a passagem e a pousada.

Cada empresa tem seu próprio prazo de devolução. Você guarda os comprovantes e marca em uma lista o que já conseguiu cancelar. Riscar a viagem da agenda não resolve as reservas.

## Como funciona

Uma **transação distribuída** tenta fazer vários participantes confirmarem uma mudança em conjunto. Isso exige que todos aceitem o protocolo de coordenação. Alguns podem ficar esperando a decisão com recursos presos. Uma transportadora externa talvez nem ofereça essa opção.

Na saga, cada serviço confirma uma **transação local**. Se uma etapa falhar em definitivo, outras ações compensam o que já aconteceu.

```
[Reservar] --> [Cobrar] --> [Agendar entrega]
                                          | entrega recusada
[Liberar estoque] <-- [Pedir estorno] <---+
```

A **compensação** é uma ação nova. O extrato pode mostrar a cobrança e, depois, a devolução. Se o pedido de estorno falhar, guarde o estado "estorno pendente". Tente de novo usando o mesmo código de operação para evitar duas devoluções. Avise o atendimento se a pendência passar do prazo.

Há dois jeitos comuns de organizar esse fluxo.

- Na **orquestração**, um coordenador registra a etapa atual e pede a próxima ação. Se ele reiniciar, consulta o registro para continuar de onde parou.
- Na **coreografia**, cada serviço reage a eventos. O serviço de estoque avisa que reservou o produto. O de pagamento recebe o aviso e faz a cobrança. Se a entrega for recusada, o serviço responsável pelo estorno reage ao aviso. Fica mais difícil enxergar o caminho completo quando há muitos participantes.

Agora pense na página do pedido. Para mostrar todos os detalhes, ela poderia consultar os três serviços a cada visita. Se um estiver lento, a tela inteira pode demorar.

Com **CQRS**, você separa os **comandos**, que pedem mudanças como cancelar a compra, das **consultas**, que só leem dados. Os dois lados podem começar no mesmo banco. Uma opção para uma tela muito acessada é montar uma tabela de leitura com produto, pagamento e entrega em uma linha por pedido. Se os serviços enviarem eventos para atualizar essa tabela, a tela pode mostrar "estorno pendente" até chegar o aviso de conclusão.

## Trade-offs: quando vale separar?

| Escolha | Ajuda quando | Cuidado |
|---|---|---|
| Saga | Serviços independentes já confirmam etapas próprias | Outras pessoas podem ver estados intermediários |
| CQRS com tabela de leitura | Muitas telas repetem a mesma consulta cara | A tabela pode ficar atrasada |

Você pode usar cada ideia sozinha. Para um cadastro simples com poucas consultas e um banco, comece com uma transação local e uma consulta direta. Evite manter duas versões dos dados sem um benefício que consiga medir.

## Na entrevista

Quem entrevista quer ver a diferença entre uma recusa e uma resposta perdida. Se a cobrança demorou demais, consulte o resultado pelo código antes de decidir se precisa estornar. Mostre como guardar o estado da saga e o aviso da próxima etapa na mesma transação local. Um processo pode enviar esse aviso depois, mesmo se o serviço reiniciar.

## Pratique

1. No papel, faça três colunas para estoque, pagamento e entrega. Anote o resultado de cada etapa até a recusa da transportadora.
2. Desenhe as compensações. Interrompa o fluxo antes da confirmação do estorno. O que a tela pode dizer com certeza?
3. Suponha que o aviso de estorno concluído chegue duas vezes. Escreva como reconhecer a repetição e qual estado final mostrar ao cliente.
