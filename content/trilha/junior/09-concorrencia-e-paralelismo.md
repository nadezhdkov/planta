---
title: Concorrência e paralelismo
resumo: Por que três chamadas de 2 s podem levar 2 s e não 6, e por que o mesmo truque não acelera três conversões de vídeo.
videos: concorrencia
quiz:
  - pergunta: "Seu comparador de preços chama 3 lojas, uma depois da outra, e cada chamada leva 2 s. O servidor tem 1 núcleo. Como cair para uns 2 s sem trocar de máquina?"
    opcoes: ["Comprar um processador mais rápido", "Disparar as 3 chamadas ao mesmo tempo (assíncrono) e esperar todas", "Colocar as 3 chamadas numa transação", "Aumentar a memória RAM"]
    certa: 1
    porque: "As chamadas passam quase todo o tempo esperando a rede (I/O bound). Enquanto uma espera, o núcleo pode cuidar das outras. Isso é concorrência."
  - pergunta: "Agora são 3 conversões de vídeo feitas pela CPU, num servidor de 1 núcleo. Programação assíncrona reduz o tempo total?"
    opcoes: ["Sim, cai para um terço", "Não: as três disputam o mesmo núcleo. Precisa de mais núcleos (paralelismo)", "Sim, se usar UDP", "Só se o vídeo estiver em cache"]
    certa: 1
    porque: "É trabalho CPU bound: não tem espera para aproveitar. Só fica mais rápido com mais núcleos trabalhando ao mesmo tempo."
  - pergunta: "Qual frase descreve paralelismo?"
    opcoes: ["Várias tarefas progredindo no mesmo intervalo, revezando um núcleo", "Várias tarefas executando literalmente no mesmo instante, em núcleos diferentes", "Uma tarefa esperando a outra terminar", "Uma tarefa dividida em transações"]
    certa: 1
    porque: "Concorrência é revezar (dar conta de várias coisas). Paralelismo é fazer ao mesmo tempo de verdade, o que exige mais de um núcleo."
  - pergunta: "Você criou 10 mil threads do sistema operacional numa máquina de 4 núcleos e ficou mais lento. Qual é a causa mais provável?"
    opcoes: ["O DNS ficou lento", "Troca de contexto e memória: o sistema gasta tempo e RAM só revezando as threads", "O banco perdeu a durabilidade", "O load balancer é de camada 4"]
    certa: 1
    porque: "Cada troca de contexto salva e carrega o estado da thread, e cada thread reserva memória. Com milhares, o revezamento vira o trabalho principal."
---

## Em uma frase

**Concorrência** é dar conta de várias tarefas revezando; **paralelismo** é executar várias tarefas ao mesmo tempo, em núcleos diferentes. A escolha depende de onde está o gargalo: **esperando** (I/O bound) ou **calculando** (CPU bound).

## Por que isso existe

Esta pergunta está caindo muito em entrevista de júnior:

> Um comparador de preços consulta a API da Amazon, do Mercado Livre e da Magalu. Cada chamada leva 2 segundos e elas rodam uma depois da outra: o usuário espera 6 segundos. As chamadas não dependem umas das outras. Como cair para uns 2 segundos **sem aumentar a CPU** de um servidor com **um núcleo**?

E logo depois vem a pegadinha:

> E se, em vez de chamar APIs, fossem três conversões do mesmo vídeo (480p, 720p e 1080p), feitas pela CPU? Programação assíncrona resolve?

As duas perguntas parecem iguais e têm respostas opostas. Quem entende a diferença mostra que sabe como o processador trabalha.

## Analogia

Um cozinheiro sozinho faz arroz, feijão e macarrão. Ele põe a água do macarrão para ferver e, **enquanto espera**, refoga o arroz. Depois tempera o feijão enquanto o arroz cozinha. Uma pessoa, três pratos andando juntos: isso é **concorrência**. Funciona porque cozinhar tem muita espera.

Agora são três quilos de cebola para picar. Não tem espera: é faca o tempo todo. Revezar entre as cebolas não adianta nada. Para terminar mais rápido, só com **mais cozinheiros picando ao mesmo tempo**: isso é **paralelismo**.

## Como funciona

### O processador, o núcleo e as threads

- Um **núcleo** (core) executa uma sequência de instruções por vez. Uma CPU de 8 núcleos executa até 8 coisas literalmente ao mesmo tempo.
- Um **processo** é um programa rodando, com a própria memória. Sua API Java é um processo.
- Uma **thread** é uma linha de execução dentro do processo. As threads de um processo **compartilham a mesma memória**, o que é prático e perigoso (veja "condição de corrida" abaixo).
- O sistema operacional tem um **escalonador** que reveza as threads nos núcleos, em fatias de poucos milissegundos.

### Troca de contexto (context switching)

Para trocar a thread que está num núcleo, o sistema salva o estado da atual (registradores, onde ela parou) e carrega o da próxima. Isso leva microssegundos e esfria o cache do processador. Poucas trocas: ninguém percebe. Milhares de threads disputando 4 núcleos: a máquina passa boa parte do tempo **só revezando**. Por isso se usam **pools de threads** com tamanho limitado, e modelos mais leves como *event loop* (Node.js) e *virtual threads* (Java 21).

### Bloqueante x não bloqueante, síncrono x assíncrono

