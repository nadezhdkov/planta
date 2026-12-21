---
title: Sharding e partições quentes
resumo: Como dividir os dados entre bancos e descobrir por que um deles está cheio enquanto os outros estão livres.
videos: sharding
pratica: shard-skew
quiz:
  - pergunta: "O que muda ao dividir pedidos em shards por loja?"
    opcoes: ["Todo banco recebe uma cópia completa", "Cada banco fica responsável por uma parte das lojas", "Os pedidos deixam de ter código", "O sistema dispensa índices"]
    certa: 1
    porque: "A chave da loja indica onde procurar os pedidos dela. É possível replicar cada parte separadamente."
  - pergunta: "Uma loja recebe metade das vendas e a chave é o código da loja. Por que o hash pode não resolver?"
    opcoes: ["O hash apaga pedidos", "O hash ordena por preço", "O mesmo código continua indo para um único destino", "O hash impede leituras"]
    certa: 2
    porque: "Espalhar códigos diferentes ainda deixa juntas todas as vendas da loja mais popular."
  - pergunta: "O que medir para descobrir uma partição quente?"
    opcoes: ["Apenas o total de usuários", "A versão do app", "Só o espaço livre total", "Tráfego e tempo de resposta por shard"]
    certa: 3
    porque: "A média do conjunto pode esconder uma fila enorme em um único banco."
---

## Em uma frase

**Sharding** é dividir os dados entre bancos de forma que cada um guarde e atenda uma parte do conjunto.

## Por que isso existe

Um site de ingressos vende entradas para milhares de eventos. O banco recebe tantas gravações que a fila cresce mesmo depois de melhorar as consultas e trocar a máquina por uma maior.

Uma réplica de leitura ajuda quem está procurando eventos. Só que cada venda ainda precisa passar pelo mesmo primário. Para dividir as escritas, que tal deixar um banco cuidar de alguns eventos e outro cuidar do restante?

## Analogia

Imagine a retirada de kits de uma corrida. Há três mesas. Uma atende sobrenomes de A a F, outra de G a M e a última de N a Z. Você lê a placa e já sabe para onde ir.

Se aparecer um grupo enorme da família Silva, a última mesa vai ter fila. Pode até sobrar gente para atender nas outras duas, mas os kits dos Silva estão todos na mesma mesa.

## Como funciona

Cada parte dos dados fica em um **shard**. Para descobrir o destino, um roteador lê um campo do pedido. Esse campo é a **chave de partição**. Vamos escolher o código do evento.

```
[Venda do evento 81] --> [Roteador] --> [Shard 2]
                                |
                    consulta a regra de divisão
```

Há duas formas comuns de montar a regra.

- **Por faixa** (range). Eventos de 1 a 50 vão para o primeiro banco, de 51 a 100 para o segundo e assim por diante. É fácil buscar uma sequência de códigos. Se os eventos novos concentram as vendas, o último banco sofre.
- **Por hash**. Uma função transforma o código em um número que indica o grupo de destino. Códigos vizinhos podem cair em bancos distantes. Isso ajuda a espalhar eventos diferentes, mas uma busca por faixa pode precisar consultar todos os bancos.

Agora começam as vendas do show mais esperado do ano. Quase todo pedido traz o código 81. Mesmo com um bom hash, aquele código aponta sempre para o mesmo lugar. É uma **partição quente**, uma parte dos dados que recebe trabalho demais.

Para leituras repetidas do cartaz, uma cópia em cache pode ajudar. Para vender lugares numerados, uma opção é usar o evento junto com o setor como chave. Arquibancada e pista podem ir para bancos diferentes. Cada assento deve ter um único banco responsável pela reserva.

## Trade-offs: o que fica mais caro?

