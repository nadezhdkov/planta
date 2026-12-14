---
title: Funções serverless
resumo: Quando vale rodar uma função por pedido e como calcular quantas execuções cabem ao mesmo tempo.
videos: serverless
pratica: serverless-cold-start
quiz:
  - pergunta: "O que acontece em um cold start?"
    opcoes: ["O navegador perde a sessão", "O banco apaga a tabela", "A função termina antes da hora", "A plataforma prepara um ambiente novo para executar o código"]
    certa: 3
    porque: "Carregar o código e iniciar as bibliotecas pode atrasar o pedido que precisa do novo ambiente."
  - pergunta: "Chegam 200 pedidos por segundo e cada execução dura 0,1 segundo. Qual é a concorrência média necessária em ritmo estável?"
    opcoes: ["2", "20", "100", "200"]
    certa: 1
    porque: "Multiplique a taxa pela duração em segundos. Em média há 20 execuções em andamento."
  - pergunta: "A função passou a aceitar mais chamadas simultâneas. O que vale conferir agora?"
    opcoes: ["Quantas conexões o banco suporta", "A cor da página", "O nome do arquivo da função", "O tamanho da tela"]
    certa: 0
    porque: "Uma função que cresce rápido pode abrir mais conexões do que o banco consegue atender."
---

## Em uma frase

Com **serverless**, você entrega o código de uma função e a plataforma cuida de preparar os servidores para executá-la quando chega trabalho.

## Por que isso existe

Uma escola recebe fotos dos alunos para a carteirinha. Em janeiro, chegam milhares de arquivos na semana da matrícula. Em junho, às vezes passa um dia inteiro sem uma foto nova.

Para fazer uma miniatura de cada imagem, você pode deixar um programa rodando em um servidor. Ele vai estar pronto quando uma foto chegar. Também pode passar o domingo inteiro ligado sem fazer nada.

Outra opção é pedir à plataforma que execute uma função a cada foto recebida. No modelo de cobrança por uso, você paga pelas chamadas e pelos recursos usados durante as execuções. Ainda há servidores. Quem organiza as máquinas é o provedor.

## Analogia

Pense em um salão de festas. Você pode alugar o espaço pelo ano inteiro ou reservar por hora quando houver uma festa. Na segunda opção, você economiza nos dias vazios. Mas precisa contar com o tempo de arrumar as mesas e com o limite de salões disponíveis na mesma data.

## Como funciona

```
[Foto nova] --> [Função] --> [Miniatura pronta]
```

1. O armazenamento avisa que recebeu uma foto. Esse aviso é o **evento** que dispara a função.
2. Se houver um ambiente livre com o código carregado, a função pode começar logo. Dizemos que a cópia está **quente**.
3. Se precisar de um ambiente novo, a plataforma carrega o código e inicia as bibliotecas. É a **partida a frio** (cold start). Quem está esperando o resultado sente essa demora.
4. Depois de entregar a miniatura, a cópia pode atender outro pedido. A plataforma pode desligar cópias ociosas.

A primeira chamada depois de um período parado pode demorar mais. Isso também acontece no meio de um pico, quando todas as cópias quentes já estão ocupadas.

Quantas cópias são necessárias? No simulador, cada cópia atende um pedido por vez. Para estimar a **concorrência**, ou quantas execuções estão em andamento ao mesmo tempo, multiplique a taxa de chegada pelo tempo de execução em segundos.

```
80 ms = 0,08 s
200 pedidos por segundo x 0,08 = 16 cópias ocupadas em média
800 pedidos por segundo x 0,08 = 64 cópias ocupadas em média
```

Essa conta supõe um ritmo constante e cópias já prontas. Com limite de 20 cópias, parte das chamadas do pico será recusada no simulador. Para fotos, dá para guardar o trabalho em uma fila e processar aos poucos. Quem precisa da miniatura na hora vai esperar.

## Trade-offs: função ou servidor?

| Situação | O que eu testaria primeiro | Por quê? |
|---|---|---|
| Fotos chegam de vez em quando | Função por evento | Há pouco trabalho entre um envio e outro |
| Tráfego alto o dia todo | Servidor com capacidade reservada | Muitas horas de uso podem compensar o custo fixo |
| Resposta rápida até no primeiro pedido | Cópias já prontas | A partida a frio pode estourar o prazo |

Vamos usar preços fictícios. Um servidor custa R$ 120 por mês. Rodar a mesma função um milhão de vezes custa R$ 2. Com 60 milhões de execuções, os custos empatam. Antes de escolher, confira se aquele servidor aguenta o pico e inclua na conta o custo de manter cópias quentes.

Funções também têm limites de memória e duração. Uma execução da AWS Lambda dura no máximo **15 minutos**; no plano de consumo do Azure Functions, **10 minutos**. Um vídeo que leva horas para converter não cabe numa função. Um processo dedicado pode simplificar esse trabalho.

## Na entrevista

Mostre a conta da concorrência e pergunte quanto atraso é aceitável. Se cada execução abrir uma conexão com o banco, confira se ele aguenta as 64 ao mesmo tempo. Explique como limitar as execuções para proteger o banco.

## Pratique

Abra **Serverless, cold start e limite de cópias**.

1. Aperte **Rodar**. Observe a latência ao ligar cópias e os erros na rajada com limite de 20.
2. Em **Função**, aumente **Limite de cópias ao mesmo tempo** para 80. Compare os erros no próximo pico.
3. Reduza **Tempo de cada execução** para 20 ms e volte o limite para 20. Calcule quantas cópias o pico exige agora e confira se ainda há recusas.