| | O que acontece |
|---|---|
| **Chamada bloqueante** | A thread fica parada esperando a resposta (da rede, do disco, do banco). Não faz mais nada nesse tempo. |
| **Chamada não bloqueante** | A chamada volta na hora com "ainda não terminou"; você é avisado depois, quando a resposta chegar. |
| **Código síncrono** | Uma linha só começa quando a anterior terminou. |
| **Código assíncrono** | Você dispara várias tarefas e espera o resultado delas depois (`Promise.all`, `CompletableFuture`, `async/await`). |

### I/O bound x CPU bound: o macete da pergunta

```
Comparador de preços (I/O bound): quase tudo é ESPERA pela rede

  Uma por vez:   [Amazon ......][ML ......][Magalu ......]   = 6 s
  Concorrente:   [Amazon ......]
                 [ML ......    ]                             = ~2 s, 1 núcleo
                 [Magalu ......]
                  (o núcleo só trabalha nos pedacinhos sem ponto)

Conversão de vídeo (CPU bound): é CÁLCULO o tempo todo

  1 núcleo, concorrente: [480][720][1080][480][720]...      = 6 s (só revezou)
  3 núcleos, paralelo:   núcleo 1 [480 ######]
                         núcleo 2 [720 ######]               = ~2 s
                         núcleo 3 [1080 ######]
```

- **I/O bound**: o gargalo é entrada e saída (rede, disco, banco). A CPU fica ociosa esperando. **Concorrência** resolve, até com um núcleo.
- **CPU bound**: o gargalo é o cálculo (compressão, vídeo, criptografia, IA). **Só paralelismo** resolve: mais núcleos ou mais máquinas.

A maior parte de uma API web comum é I/O bound: ela passa o tempo esperando o banco e outros serviços.

### O lado perigoso: condição de corrida

Quando duas threads mexem no mesmo dado ao mesmo tempo, o resultado depende de quem chega primeiro. Exemplo clássico: as duas leem `estoque = 1`, as duas acham que podem vender e as duas gravam `estoque = 0`. Venderam o mesmo ingresso duas vezes. As defesas são travas (mutex, `synchronized`), operações atômicas e, no banco, transações (lição **Transações e concorrência**, da trilha de SQL).

## Trade-offs

| Escolha | Quando ajuda | O que pesa |
|---|---|---|
| Assíncrono / concorrente | Trabalho I/O bound: chamadas HTTP, banco, arquivos | Código mais difícil de ler e depurar; erros de uma tarefa precisam ser tratados à parte |
| Mais threads | Bibliotecas bloqueantes que você não pode trocar | Memória por thread e troca de contexto; acima de um ponto, piora |
| Paralelismo (mais núcleos) | Trabalho CPU bound | Custa hardware; só a parte que dá para dividir fica mais rápida |
| Fila + workers | Trabalho pesado que não precisa de resposta na hora (vídeo) | Resposta deixa de ser imediata; mais uma peça para operar |

Na vida real, o trabalho CPU bound pesado costuma sair da API: ela coloca a conversão numa **fila** e **workers** em máquinas com muitos núcleos fazem o serviço (lição **Filas e workers**).

## Na entrevista

Responda em três partes:

1. **Identifique a natureza do trabalho.** "As três chamadas são independentes e passam o tempo esperando a rede: é I/O bound."
2. **Dê a solução.** "Disparo as três de forma assíncrona e espero todas; o tempo cai para o da mais lenta, uns 2 s, no mesmo núcleo. Isso é concorrência." Vale citar um timeout por loja: se uma demorar, mostro as outras duas.
3. **Mostre que sabe o limite.** "Se fosse conversão de vídeo, seria CPU bound: concorrência não ajuda, preciso de paralelismo, com mais núcleos ou mais workers."

Os termos que o entrevistador quer ouvir: concorrência, paralelismo, I/O bound, CPU bound, bloqueante, assíncrono.

## Pratique

Abra o console do navegador (F12 → Console) e cole um bloco por vez.

**1. I/O bound: a espera se sobrepõe.**

```js
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const consultaLoja = async (loja) => { await espera(2000); return loja }
const lojas = ['Amazon', 'Mercado Livre', 'Magalu']

console.time('uma por vez'); for (const l of lojas) await consultaLoja(l); console.timeEnd('uma por vez')
console.time('juntas');      await Promise.all(lojas.map(consultaLoja));   console.timeEnd('juntas')
```

Você deve ver uns 6000 ms e uns 2000 ms. O JavaScript do navegador usa **uma thread só**, e mesmo assim ficou 3× mais rápido.

**2. CPU bound: não tem espera para aproveitar.**

```js
const converteVideo = async () => { const fim = Date.now() + 2000; while (Date.now() < fim) {} }

console.time('cpu juntas'); await Promise.all([converteVideo(), converteVideo(), converteVideo()]); console.timeEnd('cpu juntas')
```

Uns 6000 ms, e a página **trava** enquanto isso: a única thread ficou ocupada calculando. `async` não criou núcleo nenhum. No navegador, paralelismo de verdade exige *Web Workers*; no Java, várias threads ou `parallelStream()`; no Python padrão, vários processos (`multiprocessing`).

**3. Responda em voz alta** a pergunta do comparador e a da conversão de vídeo, como se fosse a entrevista, em menos de dois minutos cada.
