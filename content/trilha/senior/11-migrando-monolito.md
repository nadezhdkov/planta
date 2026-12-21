---
title: Migrando um monólito para microsserviços
resumo: Como tirar pedaços de um sistema legado aos poucos, sem parar o negócio, usando Strangler Fig e os contextos do DDD para decidir onde cortar.
videos: migracao-monolito
quiz:
  - pergunta: "A empresa quer sair de um monólito de 10 anos. Qual abordagem tem menos risco?"
    opcoes: ["Congelar o monólito e reescrever tudo do zero de uma vez", "Colocar uma fachada na frente e mover uma funcionalidade por vez, desligando o código antigo de cada uma", "Copiar o monólito em 10 servidores", "Trocar o banco de dados primeiro e ver o que quebra"]
    certa: 1
    porque: "É o Strangler Fig: o sistema continua funcionando o tempo todo, cada passo é pequeno e dá para voltar atrás. A reescrita total fica meses sem entregar valor e costuma atrasar."
  - pergunta: "Para o DDD, por que 'Produto' pode virar modelos diferentes em serviços diferentes?"
    opcoes: ["Porque cada time escolhe a linguagem que quiser", "Porque em cada contexto delimitado a palavra tem outro significado: no catálogo é foto e descrição, no estoque é quantidade, na entrega é peso e tamanho", "Porque o banco não aceita tabelas grandes", "Porque microsserviços não podem compartilhar nada"]
    certa: 1
    porque: "Os contextos delimitados (bounded contexts) mostram onde o significado muda. São as fronteiras naturais para cortar o monólito."
  - pergunta: "Qual costuma ser a parte mais difícil da migração?"
    opcoes: ["Escolher o nome do serviço", "Separar os dados: o serviço novo precisa do próprio banco, e o monólito ainda usa aquelas tabelas", "Criar o repositório no GitHub", "Configurar o DNS"]
    certa: 1
    porque: "Código se move rápido. Dados compartilhados prendem os dois lados, e é aí que entram eventos, CDC e cuidado com escrita dupla."
  - pergunta: "Qual é um bom primeiro candidato para sair do monólito?"
    opcoes: ["O núcleo de pagamentos, que tudo usa", "Um módulo com poucas dependências e borda clara, como notificações", "O módulo com mais bugs, sem testes", "Todos ao mesmo tempo"]
    certa: 1
    porque: "Comece por algo pouco acoplado: o time aprende a montar deploy, observabilidade e comunicação entre serviços sem arriscar o coração do negócio."
---

## Em uma frase

Migre um monólito **aos poucos**: uma fachada na frente decide, rota por rota, se o pedido vai para o código antigo ou para o serviço novo, até o antigo não ter mais nada para fazer. Isso é o padrão **Strangler Fig**, e o **DDD** ajuda a decidir onde cortar.

## Por que isso existe

Esta pergunta está caindo em entrevistas de sênior: *"Como você migraria um monólito para microsserviços?"*

O mercado está cheio de sistemas monolíticos grandes, antigos e difíceis de mudar. A tentação é reescrever do zero. A reescrita "big bang" costuma dar errado: leva meses sem entregar nada, o sistema antigo continua recebendo funcionalidades que a versão nova precisa alcançar, e a troca no dia D é um salto sem rede.

O entrevistador quer ver se você sabe **mudar a arquitetura com o avião voando**: passos pequenos, reversíveis e que entregam valor ao longo do caminho.

Antes de tudo, vale a pergunta da lição **Monólito ou microsserviços?**: existe um problema concreto que a separação resolve (times travando uns aos outros, uma parte que precisa escalar sozinha, deploys arriscados)? Se não existe, um **monólito modular** bem organizado pode ser a resposta certa.

## Analogia

A figueira estranguladora nasce no alto de outra árvore e solta raízes até o chão. As raízes crescem em volta do tronco hospedeiro. Anos depois, a árvore original morreu e sobrou só a figueira, com o mesmo formato. Em nenhum momento a floresta ficou sem árvore ali.

Outra imagem: reformar a casa **morando nela**. Você reforma um cômodo por vez e se muda para ele quando fica pronto. Ninguém derruba a casa inteira para reconstruir enquanto a família dorme na rua.

## Como funciona

### 1. Coloque uma fachada na frente

Todo o tráfego passa a entrar por um **proxy reverso** ou **API Gateway**. No começo ele só repassa tudo para o monólito. Nada muda para o usuário, mas agora você tem uma alavanca para desviar rotas.

```
Fase 0               Fase 1                           Fase final
                     
[Usuário]            [Usuário]                        [Usuário]
    |                    |                                |
[Monólito]           [Fachada]                        [Fachada]
                      |       \                      /    |     \
                 [Monólito]  [Notificações]   [Catálogo] [Pedidos] [Notificações]
                 (resto)      (serviço novo)
```

### 2. Descubra as fronteiras com DDD

O **Domain-Driven Design** organiza o software pelo negócio. A ideia mais útil aqui é o **contexto delimitado** (*bounded context*): uma área onde as palavras têm um significado só.

Num e-commerce, "Produto" significa coisas diferentes:

