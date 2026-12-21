---
title: CAP e consistência
resumo: O que responder quando duas cópias do sistema continuam no ar, mas perdem contato entre si.
videos: cap
quiz:
  - pergunta: "Duas máquinas estão funcionando, mas as mensagens entre elas não chegam. Qual parte de CAP descreve esse problema?"
    opcoes: ["Consistência", "Disponibilidade", "Partição de rede", "Durabilidade"]
    certa: 2
    porque: "A falha separou as máquinas em grupos que não conseguem trocar informações."
  - pergunta: "Uma cópia isolada recusou uma consulta porque não podia garantir o valor atual. Do que ela abriu mão nessa operação?"
    opcoes: ["Disponibilidade no sentido de CAP", "Espaço em disco", "Todas as cópias anteriores", "Da chave de partição"]
    certa: 0
    porque: "Uma resposta de erro não entrega o resultado pedido. Recusar pode ser necessário para preservar a consistência."
  - pergunta: "O que a consistência eventual garante se as alterações pararem e a comunicação voltar de vez?"
    opcoes: ["Que a primeira leitura será atual", "Que tudo converge em um segundo", "Que nunca existem conflitos", "Que as cópias acabam chegando ao mesmo valor"]
    certa: 3
    porque: "É preciso propagar as mudanças e resolver conflitos. A garantia por si só não define um prazo."
---

## Em uma frase

O **teorema CAP** explica por que, quando a rede separa duas partes de um sistema, nem sempre dá para responder a todos os pedidos e garantir que todos vejam a escrita mais recente.

## Por que isso existe

Duas bilheterias vendem passagens para o mesmo ônibus. Cada uma tem uma cópia do mapa de assentos. O último lugar livre é o 12. A rede entre elas cai, mas as duas continuam atendendo no balcão.

Na primeira bilheteria, uma pessoa acaba de comprar o lugar 12. Na segunda, alguém pergunta se ele ainda está livre. Como o segundo atendente pode saber o que acabou de acontecer do outro lado?

## Analogia

Imagine que os atendentes têm cadernos e combinam as vendas por telefone. A ligação caiu. O segundo atendente olha o caderno dele e vê um espaço vazio.

Há duas histórias possíveis. Na primeira, ninguém comprou o lugar. Na segunda, a venda já aconteceu e o aviso ficou pelo caminho. O caderno parece igual nas duas histórias. Esperar uma confirmação evita dar uma resposta errada, mas o cliente pode ficar sem resposta até a ligação voltar.

## Como funciona

Para entender o problema, vamos olhar cada letra de **CAP**.

- **C de consistência**. O sistema se comporta como uma cópia única e atualizada. Se a compra terminou antes de começar a consulta, a consulta precisa enxergar aquela venda ou uma mudança posterior.
- **A de disponibilidade** (availability). Todo pedido recebido por uma máquina que continua funcionando precisa terminar com uma resposta válida para a operação. Devolver um erro de serviço indisponível não atende a essa garantia.
- **P de tolerância a partições**. O sistema precisa lidar com a perda de comunicação entre grupos de máquinas. Aqui, partição significa uma divisão causada pela rede.

```
[Bilheteria A]     X     [Bilheteria B]
  12 vendido       X       12 livre na cópia local
```

Se a comunicação puder ficar interrompida por tempo indefinido, esperar o aviso para sempre quebra a disponibilidade. Responder imediatamente com a cópia local pode quebrar a consistência. É esse o limite que CAP descreve.

A decisão pode mudar de uma operação para outra dentro do mesmo app.

## Trade-offs: o que fazer durante a falha?

| Operação | Escolha possível | Consequência para a pessoa |
|---|---|---|
| Confirmar o último assento | Exigir contato com quem controla a reserva | A compra pode ficar indisponível |
| Mostrar avaliações da viagem | Ler a cópia local | Um comentário novo pode demorar a aparecer |

Para avaliações, a **consistência eventual** pode servir. Dê um código único a cada comentário. Quando a rede voltar, as cópias trocam os comentários que faltam. Se ninguém escrever mais nada e as mudanças forem entregues, as listas acabam iguais.

Se duas pessoas editarem o mesmo comentário em lados diferentes, também será preciso definir uma regra para resolver o conflito. Escolher uma versão pode descartar a outra. Para um assento vendido duas vezes, apagar uma das vendas depois deixa uma pessoa com passagem e sem lugar.

E quando a rede funciona? A sigla **PACELC** lembra uma segunda pergunta. Havendo partição (P), existe a escolha entre disponibilidade (A) e consistência (C). Caso contrário (E, de *else*), vale comparar latência (L) e consistência (C). Consultar uma cópia próxima pode ser mais rápido. Confirmar uma mudança com uma máquina distante pode exigir outra viagem pela rede.

## Aprofunde: PACELC e consistência ajustável

"Dados relacionais vão para Postgres e os não relacionais para Mongo" é a resposta superficial. A escolha do banco deve partir **do que o sistema precisa**: o que acontece com o dado quando a rede falha e quanto de latência você tolera.

**CAP, de novo.** Numa rede entre máquinas, a **partição** (dois nós vivos que não se enxergam) vai acontecer. Quando acontece, você escolhe: **consistência** (recusar a resposta até ter certeza) ou **disponibilidade** (responder com o que tem, talvez velho).

**PACELC** completa a história (Daniel Abadi, 2012): *se há Partição, escolha entre Disponibilidade e Consistência; senão (Else), escolha entre Latência e Consistência.* Mesmo com a rede boa, ter certeza de que todas as cópias estão iguais custa tempo. É por isso que bancos têm modos "rápido" e "seguro".

**Exemplo: Cassandra e o quórum.** Cada dado é copiado em `RF` nós (fator de replicação). Em cada operação você escolhe o nível:

| Nível | Quantos nós respondem | Efeito |
|---|---|---|
| `ONE` | 1 | Mais rápido e disponível, pode ler dado velho |
| `QUORUM` | maioria: `RF / 2 + 1` (com RF 3, são 2) | Equilíbrio: leitura e escrita em quórum **se cruzam** e garantem o dado mais recente |
| `ALL` | todos | Mais consistente e mais lento; basta um nó fora para a operação falhar |

**Comparando:** o Cassandra privilegia disponibilidade e latência e deixa a consistência **ajustável por operação**. O MongoDB privilegia consistência e oferece transações ACID. O PostgreSQL foi pensado para **um nó**: replicar e fragmentar à mão dá muito trabalho (existem bancos relacionais distribuídos, como o CockroachDB e o Spanner, a um custo maior). Uma fintech escolhe consistência; uma rede social escolhe disponibilidade e baixa latência para curtidas e comentários.

## Na entrevista

Evite escolher duas letras para o sistema inteiro. Quem entrevista quer ouvir qual promessa o app faz para cada operação. Mostre a ordem da venda e da consulta. Explique qual lado ainda pode vender, o que o outro mostra na tela e como conferir os registros quando o contato voltar.

## Pratique

1. Desenhe as duas bilheterias no papel. Corte a comunicação e anote a venda do lugar 12 só em A.
2. Em B, escreva uma resposta para quem quer comprar o lugar e outra para quem quer ler avaliações. Qual delas depende de falar com A?
3. Ligue as duas de novo. Faça uma lista do que precisa ser copiado. Se as duas tivessem confirmado o lugar, que problema ainda sobraria para o atendimento?
