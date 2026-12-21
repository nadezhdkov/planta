---
title: Load balancer
resumo: Como dividir os pedidos entre servidores e manter o app funcionando quando um deles cai.
videos: load-balancer
pratica: load-balancing
quiz:
  - pergunta: "Três servidores saudáveis recebem seis pedidos em round robin. Quantos vão para cada um?"
    opcoes: ["Um", "Dois", "Três", "Seis"]
    certa: 1
    porque: "O balanceador dá duas voltas na lista. Cada servidor recebe um pedido por volta."
  - pergunta: "Você quer mandar /fotos e /compras para serviços diferentes no mesmo endereço HTTPS. O que precisa ler?"
    opcoes: ["A porta de origem", "O tamanho do pacote", "O número de conexões", "O caminho da requisição HTTP"]
    certa: 3
    porque: "Um balanceador de camada 7 pode ler esse caminho depois de abrir a conexão segura."
  - pergunta: "O health check tirou um servidor da lista. Por que ainda há erros?"
    opcoes: ["Pode faltar capacidade nos que sobraram", "O teste apaga os dados", "A porta muda automaticamente", "Todo pedido passa pelo servidor que caiu"]
    certa: 0
    porque: "Detectar a queda evita mandar pedidos para lá. O trabalho agora precisa caber nos outros servidores."
---

## Em uma frase

O **load balancer** (balanceador de carga) recebe o tráfego em um endereço e escolhe qual servidor vai atender cada conexão ou pedido.

## Por que isso existe

Você colocou três cópias do site de uma loja no ar. Como o celular do cliente descobre que a primeira está ocupada e a segunda acabou de cair? Imagine ter que atualizar o app toda vez que você troca uma máquina.

Com um balanceador na frente, o app continua usando o mesmo endereço. Você pode tirar uma cópia para atualizar o código e colocar outra no lugar. Só precisa mudar a lista de destinos que o balanceador usa.

## Analogia

Pense na fila única do supermercado. Uma pessoa na frente indica o caixa para onde você deve ir. Se um caixa fecha, ela para de mandar gente para lá.

Agora olhe os carrinhos. Um caixa recebeu três pessoas com uma garrafa de água cada. Outro recebeu uma família com as compras do mês. Contar clientes é fácil. Descobrir quem vai terminar primeiro é mais complicado.

## Como funciona

```
                         +--> [API 1]
[App] --> [Balanceador] -+
                         +--> [API 2]
```

Existem várias regras para escolher o destino. Duas bem comuns são estas.

- **Round robin** segue uma ordem. Com duas máquinas, a sequência é 1, 2, 1, 2. Funciona bem quando elas têm capacidade parecida e os pedidos dão mais ou menos o mesmo trabalho.
- **Least connections** escolhe quem tem menos conexões abertas. Se a API 1 mantém 80 conexões e a API 2 mantém 20, a próxima vai para a 2. Ajuda quando algumas conversas duram muito. Mas uma conexão parada também entra na conta.

Para saber quem pode receber tráfego, o balanceador faz um **health check**. De tempos em tempos, ele pode pedir uma página simples, como `/saude`. Depois de algumas falhas seguidas, tira aquela máquina da lista. Continua testando e pode recolocá-la quando ela se recuperar.

Enquanto a queda ainda não foi detectada, alguns pedidos podem falhar. E se a máquina responde ao teste, mas trava ao atender uma compra? Vale conferir se o teste representa o que a aplicação precisa para trabalhar.

Outra escolha é o que o balanceador consegue enxergar. Os números abaixo indicam camadas da comunicação pela rede.

## Trade-offs: camada 4 ou camada 7?

| Tipo | O que enxerga | Quando usar |
|---|---|---|
| L4, transporte | Endereços IP e portas | Para encaminhar conexões TCP sem precisar entender o conteúdo |
| L7, aplicação | Dados do pedido, como o caminho HTTP | Para mandar `/fotos` e `/compras` para grupos diferentes de servidores |

Em HTTPS, o conteúdo viaja protegido. Para ler o caminho, o balanceador precisa encerrar a conexão segura do cliente ali. Ele pode abrir outra conexão segura até a API.

E se o login só existir na memória da API 1? Uma **sessão fixa** (sticky session) tenta mandar a pessoa sempre para a mesma cópia, por exemplo usando um cookie. Isso ajuda a manter um app antigo funcionando. Só que alguns servidores podem ficar bem mais ocupados. Se a API 1 cair, a sessão pode sumir. Se puder compartilhar as sessões, fica mais fácil distribuir a carga.

## Aprofunde: camadas, tipos e algoritmos

**Onde ele fica.** Balanceadores existem em hardware (F5, Citrix NetScaler), em software (Nginx, HAProxy, Traefik) e como serviço de nuvem (AWS ALB e NLB, Google Cloud Load Balancer, Azure Load Balancer e Application Gateway).

**Camada 4 ou camada 7?** A pergunta aparece em entrevista. A camada define o que o balanceador **enxerga**:

- **Camada 4** (transporte, TCP/UDP) olha só IP e porta. É como um entregador que leva a carta sem abrir. É rápido e indicado para WebSocket em grande volume, jogos e UDP (videochamada).
- **Camada 7** (aplicação, HTTP) abre a carta. Roteia por URL, lê cookies e cabeçalhos, valida token e aplica limite de requisições. Cobre cerca de 90% dos casos de aplicações web, APIs REST e microsserviços.

**Algoritmos mais comuns:**

| Algoritmo | Como decide | Bom para |
|---|---|---|
| **Round robin** | Um de cada vez, em círculo | Servidores iguais e requisições parecidas (é o padrão) |
| **Weighted round robin** | Em círculo, com pesos | Máquinas de tamanhos diferentes |
| **Least connections** | Quem tem menos conexões ativas | Requisições de duração muito diferente |
| **Least time** | Quem responde mais rápido | Latência variável (no Nginx, exige a versão paga) |
| **Sticky** (por cookie ou IP hash) | Sempre o mesmo servidor para a mesma pessoa | Aplicações antigas com sessão no servidor |

Em Nginx, um bloco `upstream` lista os servidores e o `proxy_pass` aponta para o grupo. Lembre que **o balanceador também é um ponto único de falha**: em produção há mais de um, com um endereço compartilhado.

## Na entrevista

Faça a conta para o dia da falha. Com 1.500 pedidos por segundo e capacidade de 1.000 por máquina, duas dão conta em condições normais. Com três, você pode perder uma e continuar atendendo. Essa folga de uma máquina é chamada de **N+1**.

## Pratique

Abra **Balanceamento e falha** e aperte **Rodar**.

1. Confira quantos dos 1.500 pedidos por segundo chegam a cada API.
2. Na **API 1**, marque **Fora do ar (caiu)**. Veja quanto trabalho sobra para a **API 2**.
3. Com a primeira ainda fora, desligue **Health check** no balanceador. A carga da segunda caiu. O que aconteceu com os pedidos que deixaram de chegar à segunda API?
