---
title: Falhas e gargalos
resumo: Como encontrar a etapa que segura a fila e evitar que novas tentativas prolonguem uma queda.
videos: falhas
pratica: retry-storm
quiz:
  - pergunta: "A API atende 900 pedidos por segundo e o banco faz 500 gravações por segundo. Cada pedido grava uma vez. Qual é o gargalo?"
    opcoes: ["O banco", "A API", "O navegador", "O endereço do site"]
    certa: 0
    porque: "A etapa mais lenta limita a vazão do caminho inteiro. Só 500 pedidos por segundo conseguem terminar nesse ritmo."
  - pergunta: "O app desistiu de esperar a confirmação de uma compra. O que dá para concluir?"
    opcoes: ["A compra foi cancelada", "O pagamento falhou", "A resposta não chegou no prazo", "O estoque foi liberado"]
    certa: 2
    porque: "O servidor pode ter concluído a compra mesmo sem a resposta chegar ao celular."
  - pergunta: "Por que variar um pouco o tempo de espera entre tentativas?"
    opcoes: ["Para mudar a senha", "Para espalhar as chamadas no tempo", "Para aumentar a memória do servidor", "Para evitar qualquer falha futura"]
    certa: 1
    porque: "Se todos voltarem no mesmo instante, as novas tentativas criam outro pico."
---

## Em uma frase

Um **gargalo** limita quanto trabalho termina por segundo. Quando ele aparece, insistir em cada pedido que falhou pode piorar a fila para todo mundo.

## Por que isso existe

O restaurante abriu as vendas de um almoço especial. Uma notificação levou muita gente para o app ao mesmo tempo. O movimento voltou ao normal em dois segundos. Dez segundos depois, ainda tem gente vendo a tela de carregamento.

Você olha o painel. Entram 800 pedidos novos por segundo. A API aguenta 1.000. Por que ela continua cheia? O painel conta só os pedidos novos. Os celulares também estão repetindo os que demoraram demais.

## Analogia

Imagine que você ligou para reservar uma mesa e a ligação caiu logo depois de dizer seu nome. A atendente pode ter anotado a reserva. Você liga de novo para conferir.

Agora imagine cem pessoas fazendo isso sem parar. A atendente passa a maior parte do tempo procurando reservas que já anotou. Até quem só queria perguntar o horário fica na espera.

## Como funciona

Siga um pedido do começo ao fim. Meça quanto tempo ele passa em cada etapa e quanto desse tempo é espera.

```
[Celular] --> [API] --> [Banco de reservas]
                 |
                 +----> [Serviço de mensagens]
```

Se a API tem tempo livre e há uma fila de gravações no banco, investigue o banco primeiro. Já se toda reserva depende de uma única máquina e a queda dela interrompe as vendas, você encontrou um **ponto único de falha**. Até uma máquina rápida pode ter esse problema. Vale preparar outra para assumir e testar a troca.

Para impedir que uma falha se espalhe, combine alguns cuidados.

1. Defina um **timeout**, o tempo máximo de espera. Se a tela precisa responder em dois segundos, gastar os dois só na primeira chamada deixa as outras etapas sem tempo.
2. Antes de repetir, confira se a falha parece passageira. Um problema de conexão pode passar. Uma data de reserva inválida vai continuar inválida.
3. Para uma reserva, mande o mesmo código de operação em cada tentativa. O servidor registra esse código junto com a reserva e devolve o resultado anterior se já tiver concluído. Assim você evita reservar duas mesas sem querer.
4. Use **backoff**, uma espera crescente. Por exemplo, espere 100 ms, depois 200 ms e depois 400 ms. Acrescente uma pequena variação aleatória, chamada **jitter**, para espalhar as chamadas.

Mesmo espaçadas, três novas tentativas por pedido podem transformar 800 chamadas em até 3.200. Um **limite de retentativas** de 10% permite até 80 chamadas extras para cada 800 novas. Também vale escolher uma única camada para repetir o pedido.

## Trade-offs: quando parar de insistir?

Se muitas chamadas a um serviço falham, um **circuit breaker** funciona como um disjuntor. Ele acompanha os resultados recentes e muda de estado.

| Estado | O que acontece |
|---|---|
| Fechado | As chamadas passam normalmente |
| Aberto | A API deixa de chamar o serviço por um tempo e responde logo |
| Meio aberto | Algumas chamadas testam se o serviço voltou a funcionar |

Se os testes derem certo, o circuito fecha. Se derem errado, ele abre de novo. Enquanto estiver aberto, dá para mostrar o cardápio salvo ontem. Para a reserva, diga que a confirmação está pendente se você ainda não souber o resultado. Inventar uma mesa livre cria outro problema.

## Na entrevista

Explique como distinguir o pico inicial da carga criada pelas tentativas. Eu colocaria lado a lado o número de operações diferentes, o total de chamadas e o tempo na fila. Depois perguntaria quanto tempo o serviço leva para se recuperar sozinho.

## Pratique

Abra **Tempestade de retentativas**.

1. Aperte **Rodar**, espere estabilizar e aperte **Pico**. Veja se os erros continuam depois dos dois segundos de pico.
2. Aperte **Recomeçar**. Em **Usuários**, ligue **Espera crescente entre tentativas**. Provoque outro pico. Os erros param quando o pico termina?
3. Repita com **Limite de retentativas** ligado. Compare o total de chamadas à API depois de cada pico.
