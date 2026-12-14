---
title: DNS e rede
resumo: Como o seu pedido encontra o servidor certo, e por que a distância deixa tudo mais lento.
videos: dns-e-rede
quiz:
  - pergunta: O que o DNS faz?
    opcoes: [Criptografa a conexão, Traduz um nome (exemplo.com) para um endereço IP, Guarda as páginas em cache, Divide o tráfego entre servidores]
    certa: 1
    porque: DNS é a "agenda de contatos" da internet. Você sabe o nome, ele devolve o número (IP).
  - pergunta: Seus usuários estão no Brasil e o servidor nos EUA. Mesmo com um servidor rapidíssimo, cada pedido leva no mínimo ~120 ms. Por quê?
    opcoes: [O servidor é fraco, É a distância física — a luz leva tempo para ir e voltar, O DNS é lento, O banco de dados é lento]
    certa: 1
    porque: Nada passa da velocidade da luz. Distância é latência. Por isso existem CDNs e servidores em várias regiões.
  - pergunta: Para um jogo online onde perder um pacote não importa mas atraso importa muito, qual protocolo é mais comum?
    opcoes: [TCP, UDP, FTP, SMTP]
    certa: 1
    porque: UDP não espera confirmação nem reenvia; é mais rápido e o jogo ignora o pacote perdido.
---

## Em uma frase

**DNS** transforma nomes em endereços, e a **rede** leva os pedidos até lá. Cada salto custa tempo.

## Por que isso existe

Computadores se acham por **endereço IP** (`142.250.79.14`), mas pessoas lembram nomes (`google.com`). E o IP de um serviço pode mudar (servidor novo, outra região). O DNS deixa você trocar o endereço sem que ninguém precise decorar nada novo.

## Analogia

- **DNS** é a agenda do celular: você procura "Mãe" e ele disca o número.
- **IP** é o endereço da casa.
- **Porta** é o número do apartamento (o servidor web costuma ficar na 443).
- **TCP** é carta registrada: chega na ordem e você sabe que chegou. **UDP** é panfleto: rápido, mas pode se perder.

## Como funciona

```
1. Navegador: "qual o IP de loja.com?"
2. DNS responde: 203.0.113.10   (e o navegador guarda isso por um tempo — o TTL)
3. Navegador abre conexão TCP + TLS (o cadeado do HTTPS) com 203.0.113.10:443
4. Manda o pedido HTTP, recebe a resposta
```

Partes que custam tempo:

| Etapa | Tempo típico |
|---|---|
| Consulta DNS (sem cache) | 20 a 100 ms |
| Abrir conexão TCP + TLS | 1 a 2 idas e voltas |
| Ida e volta dentro da mesma cidade | 1 a 5 ms |
| Ida e volta Brasil ↔ EUA | 100 a 150 ms |

Por isso as conexões são **reaproveitadas** (keep-alive, HTTP/2): abrir de novo toda hora seria caro.

### TCP x UDP

| | TCP | UDP |
|---|---|---|
| Garante entrega e ordem | Sim | Não |
| Velocidade | Um pouco mais lento | Mais rápido |
| Uso comum | Sites, APIs, bancos | Jogos, chamadas de vídeo, DNS |

## Trade-offs

- **TTL do DNS**: TTL longo = menos consultas, mas uma troca de servidor demora para chegar a todos. TTL curto = troca rápida, mais consultas.
- **Distância**: se a maioria dos usuários está no Brasil, coloque os servidores em São Paulo (AWS `sa-east-1`, Azure `Brazil South`). A latência cai mais que qualquer otimização de código.
- **DNS também balanceia**: ele pode devolver IPs diferentes para pessoas diferentes (por região, por exemplo).

## Na entrevista

Você raramente vai desenhar o DNS, mas vale **uma frase** no começo do fluxo: "o cliente resolve o domínio pelo DNS e chega no load balancer". E, quando falar de usuários espalhados pelo mundo, lembre que **distância é latência**: isso justifica CDN e várias regiões.

## Pratique

No terminal, rode `nslookup google.com` (ou `dig google.com`) e veja os IPs. Depois `ping google.com` e anote o tempo. Compare com `ping` para um site de outro país. A diferença é a distância.
