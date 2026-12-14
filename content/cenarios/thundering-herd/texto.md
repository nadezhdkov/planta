---
title: Thundering herd
summary: Uma chave popular do cache expira e todas as requisições batem no banco ao mesmo tempo.
---

70% do tráfego pede **um único valor popular** (digamos, a página inicial). Montar esse valor leva uma consulta pesada de um segundo, então ele fica no cache por 15 segundos. Enquanto está lá, o banco quase não trabalha.

Quando ele **expira**, milhares de requisições erram o cache *ao mesmo tempo* e vão todas ao banco reconstruir o mesmo valor. O banco aguenta 400 requisições por segundo; de repente recebe umas 1.400. Ele fica lento, as requisições dão timeout e, como ele está lento, o valor demora ainda mais para voltar. Essa debandada é o **thundering herd** (também chamado de *cache stampede*).

### Experimente

1. Aperte **▶ Rodar** e olhe o relógio. Perto de **15 s** o banco fica vermelho e aparecem erros.
2. Clique no **Cache** e ligue **Agrupar requisições**. Agora só *uma* requisição vai buscar o valor; as outras esperam por ela. Rode de novo.
3. Desligue o agrupamento e ligue **Renovar antes**: o valor é renovado em segundo plano *antes* de expirar, e não existe buraco nenhum.
4. Extra: e se você dobrar a capacidade do banco? Ajuda, mas você paga por um banco maior que fica parado 99% do tempo.

### Na vida real

- *Agrupar requisições* também é chamado de *single flight* ou *lock por chave*.
- Somar um **jitter** aleatório ao TTL evita que muitas chaves expirem juntas.
- *Renovar antes* também é conhecido como *stale-while-revalidate*: entrega o valor antigo enquanto busca o novo.
