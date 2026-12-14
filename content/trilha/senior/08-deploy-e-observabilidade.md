---
title: Deploy e observabilidade
resumo: Como colocar uma versão no ar aos poucos, perceber um problema e decidir quando voltar atrás.
videos: deploy-observabilidade
quiz:
  - pergunta: "Uma versão nova recebe 5% do tráfego enquanto a antiga atende o restante. Qual estratégia está em teste?"
    opcoes: ["Backup", "Replicação", "Canary", "Sharding"]
    certa: 2
    porque: "No canary você começa com uma parte pequena do tráfego para observar o efeito da mudança."
  - pergunta: "Como descobrir em qual serviço uma compra específica passou mais tempo?"
    opcoes: ["Seguir o trace daquela compra", "Contar os usuários do mês", "Conferir o tamanho do código", "Olhar só a média diária de erros"]
    certa: 0
    porque: "O trace reúne as etapas da mesma requisição e mostra quanto tempo cada uma levou."
  - pergunta: "A meta é concluir com sucesso pelo menos 99,9% de 100.000 buscas válidas. Quantas podem falhar sem ficar abaixo da meta?"
    opcoes: ["10", "100", "1.000", "9.990"]
    certa: 1
    porque: "A margem é de 0,1% do total. Isso dá 100 buscas nesse período."
---

## Em uma frase

**Deploy** é colocar uma versão do sistema no ar. **Observabilidade** é conseguir entender o que acontece lá dentro a partir dos sinais que ele produz.

## Por que isso existe

Você mudou a busca de um app de mercado para mostrar primeiro os itens em promoção. Os testes passaram. Em produção, a busca de "leite" funciona bem. Já quem digita "leite sem lactose" espera oito segundos e às vezes desiste.

Se você olhar só se o servidor está ligado, está tudo bem. Se olhar apenas a média de todas as buscas, pode deixar passar a demora de quem digita várias palavras. Como perceber o problema antes que ele atinja a loja inteira?

## Analogia

Imagine que uma rede de restaurantes mudou a receita do molho. Antes de mandar a receita para todas as lojas, a equipe testa em uma unidade. Ela mede quantos pratos voltam, lê os comentários e acompanha o preparo de um prato que demorou.

Cada sinal ajuda a responder uma pergunta diferente. Quantos clientes tiveram problema? O que eles perceberam? Em qual etapa a cozinha perdeu tempo?

## Como funciona

Há várias formas de controlar quem recebe uma mudança.

- No **blue/green**, você prepara dois ambientes. O azul atende os clientes. O verde recebe a versão nova. Depois dos testes, você muda o tráfego para o verde e mantém o azul pronto para uma volta rápida.
- No **canary**, você começa com uma parte pequena do tráfego, por exemplo 5%. Compara a versão nova com a antiga. Se os resultados forem bons e houver uma amostra suficiente, aumenta para 25%, depois para o restante.
- Uma **feature flag** é uma chave que liga ou desliga uma função do produto. Você pode publicar o código hoje e ativar a busca nova amanhã só para uma loja. Se der problema, desligue a chave.

```
                       +-- 95% --> [Busca antiga]
[Pedidos de busca] ----+
                       +--- 5% --> [Busca nova]
```

Para decidir se vale continuar, acompanhe três tipos de sinal.

1. **Métricas** são números ao longo do tempo. Compare erros e duração por versão. Se o percentil 95 (p95) está em dois segundos, cerca de 95% das buscas terminam em até dois segundos.
2. **Logs** são registros de acontecimentos. Uma linha pode informar que a consulta de promoções passou do prazo, com horário, versão e código da requisição. Evite guardar dados pessoais no registro.
3. **Traces** mostram o caminho de uma requisição pelos serviços. Seguindo o mesmo código, você pode descobrir que, dos oito segundos de uma busca, sete foram gastos esperando promoções.

Agora defina o que é uma experiência boa. Vamos definir um **SLO**, uma meta de nível de serviço. Em um período de 30 dias, pelo menos 99,9% das buscas válidas devem terminar com sucesso em até um segundo.

Em 100 mil buscas, até 100 podem falhar ou levar mais de um segundo sem romper a meta. Essa margem é o **orçamento de erro**. Se uma busca falhar e demorar, conte essa busca ruim uma vez só.

## Trade-offs: como escolher a estratégia?

| Escolha | Vantagem | Custo ou risco |
|---|---|---|
| Blue/green | Troca rápida entre versões | Manter dois ambientes consome recursos |
| Canary | Pouca gente vê a falha inicial | Um grupo pequeno pode deixar casos raros de fora |
| Feature flag | Desligar só a função com problema | Muitas chaves tornam os testes mais complicados |

Cuidado com a volta à versão antiga, chamada **rollback**. Se a versão nova apagou uma coluna do banco que a antiga ainda usa, trocar o tráfego de volta pode derrubar a busca. Mantenha a coluna até encerrar o período em que pode precisar voltar.

## Na entrevista

Quem entrevista espera um critério para parar a publicação. Se a versão nova tem 4% de buscas ruins e a antiga tem 0,1% em grupos comparáveis com milhares de buscas, eu interromperia a expansão. Desligaria a função, conferiria se a taxa voltou ao normal e usaria os traces para investigar a demora.

## Pratique

1. No papel, divida 20 mil buscas entre as versões do desenho. Quantas vão para a nova?
2. A versão nova teve 40 buscas ruins e a antiga teve 19. Calcule a porcentagem de cada grupo. Qual versão você manteria?
3. Escreva uma linha de log para uma busca lenta e desenhe o caminho pelo serviço de promoções. Use o mesmo código nos dois para conseguir ligar as pistas.
