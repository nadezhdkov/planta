---
title: Cache
resumo: Guardar respostas prontas perto de quem pede para não repetir trabalho caro.
videos: cache
pratica: thundering-herd
quiz:
  - pergunta: A página inicial de uma loja é igual para todos e muda a cada 5 minutos. Ela é montada com 6 consultas pesadas. O que faz mais sentido?
    opcoes: [Rodar as 6 consultas em todo pedido, Guardar a página pronta no cache com TTL de alguns minutos, Comprar um banco 10× maior, Proibir muitos acessos]
    certa: 1
    porque: É o caso perfeito para cache. Muita leitura, mesma resposta, pode ficar uns minutos desatualizada.
  - pergunta: O que é cache miss?
    opcoes: [O cache caiu, O dado não estava no cache e foi buscado na origem, O cache devolveu um dado errado, O cache ficou cheio]
    certa: 1
    porque: Miss = não achou no cache. Aí o sistema busca no banco e normalmente guarda para a próxima vez.
  - pergunta: Qual destes dados é o PIOR candidato a cache?
    opcoes: [Foto de perfil, Lista de categorias da loja, Saldo da conta no momento de aprovar um pagamento, Página "Sobre nós"]
    certa: 2
    porque: No momento do pagamento o saldo precisa estar exato. Um valor velho do cache pode aprovar algo errado.
---

## Em uma frase

**Cache** é uma cópia rápida de um dado que dá trabalho para buscar, guardada perto de quem vai usar.

## Por que isso existe

Ler da memória é umas **10 mil vezes** mais rápido que fazer uma consulta no banco. E a maioria dos sistemas lê muito mais do que escreve (um post é escrito uma vez e lido milhares). Se você responde as leituras repetidas da memória, o banco descansa e o usuário recebe mais rápido.

## Analogia

Você cozinha todo dia e usa sal o tempo todo. Em vez de ir até a despensa toda vez, deixa um potinho **em cima do fogão**. O potinho é o cache: rápido, pequeno, e às vezes precisa ser reabastecido (quando acaba ou "vence").

## Como funciona

O padrão mais comum é o **cache-aside** (o código cuida do cache):

```
1. Pedido chega: "me dá o produto 7"
2. Servidor olha no cache (Redis)
   - achou (HIT)  -> devolve. Fim.
   - não achou (MISS) -> busca no banco, guarda no cache com TTL, devolve.
```

```
[Servidor] --1--> [Cache]   hit? devolve
     |
     +--2 (miss)--> [Banco] --> guarda no cache
```

Palavras que você vai ouvir:

- **TTL** (time to live): por quanto tempo o dado vale. Depois disso, é buscado de novo.
- **Hit rate**: em quantos % dos pedidos o cache tinha a resposta. 90%+ é comum em sistemas bem cacheados.
- **Invalidação**: apagar o dado do cache quando ele muda no banco.
- **Redis**: o cache em memória mais usado (na nuvem: ElastiCache na AWS, Azure Managed Redis).

### Onde pode existir cache

| Lugar | Exemplo |
|---|---|
| No navegador | Imagens e CSS ficam salvos no seu computador |
| Na CDN | Cópias de arquivos perto do usuário (nível Pleno) |
| No servidor | Redis com respostas prontas |
| No banco | O próprio banco guarda páginas usadas em memória |

## Trade-offs

- **Dado velho (stale)**: com cache, o usuário pode ver algo desatualizado até o TTL vencer. Pergunte sempre: *quanto tempo de atraso esse dado aguenta?*
- **Invalidação é difícil**: esquecer de limpar o cache quando o dado muda gera bugs estranhos.
- **Cache frio**: depois que o cache reinicia, ele está vazio e tudo vai para o banco de uma vez.
- **Estouro de manada (thundering herd)**: quando um dado muito popular vence, milhares de pedidos vão ao banco ao mesmo tempo. É o cenário desta lição.

## Aprofunde: o que vale (e o que não vale) colocar no cache

O cache existe em **todos os níveis**: no processador (L1, L2 e L3, do menor e mais rápido ao maior e mais lento), na memória RAM, no navegador (resultados de DNS e arquivos do site), na CDN e no Redis. A regra é a mesma em todos: guardar uma cópia perto de quem usa, pagando com **duplicação** e com a obrigação de **atualizar** a cópia.

Ordens de grandeza para comparar (são aproximadas): disco rígido ~10 ms, SSD ~100 µs, memória ~100 ns.

**Três perguntas antes de cachear um dado:**

1. Ele é **muito lido**? (categorias em destaque, sim; o perfil de um usuário que ninguém abre, não.)
2. Ele **muda pouco**? (preço do catálogo, sim; estoque do último ingresso, não.)
3. Ele **aguenta ficar velho** por um tempo? (contagem de curtidas, sim; **saldo bancário**, não: um Pix feito agora não apareceria até o TTL vencer.)

Se alguma resposta for "não", o cache provavelmente não é a solução. Dá para ver o efeito: some um produto do banco e o cache continua entregando a versão antiga até o TTL expirar. Essa consistência eventual é o preço da velocidade.

**Por que não colocar tudo no cache?** Custo (RAM é mais cara que disco), tamanho (um cache enorme fica mais lento de procurar e disputa memória com a própria aplicação) e volatilidade (a RAM perde tudo ao reiniciar). E o cache também pode cair: a aplicação precisa **continuar funcionando sem ele**, mesmo que mais devagar.

**Como começar sem Redis?** Um mapa em memória dentro da aplicação (um objeto único, o *singleton*) já é um cache. Ele serve para aprender, mas cada instância tem o seu, e a invalidação fica por sua conta. Quando houver várias instâncias, passe para Redis ou Memcached, que são compartilhados.

## Na entrevista

Não coloque cache "porque sim". Diga **o que** vai no cache, **por que** (muita leitura, pouca mudança), **qual TTL** e **o que acontece se o dado estiver velho**. Exemplo: "No encurtador, o código → URL quase nunca muda, então guardo no Redis com TTL de 24 h; 95% dos redirecionamentos nem chegam ao banco."

## Pratique

No simulador, cenário **thundering-herd**:

1. Rode e repare: perto de 15 s o dado popular vence e o banco fica vermelho.
2. Clique no **Cache** e ligue **Só um pedido busca, os outros esperam**. Rode de novo.
3. Troque para **Renovar antes de vencer** e compare.