| Chave | Consulta direta | Trabalho extra |
|---|---|---|
| Evento | Listar as vendas do show | Aguentar um show muito popular |
| Evento e setor | Conferir lugares de um setor | Somar as vendas de todos os setores |
| Comprador | Mostrar os ingressos de uma pessoa | Descobrir se outra pessoa já reservou o assento |

Dividir os dados também complica mudanças de capacidade. Para redistribuir os grupos entre bancos, você faz um **resharding**. Imagine mover o setor A para um banco novo enquanto a bilheteria continua aberta.

Primeiro copie os dados daquele setor. Registre e aplique as vendas que chegaram durante a cópia. Faça uma pausa curta nas escritas do setor para aplicar as últimas mudanças e conferir as reservas. Depois mude a rota e libere as escritas só no destino novo. Uma API com a rota antiga precisa ser impedida de vender no banco anterior.

Se um banco atende bem e suas consultas cruzam muitos grupos, evite essa complexidade por enquanto.

## Aprofunde: a chave certa e a ordem do crescimento

**Antes de fragmentar**, tente (nesta ordem): escalar na vertical, criar índices, otimizar consultas, usar cache e adicionar réplicas de leitura. Réplicas escalam a **leitura**, não a escrita. Sharding é a escalabilidade horizontal da **escrita** e do armazenamento: cada shard é um banco de verdade, com memória, CPU e disco próprios.

**Três qualidades de uma boa chave:**

1. **Afinidade de relacionamento.** A chave está nas tabelas que se relacionam (usuário, posts e comentários vão juntos para o mesmo shard), para as consultas mais comuns não cruzarem shards.
2. **Alta cardinalidade.** Muitos valores diferentes. (Fragmentar por "país" cria poucos pedaços enormes.)
3. **Distribuição uniforme e aleatória.** Fragmentar por **data de criação** gera um *hotspot*: o shard mais recente recebe quase todo o tráfego.

**Hash com módulo.** Como as chaves podem não ser números, aplica-se uma função de hash determinística e usa-se `hash(chave) % número_de_shards`. Problema: **trocar o número de shards muda o resultado para quase todas as chaves**, e os dados precisam ser redistribuídos. Isso se resolve com **hash consistente**, em que adicionar um shard move só uma fração das chaves. Para criar IDs sem colisão entre shards, usa-se um gerador distribuído (como o Snowflake).

**Problemas que o sharding traz:**

- **Celebridade** (*hot key*): uma chave com muito mais tráfego que as outras (a conta do astro com 50 milhões de seguidores). Mesmo um bom hash manda tudo para um shard.
- **Consultas entre shards**: o JOIN que juntava tudo vira várias consultas e a junção acontece na aplicação.
- **Transações distribuídas**: uma operação que toca dois shards não tem `COMMIT` único. Usa-se o padrão **Saga** e aceita-se consistência eventual.
- **Tabelas sem relação com a chave** (países, moedas): podem ser copiadas inteiras para todos os shards ou guardadas num shard global.

**Sharding não conserta um monolito gigante.** Um sistema inteiro não se fragmenta por uma só chave. Primeiro separe em contextos (microsserviços com DDD, veja a lição de monólito) e só então fragmente o que realmente cresceu.

## Na entrevista

Quem entrevista espera que você justifique a chave com uma consulta comum e com o pior pico do ano. Mostre como detectaria o desequilíbrio. Se a migração falhar depois da primeira venda no destino novo, explique por que restaurar a rota antiga sem transferir essa venda pode liberar o mesmo assento duas vezes.

## Pratique

Abra **Shards e skew** no simulador.

1. Aperte **Rodar**. Confira a divisão de 900 pedidos por segundo entre três bancos com capacidade de 400 cada.
2. No roteador, ajuste **Desequilíbrio** para 50%. Veja qual banco recebe 600 pedidos por segundo. Quanto recebem os outros dois?
3. Mantenha a divisão e aumente a **Capacidade** do **Shard 1** para 700. O que aconteceu com os erros? E com a distribuição dos pedidos?
