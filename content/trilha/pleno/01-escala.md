---
title: Escala vertical e horizontal
resumo: Como atender mais gente e evitar que o carrinho suma quando o pedido muda de servidor.
videos: escala
pratica: autoscaling
quiz:
  - pergunta: "A API ganhou mais memória na mesma máquina. Que mudança foi essa?"
    opcoes: ["Escala horizontal", "Escala vertical", "Replicação do banco", "Divisão dos dados"]
    certa: 1
    porque: "Você aumentou os recursos de uma máquina. O número de máquinas continua igual."
  - pergunta: "O carrinho fica só na memória da API 1. O que pode acontecer se a API 2 atender o próximo pedido?"
    opcoes: ["O preço dobra", "O navegador fecha", "O carrinho aparece vazio", "A API 2 ganha memória"]
    certa: 2
    porque: "A segunda cópia não tem acesso ao que a primeira guardou na memória dela."
  - pergunta: "O banco já está no limite. O que vale investigar primeiro?"
    opcoes: ["Quais consultas ocupam o banco", "A cor do botão de compra", "Quantas cópias da API cabem no orçamento", "O tamanho do ícone do app"]
    certa: 0
    porque: "Mais cópias da API podem mandar ainda mais trabalho para o banco que já está cheio."
---

## Em uma frase

**Escalar** é aumentar a capacidade do sistema. Você pode dar mais recursos a uma máquina ou dividir o trabalho entre várias.

## Por que isso existe

Na terça, a pizzaria recebe poucos pedidos pelo app. Na sexta, às oito da noite, todo mundo abre o cardápio ao mesmo tempo. A foto da pizza aparece, mas colocar uma calabresa no carrinho leva dez segundos. Algumas pessoas desistem.

Você mede o tempo de cada etapa. O banco responde rápido. Já a API, que recebe os pedidos do app, passa quase todo o tempo com o processador ocupado. Até um pedido simples precisa esperar a vez. É aí que vale pensar em aumentar a capacidade da API.

## Analogia

Na cozinha, cabem quatro pizzas no forno. Você pode trocar o forno por um que comporte oito. Isso é **escala vertical**. Ou instalar outro forno de quatro. Isso é **escala horizontal**.

Com dois fornos, alguém precisa dividir os pedidos. E se houver só uma pessoa abrindo a massa, talvez os dois fornos passem boa parte da noite vazios.

## Como funciona

Vamos supor que uma máquina consiga atender 300 pedidos por segundo com um tempo de resposta aceitável. Na sexta chegam 700 por segundo.

1. Na vertical, você escolhe uma máquina com mais processadores ou memória. Depois repete o teste. Dobrar o número de processadores só ajuda na parte do trabalho que pode ser feita em paralelo.
2. Na horizontal, você liga três cópias da API. Um **balanceador** recebe os pedidos e escolhe uma cópia para cada um.
3. Com divisão uniforme, cada cópia recebe cerca de 233 pedidos por segundo. Parece confortável. Se uma cair, sobram duas para atender 350 cada. A fila volta.

```
                +--> [API 1] --+
[Balanceador] --+--> [API 2] --+--> [Banco]
                +--> [API 3] --+
```

Agora imagine que a API 1 guardou o carrinho na própria memória. Você acrescenta uma bebida e o balanceador escolhe a API 3. Cadê a pizza?

Para qualquer cópia conseguir atender você, guarde o carrinho em um lugar compartilhado, como o banco. A cada pedido, o app envia um identificador de sessão. A API confere a sessão e busca o carrinho correspondente. Chamamos essa API de **stateless**. Ela consegue atender o próximo pedido sem depender de informações que só existam na memória daquela máquina.

E quem liga as cópias? Com **auto scaling**, uma regra acompanha um sinal, como pedidos por segundo por cópia. Quando o valor sobe, o sistema liga mais cópias. Quando cai e fica baixo por um tempo, desliga algumas para economizar.

## Trade-offs: qual caminho escolher?

| Escolha | Quando ajuda | O que pesa |
|---|---|---|
| Máquina maior | O app ainda é pequeno e falta memória | Existe um tamanho máximo e a troca pode exigir uma pausa |
| Mais cópias | Há muitos pedidos independentes | Você precisa dividir o tráfego e cuidar das sessões |
| Ajuste automático | O movimento varia ao longo do dia | Medir a carga e ligar máquinas leva tempo |

Se o pico dura dois segundos e a regra só verifica a carga a cada quinze, o socorro pode chegar tarde. Para uma promoção com hora marcada, vale deixar cópias prontas antes de abrir as vendas.

## Aprofunde: a ordem em que o sistema cresce

Não existe uma mudança única que leve a 1 milhão de usuários. Cada passo resolve **um** gargalo e cria o próximo:

1. **Tudo num servidor** (API e banco juntos, DNS apontando para o IP). Os dois disputam CPU e memória, e a máquina é um ponto único de falha.
2. **Banco em outro servidor.** Agora dá para dimensionar cada um.
3. **Servidores de aplicação iguais atrás de um balanceador.** O IP público fica no balanceador e as máquinas, numa rede privada. Para isso funcionar, os servidores precisam ser **sem estado**: sessão de login não pode ficar presa a uma máquina (*sticky session* é o que se evita); mova a sessão para um armazenamento externo.
4. **Banco com réplicas.** Um nó recebe as escritas e várias réplicas atendem as leituras (que costumam ser muito mais frequentes). Se o principal cair, uma réplica é promovida. O preço é a **consistência eventual**: um produto recém-cadastrado pode demorar a aparecer na leitura.
5. **Cache** na frente do banco. O próprio cache pode cair, então ele também precisa de redundância.
6. **CDN** para arquivos estáticos, tirando carga dos servidores.
7. **Auto scaling**: o sistema cria e remove instâncias conforme o tráfego, dentro de um mínimo e de um máximo.
8. **Fila e workers** para o trabalho pesado (gerar relatório, processar imagem): a requisição devolve uma confirmação e o worker termina depois.
9. **Observabilidade e CI/CD**: logs, métricas, alertas e pipeline de entrega.
10. **Outra região**, com roteamento por geolocalização, para sobreviver à queda de um data center. É o passo que mais acrescenta complexidade, por causa da replicação entre regiões.

**SQL ou NoSQL no passo 1?** Comece com **SQL**. NoSQL entra quando você precisa de latência muito baixa, esquema flexível (logs, JSON que muda) ou vazão muito alta, e **precisa saber justificar** a escolha.

## Na entrevista

Comece perguntando quanto tráfego chega no pico e quanto uma cópia aguenta. Faça a conta em voz alta. No exemplo da pizzaria, eu deixaria quatro cópias prontas se fosse preciso aguentar a perda de uma. Depois verificaria se o banco suporta as consultas das três que sobraram.

## Pratique

Abra **Auto-scaling** no simulador.

1. Aperte **Rodar** e observe os erros da **API** durante uma rajada. Suba a **Capacidade** de 300 para 1.800 e compare a próxima rajada.
2. Volte para 300 e ligue **Auto scaling**. Espere pelo menos 30 segundos. Quantas cópias aparecem na API?
3. Coloque **Auto scaling: máximo de cópias** em 2 e aperte **Recomeçar**. Compare a capacidade máxima de duas cópias com os 1.600 pedidos por segundo do pico.
