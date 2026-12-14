---
title: Como responder uma entrevista de System Design
resumo: Um roteiro de 6 passos, com um encurtador de URL resolvido do começo ao fim.
videos: como-entrevista
quiz:
  - pergunta: Qual deve ser o PRIMEIRO passo numa entrevista de System Design?
    opcoes: [Desenhar microsserviços, Escolher o banco de dados, Perguntar e esclarecer os requisitos, Falar de Kubernetes]
    certa: 2
    porque: Sem entender o problema você resolve a coisa errada. Comece perguntando.
  - pergunta: '"O sistema deve responder em menos de 200 ms" é um requisito…'
    opcoes: [Funcional, Não funcional, De banco de dados, Inútil]
    certa: 1
    porque: Funcional = o que o sistema faz. Não funcional = como ele deve se comportar (velocidade, disponibilidade, escala).
  - pergunta: O que o entrevistador de júnior mais quer ver?
    opcoes: [Um sistema pronto para produção, Raciocínio claro, comunicação e uma solução que funciona, Nomes de muitas tecnologias, Código perfeito]
    certa: 1
    porque: Ninguém desenha o Instagram em uma hora. O que conta é raciocinar em voz alta e explicar suas escolhas.
---

## Em uma frase

A entrevista de System Design avalia **como você pensa**, não se você sabe a resposta "certa" (ela não existe).

## Por que isso existe

As empresas copiaram o formato do Google, e hoje a entrevista é parecida para júnior, pleno e sênior. O que muda é a **profundidade esperada**:

| Nível | O que esperam (segundo o vídeo do Augusto Galego) |
|---|---|
| Júnior | Resolver o problema, raciocínio lógico, comunicação clara. Conhecer cliente/servidor, API, banco, HTTP; cache e fila são um bônus. |
| Pleno | Explicar **por que** escolheu cada coisa (trade-offs), requisitos funcionais e não funcionais, estimativas, gargalos, ponto único de falha. |
| Sênior | Liderar a conversa, pensar em milhões de usuários, estimativas precisas, aprofundar em um ponto (sharding, multi-região, CAP). |

## Analogia

É como um arquiteto conversando com um cliente que quer uma casa. Ele não começa pela cor do azulejo: primeiro pergunta quantas pessoas vão morar, o orçamento, se tem carro. Depois faz a planta geral. Só no fim detalha um cômodo.

## Como funciona — o roteiro de 6 passos

1. **Requisitos** (5 min): pergunte.
   - *Funcionais*: o que o sistema faz? (encurtar URL, redirecionar)
   - *Não funcionais*: quantos usuários? leitura ou escrita? quão rápido? pode ficar fora do ar?
2. **Estimativa** (3 min): números redondos para saber o tamanho do problema.
3. **API** (5 min): 3 a 5 endpoints principais.
4. **Dados** (5 min): tabelas principais e chaves.
5. **Desenho de alto nível** (10 min): cliente → servidor → banco, e as peças que os requisitos pedem.
6. **Aprofundar e trade-offs** (resto): gargalos, o que acontece se algo cair, o que você faria diferente com mais escala.

**Fale em voz alta o tempo todo.** Silêncio de 5 minutos é pior que uma ideia imperfeita.

## Exemplo resolvido: encurtador de URL

**1. Requisitos**
- Funcionais: criar link curto para uma URL; acessar o link curto redireciona.
- Não funcionais: 100 milhões de links novos por mês; redirecionar rápido (< 100 ms); muito mais leitura que escrita (cada link é aberto umas 100 vezes).

**2. Estimativa**
- Escritas: 100 mi / mês ÷ 2,6 mi segundos ≈ **40 por segundo**.
- Leituras: 100× isso ≈ **4.000 por segundo**.
- Espaço: 100 mi × 500 bytes ≈ 50 GB por mês ≈ **600 GB por ano**. Cabe num banco comum.

**3. API**
```
POST /links   { "url": "https://..." }   -> 201 { "codigo": "aB3x9Q" }
GET  /{codigo}                            -> 301 para a URL original
```

**4. Dados**
```
links(codigo PK, url, criado_em)
```
O código tem 6 a 7 caracteres de `[a-zA-Z0-9]`: 62⁷ ≈ 3,5 trilhões de combinações, sobra.

**5. Desenho**
```
[Usuário] -> [Load balancer] -> [API (várias cópias)] -> [Cache Redis] -> [Banco]
```
- Leitura: API olha o cache; se não achar, busca no banco e guarda.
- Escrita: gera o código, grava no banco.

**6. Trade-offs**
- **Gerar o código**: aleatório + conferir se já existe (simples) ou contador convertido para base 62 (sem colisão, mas o contador vira um ponto central).
- **301 ou 302**: 301 o navegador guarda e não volta mais ao servidor (mais rápido, mas você perde a contagem de cliques); 302 passa sempre por você.
- **Ponto único de falha**: um banco só. Para crescer: réplicas de leitura (o tráfego é quase todo leitura).

## Trade-offs: erros que mais derrubam

| Erro | Em vez disso |
|---|---|
| Começar desenhando sem perguntar nada | Gaste os primeiros minutos nos requisitos |
| Colocar Kafka, Kubernetes e microsserviços "porque é moderno" | Cada peça precisa de um motivo vindo dos requisitos |
| Ficar em silêncio pensando | Pense em voz alta, mesmo com dúvida |
| Fingir que conhece algo | "Não usei na prática, mas pelo que entendo funciona assim…" é uma resposta honesta e boa |
| Não falar de nenhum trade-off | Para cada escolha, diga o que ganhou e o que perdeu |

## Na entrevista

Isto **é** a entrevista. Treine o roteiro até ele sair automático. Um júnior que segue os 6 passos com calma já se destaca.

## Pratique

Abra a página **Entrevistas** e faça o encurtador sozinho, passo a passo, sem olhar esta lição. Depois compare. Em seguida tente o **xadrez online**.