| Contexto | O que "Produto" é ali |
|---|---|
| Catálogo | nome, fotos, descrição, preço de vitrine |
| Estoque | código, quantidade por depósito |
| Entrega | peso, dimensões, se é frágil |
| Fiscal | NCM, impostos |

No monólito, tudo isso costuma estar numa tabela `produtos` gigante, usada por todo mundo. Os contextos mostram **onde cortar**: cada um vira candidato a serviço, com o **próprio modelo** e o **próprio banco**. Converse com quem conhece o negócio: os nomes que eles usam (a **linguagem ubíqua**) entregam as fronteiras.

### 3. Escolha o primeiro pedaço

Bons primeiros candidatos têm **poucas dependências**, **borda clara** e **risco baixo**: notificações, busca, geração de relatórios. Deixe o núcleo (pagamento, pedido) para quando o time já souber fazer deploy, monitorar e depurar serviços distribuídos.

### 4. Construa, desvie e compare

1. Construa o serviço novo com a mesma interface que o monólito oferece para aquela funcionalidade.
2. Se precisar conversar com o modelo antigo, crie uma **camada anticorrupção** (*anti-corruption layer*): um tradutor que impede os conceitos tortos do legado de vazarem para o código novo.
3. Desvie uma parte do tráfego na fachada (1%, 10%, 50%), com **feature flag** ou **canary**. Se der problema, volte a rota para o monólito em segundos.
4. Para funcionalidades críticas, faça uma **execução em paralelo** (*parallel run*): os dois calculam, só o antigo responde, e você compara os resultados até confiar no novo.

Funcionalidade que não tem rota HTTP própria (uma regra chamada dentro do monólito)? Use **branch by abstraction**: crie uma interface no código, faça o monólito chamar a interface, e troque a implementação antiga por uma que chama o serviço novo.

### 5. Separe os dados (a parte difícil)

O serviço novo precisa do **próprio banco**. Mas o monólito ainda lê e escreve aquelas tabelas. Caminhos comuns:

- **Período de transição com o banco compartilhado**, sabendo que é temporário.
- O serviço novo vira o **dono** dos dados e publica **eventos** quando eles mudam; o monólito consome os eventos (ou consulta a API do serviço) em vez de ler a tabela.
- **CDC** (*change data capture*): copiar as mudanças do banco antigo para o novo lendo o log do banco.
- Nunca grave nos dois bancos "na mão" na mesma requisição: é o problema da **escrita dupla** (lição **Dual write e Transactional Outbox**).

### 6. Desligue o código antigo

Quando 100% do tráfego vai para o serviço e os dados migraram, **apague** o código e as tabelas antigas. Se você pular este passo, mantém dois sistemas para sempre. Depois, repita com o próximo contexto.

## Trade-offs

| Ganho | Custo |
|---|---|
| Sistema funcionando o tempo todo, risco dividido em passos pequenos | Período longo de convivência entre o velho e o novo, com mais peças para operar |
| Cada serviço com deploy e escala próprios | Chamadas pela rede: latência e falhas que não existiam dentro do processo |
| Times donos de contextos, mexendo sem pisar uns nos outros | Transações que eram um `COMMIT` viram transações distribuídas (lição **Saga e CQRS**) |
| Dá para parar no meio se o ganho já bastou | Precisa de observabilidade boa (logs, métricas, rastreamento) antes de começar |

Um erro comum é cortar por **camada técnica** (um serviço "de banco", outro "de regras") em vez de por **contexto de negócio**. Isso gera serviços que precisam mudar sempre juntos: um monólito distribuído, o pior dos dois mundos.

## Na entrevista

Um roteiro de resposta:

1. **Pergunte o motivo.** "Qual dor a migração resolve? Deploy lento, escala, times travados?" Isso define o que sai primeiro, e mostra que você não migra por moda.
2. **Descarte a reescrita total** e cite o **Strangler Fig**: fachada na frente, uma funcionalidade por vez.
3. **Use DDD para as fronteiras**: contextos delimitados, cada serviço dono dos próprios dados.
4. **Fale dos dados**: banco por serviço, eventos ou CDC, sem escrita dupla; consistência eventual onde o negócio aceita.
5. **Fale de segurança na troca**: feature flag, canary, parallel run, e como voltar atrás.
6. **Feche com o que muda na operação**: observabilidade, sagas para fluxos que cruzam serviços, e apagar o código antigo no fim.

Leitura de referência: *Migrando Sistemas Monolíticos para Microsserviços*, de Sam Newman, que tem todos esses padrões em detalhe.

## Pratique

Abra **Desenhar** e use este monólito de loja virtual: módulos de **catálogo**, **carrinho**, **pedidos**, **pagamentos**, **estoque**, **entregas** e **notificações**, todos lendo um banco só, com uma tabela `produtos` usada por quase todos.

1. Liste o que "Produto" e "Pedido" significam em cada módulo. Quais módulos são contextos diferentes?
2. Escolha o **primeiro** serviço a sair e justifique em duas frases.
3. Desenhe três fases: antes, durante (fachada + monólito + serviço novo) e depois do primeiro corte.
4. Escreva como os dados desse serviço saem do banco compartilhado, sem escrita dupla.
5. Explique em voz alta, em até cinco minutos, como se fosse a entrevista.
