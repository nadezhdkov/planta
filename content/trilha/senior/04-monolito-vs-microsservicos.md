---
title: Monólito ou microsserviços?
resumo: Como organizar um sistema em módulos e reconhecer quando vale colocar um deles em um serviço separado.
videos: microsservicos
quiz:
  - pergunta: "Um app tem módulos separados de pedidos e entregas. Eles vão ao ar juntos em um único programa. O que é isso?"
    opcoes: ["Uma fila", "Um conjunto de réplicas", "Um monólito modular", "Um banco distribuído"]
    certa: 2
    porque: "O código tem divisões internas e a equipe publica o programa como uma unidade."
  - pergunta: "Qual sinal ajuda a justificar a extração de um serviço?"
    opcoes: ["O projeto fez aniversário", "Só a conversão de vídeos precisa de máquinas caras e escala própria", "O time criou uma pasta nova", "Alguém aprendeu outra linguagem"]
    certa: 1
    porque: "Separar a conversão pode evitar pagar por máquinas especiais para o app inteiro."
  - pergunta: "O serviço de entregas grava direto nas tabelas internas de pedidos. Qual é o risco?"
    opcoes: ["Uma mudança de tabela pode quebrar entregas", "O site perde o domínio", "Cada pedido vira dois automaticamente", "As chamadas ficam sempre mais lentas"]
    certa: 0
    porque: "Os dois times precisam coordenar mudanças em uma estrutura que deveria pertencer a pedidos."
---

## Em uma frase

Comece com um **monólito modular**, um programa dividido em partes com responsabilidades claras, e separe um serviço quando houver um problema concreto que justifique a mudança.

## Por que isso existe

Três pessoas estão criando um app de marmitas. Na primeira semana, o restaurante aceita pedidos para o mesmo dia. Na segunda, quer vender pacotes semanais. Na terceira, decide congelar entregas durante as férias do cliente.

A equipe ainda está descobrindo onde termina uma assinatura e onde começa um pedido. Se cada mudança exigir combinar várias publicações, fica difícil testar uma ideia simples. Ao mesmo tempo, colocar todas as regras no mesmo arquivo vai tornar a próxima mudança bem arriscada.

## Analogia

Imagine uma padaria com uma bancada para massas, outra para recheios e uma terceira para embalar. Cada pessoa cuida da própria bancada. Para tirar uma dúvida, basta chamar o colega ao lado.

Um dia a padaria começa a fornecer pão para dez mercados. Pode valer a pena levar a produção de massas para um galpão maior. Agora você precisa combinar horários, organizar o transporte e decidir o que fazer se o caminhão atrasar.

## Como funciona

No **monólito**, a equipe publica uma unidade de software. Você pode rodar várias cópias desse programa atrás de um balanceador. Dentro de cada cópia, separe o código por assunto.

```
[Aplicação de marmitas                     ]
[ Cardápio  |  Pedidos  |  Entregas        ]
```

O módulo de cardápio conhece os pratos e os preços. O módulo de pedidos registra a compra com o preço daquele dia. O de entregas cuida do endereço e da rota. Cada módulo oferece operações que os demais podem chamar.

Se o módulo de entregas precisa do peso de um pedido, pode chamar `consultarPeso(pedidoId)`. Assim, a equipe de pedidos pode mudar a forma de guardar os itens sem obrigar a equipe de entregas a entender todas as tabelas. Os módulos podem usar o mesmo banco e respeitar essa divisão.

Depois de um ano, calcular rotas para centenas de entregadores começa a ocupar todos os processadores perto do almoço. Até abrir o cardápio fica lento. O time de logística também precisa publicar mudanças de rota várias vezes por dia.

Um **microsserviço** é um programa com uma responsabilidade bem definida que pode ser publicado de forma independente. Se o cálculo de rotas virar um serviço, dá para colocar mais máquinas só nessa tarefa.

## Trade-offs: o que muda com a separação?

| Antes | Depois |
|---|---|
| Uma função recebe dados na memória | Uma mensagem ou chamada atravessa a rede |
| Uma publicação atualiza o programa | Versões diferentes precisam conversar |
| Uma transação pode cobrir várias tabelas | Cada serviço pode confirmar sua parte em um momento diferente |

Agora o cálculo pode terminar e a resposta se perder. Como descobrir se a rota já existe? Dê um código ao pedido de cálculo e permita consultar o resultado por esse código. Se o serviço demorar, o app pode receber a encomenda e mostrar que a rota está em preparação.

Se duas partes precisam conversar dez vezes para montar uma tela e sempre mudam juntas, investigue a divisão. Talvez façam parte da mesma responsabilidade. Manter as duas juntas pode reduzir o tempo de resposta e o trabalho de operação.

## Aprofunde: monolito modular e DDD

Microsserviços viraram requisito de vaga, e isso criou a impressão de que resolvem tudo. Há três motivos para **não começar** por eles:

1. **Complexidade desde o primeiro dia.** Comunicação entre serviços, pipelines de entrega, versionamento, monitoramento, rastreamento, mensageria, bancos separados e gente de operações. (Princípio YAGNI: você não vai precisar disso agora; valide a ideia primeiro.)
2. **Eles não servem para software pequeno nem médio.** Fazem sentido para **escalar times**, dezenas ou centenas de pessoas trabalhando em paralelo.
3. **Você ainda não conhece o domínio.** No começo, as regras de negócio estão sendo descobertas. Se as fronteiras estiverem erradas, cada correção atravessa serviços, contratos e bancos.

**A alternativa: monolito modular.** Um único programa organizado em **módulos**, cada um com suas entidades, regras e testes (e, se possível, esquema próprio no banco). Cada módulo corresponde a um **contexto delimitado** (*bounded context*) do **Domain Driven Design**: uma área do negócio com seu próprio modelo e vocabulário (catálogo, pedidos, clientes). DDD não é pasta nem framework: é colocar o domínio do negócio no centro. Quando as fronteiras estiverem claras e houver necessidade real (um módulo precisa escalar sozinho, um time precisa de autonomia), você **extrai** o módulo para um serviço. É a ideia do *monolith first*, de Martin Fowler: quase toda história de sucesso com microsserviços começou como um monolito que cresceu.

**Cuidado com o monólito distribuído:** serviços separados, mas tão acoplados que mudam e caem juntos. Tem todo o custo dos microsserviços sem nenhum benefício.

## Na entrevista

Quem entrevista espera um plano de mudança que mantenha a loja aberta. Eu mediria o tempo de resposta no almoço e isolaria primeiro o cálculo atrás de uma função. Depois enviaria cópias dos mesmos dados ao serviço novo para comparar as rotas, sem despachar entregadores por ele.

Com os resultados conferidos, liberaria o novo cálculo para uma loja. Se o atraso aumentasse, voltaria à função anterior para os próximos cálculos. Antes de ampliar o teste, verificaria se cada entrega recebeu uma única rota válida.

## Pratique

1. Desenhe os três módulos e marque quem pode alterar o preço de um prato e quem guarda o preço de uma compra antiga.
2. Coloque o cálculo de rotas fora do desenho principal. Escreva quais dados precisam atravessar essa nova ligação.
3. Risque a ligação por cinco minutos. Quais telas continuam funcionando? Escreva o aviso que o cliente vai ler ao abrir a entrega.
