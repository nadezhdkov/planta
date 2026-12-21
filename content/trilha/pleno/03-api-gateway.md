---
title: API Gateway e limite de pedidos
resumo: Como conferir quem está chamando a API e impedir que um único cliente ocupe todo o serviço.
videos: api-gateway
quiz:
  - pergunta: "O app recebeu HTTP 429. O que aconteceu?"
    opcoes: ["A senha venceu", "A página mudou de lugar", "O cliente passou do limite de pedidos", "O estoque acabou"]
    certa: 2
    porque: "O código 429 indica excesso de requisições. Vale conferir quanto tempo esperar antes de tentar de novo."
  - pergunta: "O balde tem 3 fichas e chegam 5 pedidos juntos. Cada pedido custa uma ficha. Quantos passam agora?"
    opcoes: ["Um", "Dois", "Três", "Cinco"]
    certa: 2
    porque: "Antes da próxima reposição só há fichas para três pedidos."
  - pergunta: "Ana entrou no app e pediu o endereço de uma compra do João. O que ainda precisa ser conferido?"
    opcoes: ["A velocidade do celular", "Se Ana pode acessar essa compra", "O número de servidores", "A data de instalação do app"]
    certa: 1
    porque: "Saber quem fez a chamada é só o primeiro passo. O serviço precisa conferir a permissão sobre aquela compra."
---

## Em uma frase

O **API Gateway** é a porta de entrada de um conjunto de APIs. Ele aplica regras comuns e encaminha cada pedido ao serviço certo.

## Por que isso existe

No app da farmácia, você busca um produto, vê suas compras e acompanha a entrega. Cada tela usa um serviço diferente. Agora a equipe decidiu que todos precisam conferir o login do mesmo jeito.

Dá para repetir o código nos três serviços. Mas, quando a regra mudar, alguém pode esquecer de atualizar um deles. Também fica difícil saber quantos pedidos uma pessoa fez no total se cada serviço só conta a própria parte.

Um gateway pode fazer essas verificações em um lugar só. O app conhece um endereço e o time pode mudar os serviços por trás dele.

## Analogia

Na entrada de uma feira, a equipe confere seu ingresso e indica o corredor da oficina que você escolheu. Algumas oficinas têm lugares reservados. Mesmo com o ingresso da feira, você só entra se seu nome estiver na lista daquela atividade.

O gateway faz o papel da equipe da entrada. Quem organiza a oficina ainda decide se aquela vaga é sua.

## Como funciona

```
                        +--> [Catálogo]
[App] --> [Gateway] ----+--> [Compras]
                        +--> [Entregas]
```

1. Depois do login, o app recebe uma credencial chamada **token**. Ele envia essa credencial junto com o pedido para abrir `/compras/42`.
2. O gateway verifica se a credencial é válida e se ainda está dentro do prazo. Essa parte de descobrir quem está pedindo se chama **autenticação**.
3. Ele confere se esse cliente ainda pode fazer pedidos naquele ritmo. É o **rate limiting**, ou limite de requisições por tempo.
4. Pelo caminho `/compras`, ele escolhe o serviço de compras. O serviço usa a identidade verificada para conferir se a pessoa pode ver a compra 42. Isso é **autorização**.

Por que limitar o ritmo? Imagine uma versão do app com um erro que atualiza o rastreio cem vezes por segundo. Poucos celulares podem ocupar toda a capacidade de entregas.

Uma regra simples é o **token bucket**. Aqui o token é uma ficha de consumo, diferente da credencial de login. Imagine um balde por conta.

- Cabem 10 fichas. O balde começa cheio.
- A cada segundo entram duas fichas. Se o balde já estiver cheio, as novas se perdem.
- Cada pedido gasta uma ficha. Sem ficha, o gateway recusa o pedido com **HTTP 429** (pedidos demais).

Se o app fizer oito pedidos de uma vez, ainda sobram duas fichas. Um segundo depois, há quatro. Assim o app consegue carregar várias partes da tela juntas, mas precisa diminuir o ritmo se continuar chamando a API.

Se a resposta trouxer o cabeçalho `Retry-After: 5`, espere cinco segundos antes de tentar de novo. Repetir na hora só aumenta o movimento na entrada.

## Trade-offs: quem divide o limite?

| Limite por | Quando ajuda | Onde pode atrapalhar |
|---|---|---|
| Conta | Uma pessoa usa vários aparelhos | Antes do login você ainda não sabe a conta |
| IP | Uma página é pública | Uma escola inteira pode acessar o site pelo mesmo IP |

O gateway também pode ficar sobrecarregado. Ele acrescenta uma etapa a cada pedido e precisa continuar disponível. Para uma API pequena com poucas rotas, uma função comum que roda antes de cada rota pode resolver com menos trabalho.

## Aprofunde: Nginx como proxy reverso e gateway

**Proxy comum** fica entre a rede interna (clientes) e a internet: filtra, bloqueia, registra e guarda cache. **Proxy reverso** fica na frente dos **servidores**: só ele aparece para a internet, e os servidores internos recebem os pedidos por ele. O Nginx faz isso e também serve arquivos estáticos, guarda cache e balanceia.

**Por que o Nginx aguenta tanta conexão?** Diferente do Apache clássico (um processo por requisição), ele tem **um processo mestre e vários workers assíncronos**, em geral um por núcleo de CPU.

Um *gateway* simples em Nginx, com uma porta de entrada para três serviços:

```nginx
server {
  listen 8080;
  location /      { proxy_pass http://127.0.0.1:3000; }   # front-end
  location /api/  { proxy_pass http://127.0.0.1:8000/; }  # back-end
  location /auth/ { proxy_pass http://127.0.0.1:5000/; }  # autenticação
}
```

**Armadilha da barra final.** `proxy_pass http://serv:8000/;` (com `/`) **remove** o prefixo da `location`; sem a barra, o prefixo é repassado ao serviço. Isso muda a URL que o back-end recebe, e arquivos do front-end (CSS, JS) deixam de carregar se o caminho base não foi ajustado.

Depois de editar a configuração, rode `nginx -s reload`. Mexer em arquivos estáticos não exige reload. E repita a lição do balanceador: **se o Nginx cai, todos os serviços atrás dele ficam indisponíveis**, então ele precisa de redundância.

## Na entrevista

Pergunte qual recurso precisa de proteção. Uma busca por nome e um relatório de um ano custam o mesmo? Eu começaria com limites separados. Se houver duas cópias do gateway, explicaria como manter a contagem por conta. Com baldes independentes, um cliente pode gastar fichas nos dois.

## Pratique

1. Desenhe um balde de seis fichas no papel. Coloque uma ficha por segundo até o limite de seis.
2. Comece com o balde cheio e faça oito pedidos juntos. Quantos recebem 429?
3. Espere três segundos e faça mais quatro pedidos juntos. Confira sua conta. Na primeira rodada faltam duas fichas e na segunda falta uma.
