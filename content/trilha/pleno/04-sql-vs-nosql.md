---
title: SQL ou NoSQL?
resumo: Como escolher um banco a partir das perguntas que seu app faz e das regras que ele precisa cumprir.
videos: sql-vs-nosql
pratica: dynamo-provisionado
quiz:
  - pergunta: "O suporte cruza clientes, pedidos e entregas de jeitos diferentes todo dia. Por onde começar?"
    opcoes: ["Um arquivo por tela", "Um banco relacional", "Um cache por cliente", "Uma fila de entregas"]
    certa: 1
    porque: "As tabelas e as consultas SQL ajudam a combinar dados sem prever cada relatório antes."
  - pergunta: "Qual propriedade evita salvar só metade de uma transação?"
    opcoes: ["Durabilidade", "Isolamento", "Consistência", "Atomicidade"]
    certa: 3
    porque: "As mudanças da transação entram juntas ou são desfeitas juntas."
  - pergunta: "Você sempre busca uma sessão pelo código exato. Qual modelo combina diretamente com isso?"
    opcoes: ["Chave e valor", "Grafo de amizades", "Fila de trabalho", "Planilha de totais"]
    certa: 0
    porque: "O código é a chave. O valor contém os dados da sessão."
---

## Em uma frase

Um banco **relacional** organiza dados em tabelas ligadas entre si. **NoSQL** é o nome de uma família de modelos que organizam os dados de outras formas.

## Por que isso existe

Você vai fazer o sistema de uma livraria. O caixa quer saber se ainda tem um livro no estoque. A gerente quer saber quais autores venderam mais no Ceará em março. O leitor quer abrir a lista de favoritos pelo celular.

São três perguntas sobre a mesma loja. Para responder à primeira, talvez baste olhar uma linha. Para a segunda, você precisa juntar informações de vários lugares. A forma de guardar os dados muda o trabalho que cada pergunta dá.

## Analogia

Imagine um fichário com uma ficha por cliente e outro com uma ficha por compra. Na compra, você anota o número do cliente. Se ele mudar de telefone, você corrige uma ficha só.

Agora pense numa pasta com a cópia completa de cada pedido, incluindo o endereço usado naquele dia. Para despachar um pacote, basta abrir a pasta certa. E você consegue saber onde entregou mesmo que a pessoa mude de casa depois.

## Como funciona

Em um banco relacional, como o PostgreSQL, cada tabela tem linhas e colunas. Você usa uma linguagem chamada **SQL** para fazer perguntas. Uma operação chamada **JOIN** combina linhas relacionadas por um campo em comum.

```
Clientes                       Pedidos
id | nome                      id | cliente_id | total
 7 | Bia                       31 |     7      | R$ 40
                               32 |     7      | R$ 25
```

O número 7 liga as duas compras à Bia. Para saber quanto ela gastou, você soma os valores e chega a R$ 65.

Agora imagine que a Bia quer comprar o último exemplar de um livro. Você precisa registrar o pedido e dar baixa no estoque de uma só vez. Uma **transação** reúne essas mudanças. A sigla **ACID** resume quatro garantias importantes.

- **Atomicidade** significa que, se a segunda etapa falhar e a transação for cancelada, a primeira também é desfeita.
- **Consistência** mantém as regras definidas no banco. Por exemplo, você pode proibir estoque negativo.
- **Isolamento** controla como compras simultâneas interferem umas nas outras. Se duas pessoas disputam o último livro, peça ao banco que só reduza o estoque se ainda houver um exemplar. Confirme a compra apenas se a operação alterar a linha.
- **Durabilidade** significa que uma compra confirmada deve continuar gravada mesmo depois de reiniciar o banco.

Alguns bancos NoSQL também oferecem transações. Confira quais dados podem entrar na mesma operação e quanto isso custa.

## Trade-offs: qual modelo facilita a consulta?

| Modelo | Exemplo na livraria | O que merece atenção |
|---|---|---|
| Relacional | Cruzar vendas, autores e cidades | Consultas grandes precisam de bons índices para localizar as linhas |
| Chave e valor | Buscar a sessão pelo código | Procurar pelo conteúdo do valor pode sair caro |
| Documento | Ler a ficha de um livro com fotos e capítulos | Dados repetidos em várias fichas podem ficar diferentes |
| Colunas largas (wide-column) | Agrupar leituras por leitor e ordenar por data dentro do grupo | Buscar por livro pode exigir outra organização |
| Grafo | Seguir ligações entre leitores, amigos e autores | Para buscar só pelo código há opções mais simples |

Se a loja ainda está descobrindo de quais relatórios precisa, eu começaria com um banco relacional. Evitaria manter cinco bancos só porque cada um combina com uma tela. Cada banco a mais precisa de monitoramento, cópias de segurança e gente que saiba restaurar os dados.

## Aprofunde: o banco pelos atributos, não pelo rótulo

"Relacional para dados com relação, NoSQL para o resto" é a resposta superficial. Pergunte antes: **o que o sistema precisa quando a rede falha** (consistência ou disponibilidade) e **quanta latência ele tolera** (veja CAP e PACELC, nível Sênior). Uma fintech escolhe consistência; uma rede social aceita consistência eventual para curtidas. Muitos sistemas grandes **combinam os dois**: um campo no SQL aponta para um item no NoSQL (a chave de um documento) ou para um arquivo no S3. E para começar, a regra é: **SQL por padrão**, e NoSQL quando você consegue justificar (latência muito baixa, esquema que muda, vazão enorme).

Para dominar a parte SQL, veja a trilha **SQL**: modelagem, JOIN, índices e transações.

## Na entrevista

Escreva duas consultas frequentes e uma regra que nunca pode ser quebrada. Mostre como você buscaria os dados e o que aconteceria com duas compras ao mesmo tempo. Depois discuta o custo de reservar capacidade para o pico.

## Pratique

Abra **NoSQL provisionado ou sob demanda?** no simulador.

1. Aperte **Rodar**. A **Tabela de pedidos** tem capacidade reservada de 1.000 pedidos por segundo. Observe os erros quando chegam 3.200.
2. Ligue **Sob demanda** na tabela. Veja como mudam os erros e o custo estimado ao longo de uma rajada.
3. Desligue **Sob demanda** e ajuste **Capacidade** para 3.500. Compare o custo entre rajadas. Que parte da capacidade paga fica sem uso?
