---
title: Estimativas de tráfego e espaço
resumo: Como sair do número de usuários e chegar aos pedidos por segundo, aos GB por ano e à velocidade da rede.
videos: estimativas
quiz:
  - pergunta: "O app recebe 864.000 pedidos em um dia. Qual é a média por segundo?"
    opcoes: ["100", "10", "1.000", "24"]
    certa: 1
    porque: "Um dia tem 86.400 segundos. Dividindo 864.000 por 86.400 você chega a 10."
  - pergunta: "Mil fotos de 2 MB entram por dia. Quanto espaço os originais ocupam em 30 dias sem exclusões?"
    opcoes: ["2 GB", "6 GB", "60 GB", "600 GB"]
    certa: 2
    porque: "São 2.000 MB por dia. Em 30 dias são 60.000 MB ou 60 GB em unidades decimais."
  - pergunta: "A rede precisa entregar 10 MB por segundo. Quantos megabits por segundo são esses?"
    opcoes: ["10", "1,25", "100", "80"]
    certa: 3
    porque: "Cada byte tem oito bits. Multiplique por oito para passar de MB/s para Mb/s."
---

## Em uma frase

Uma **estimativa** é uma conta aproximada que ajuda você a decidir se o problema maior vai ser atender pedidos, guardar dados ou transportar tudo pela rede.

## Por que isso existe

Alguém diz que o app de receitas vai ter um milhão de usuários. Você já consegue escolher o tamanho do servidor? Falta saber quantos abrem o app por dia. E o que fazem quando entram.

Uma pessoa pode ler uma receita de texto em poucos segundos. Outra pode assistir a um vídeo de meia hora. Cada uma conta como um usuário ativo, mas o trabalho que dão para a rede é bem diferente.

Antes de desenhar o sistema, vale gastar dois minutos fazendo umas contas no papel. Na entrevista, isso também ajuda a descobrir quais perguntas ainda faltam.

## Analogia

Você vai comprar pão para um encontro de família. Há 80 pessoas no grupo de mensagens, 40 confirmaram presença e cada uma costuma comer dois pães. Você começa com 80 pães.

Para decidir quantas pessoas vão servir o café, a pergunta muda. Os convidados chegam juntos às oito ou aparecem aos poucos até o meio-dia? A quantidade de pão é a mesma. A fila pode ser bem diferente.

## Como funciona

Vamos fazer a conta de um dia no app de receitas. Vamos usar unidades decimais para facilitar as contas. Aqui, 1 MB vale 1.000 kB e 1 GB vale 1.000 MB.

**1. Quantos pedidos chegam por segundo?**

Dos usuários cadastrados, 86.400 pessoas diferentes abrem o app por dia. Esse número é o **DAU** (usuários ativos por dia). Quem volta três vezes no mesmo dia conta uma vez.

Cada pessoa faz, em média, 20 consultas de receitas por dia. Vamos supor que cada consulta gere um pedido à API. Chamamos a quantidade de consultas por segundo de **QPS**.

```
86.400 pessoas x 20 consultas = 1.728.000 consultas por dia
24 x 60 x 60 = 86.400 segundos por dia
1.728.000 / 86.400 = 20 consultas por segundo
```

Perto do almoço, suponha que o movimento chegue a cinco vezes a média. São **100 consultas por segundo** no pico. O fator cinco é uma hipótese. Se o app já existe, confira os horários de maior movimento nos registros.

**2. Quanto espaço novo é preciso por ano?**

Todo dia os autores publicam 500 receitas novas. Cada uma tem uma foto de 2 MB. Vamos contar só as fotos originais e supor que ninguém apague uma receita.

```
500 fotos x 2 MB = 1.000 MB por dia = 1 GB por dia
1 GB por dia x 365 dias = 365 GB por ano
```

Com uma segunda cópia integral de cada foto, o total sobe para 730 GB. Ainda faltam os textos e as miniaturas. Abrir uma foto mil vezes faz a rede trabalhar mais. A foto original continua ocupando os mesmos 2 MB.

**3. Qual é a largura de banda necessária?**

A **largura de banda** indica quantos dados a conexão consegue transportar por segundo. No pico, cada uma das 100 consultas traz uma resposta de 50 kB, sem a foto.

```
100 respostas por segundo x 50 kB = 5 MB/s
5 MB/s x 8 bits por byte = 40 Mb/s
```

Se cada consulta também baixar uma foto de 2 MB, só as fotos vão exigir 200 MB/s ou 1.600 Mb/s. Agora você tem um bom motivo para testar miniaturas no celular.

## Trade-offs: qual número usar?

| Para decidir | Comece com | Confira depois |
|---|---|---|
| Capacidade da API | Pedidos no pico | Teste de carga com consultas reais |
| Espaço em disco | Dados novos por dia | Cópias, exclusões e crescimento |
| Rede | Respostas por segundo vezes o tamanho | Compressão e uso de cache |

Evite contratar capacidade com base só na média diária. E não trate a conta do pico como uma medição exata. Uma foto maior já muda bastante o resultado.

## Na entrevista

Escreva a unidade ao lado de cada número. Diga quais valores recebeu e quais supôs. Termine com uma decisão que a conta ajudou a tomar. Aqui, eu mediria primeiro o tamanho das imagens entregues no celular.

## Pratique

1. No papel, dobre o DAU e mantenha as 20 consultas por pessoa e o pico de cinco vezes a média. Qual é o novo pico?
2. Troque cada foto entregue por uma miniatura de 100 kB. Calcule o tráfego das miniaturas no novo pico.
3. Confira se chegou a 200 consultas por segundo e 160 Mb/s de imagens. Se os autores continuarem enviando 500 originais por dia, o espaço anual dos originais muda?
