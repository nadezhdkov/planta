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
  - pergunta: Na abertura de uma conexão TCP, qual é a ordem do three-way handshake?
    opcoes: ["SYN, SYN-ACK, ACK", "GET, 200, OK", "ACK, SYN, FIN", "DNS, TLS, HTTP"]
    certa: 0
    porque: "O cliente pede (SYN), o servidor confirma e pede de volta (SYN-ACK), o cliente confirma (ACK). Só depois disso os dados começam a passar."
  - pergunta: Para que serve o TLS no caminho até a página?
    opcoes: ["Descobrir o IP do domínio", "Verificar a identidade do servidor pelo certificado e combinar chaves para criptografar a conversa", "Dividir o tráfego entre servidores", "Guardar a página em cache"]
    certa: 1
    porque: "É o S do HTTPS. Sem ele, qualquer equipamento no caminho poderia ler ou alterar o que passa."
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

### A pergunta clássica: "o que acontece quando você digita google.com e aperta Enter?"

É uma das perguntas que mais cai em entrevista de júnior, porque numa resposta só o entrevistador testa DNS, TCP, TLS, HTTP e cliente-servidor. O caminho:

```
Navegador                         DNS                      Servidor (142.250.79.14:443)
   |-- "qual o IP de google.com?" -->|                              |
   |<------- "142.250.79.14" --------|                              |
   |                                                                |
   |------------------------ SYN ---------------------------------->|  TCP:
   |<--------------------- SYN-ACK ---------------------------------|  three-way
   |------------------------ ACK ---------------------------------->|  handshake
   |                                                                |
   |<------ TLS: certificado do servidor + combinação de chaves --->|  HTTPS
   |                                                                |
   |------------------- GET / (HTTP, criptografado) --------------->|
   |<------------------ 200 OK + HTML ------------------------------|
   |
   +-- lê o HTML, pede CSS, JS e imagens (de novo HTTP) e desenha a página
```

1. **DNS.** O navegador não sabe para onde mandar o pedido. Ele procura o IP no próprio cache, depois no do sistema operacional e, se não achar, pergunta a um servidor DNS (o do provedor, ou 8.8.8.8), que pode subir pelos servidores raiz, do `.com` e do `google.com` até achar a resposta.
2. **TCP.** Com o IP em mãos, o navegador abre uma conexão na porta 443 com o **three-way handshake**: o cliente manda **SYN** ("quero conectar"), o servidor responde **SYN-ACK** ("recebi, e também quero"), o cliente manda **ACK** ("recebi"). Agora a conexão garante entrega e ordem.
3. **TLS.** Os dados vão passar por roteadores de várias empresas. O navegador confere o **certificado digital** do servidor (assinado por uma autoridade em que ele confia, prova que é mesmo o google.com) e os dois combinam as **chaves** que vão criptografar a conversa.
4. **HTTP.** Pela conexão segura, o navegador manda `GET /` com cabeçalhos (`Host`, `User-Agent`, cookies). O servidor processa e devolve um **status code** (200 se deu certo, 301 se mudou de endereço, 404 se não existe, 500 se quebrou) e o HTML.
5. **Renderização.** O navegador lê o HTML, faz novos pedidos para CSS, JavaScript e imagens (aproveitando a mesma conexão) e desenha a página.

Se der tempo, cite os atalhos que os sistemas reais usam: cache de DNS, conexões reaproveitadas, CDN para entregar arquivos perto do usuário e load balancer na frente dos servidores.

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

Se a pergunta for "o que acontece quando digito uma URL", siga os cinco passos acima na ordem: **DNS → TCP → TLS → HTTP → renderização**, dizendo o problema que cada um resolve (achar o endereço, conectar de forma confiável, proteger a conversa, pedir a página, mostrar a página).

Num desenho de system design, você raramente vai desenhar o DNS, mas vale **uma frase** no começo do fluxo: "o cliente resolve o domínio pelo DNS e chega no load balancer". E, quando falar de usuários espalhados pelo mundo, lembre que **distância é latência**: isso justifica CDN e várias regiões.

## Pratique

Veja a conversa inteira acontecendo: no terminal, rode `curl -v https://google.com -o /dev/null`. As linhas com `*` mostram a conexão TCP e o TLS (o certificado, para quem foi emitido e por quem); as com `>` são o seu pedido HTTP; as com `<` são o status code e os cabeçalhos da resposta. Depois explique em voz alta, sem olhar, os cinco passos.

Também no terminal, rode `nslookup google.com` (ou `dig google.com`) e veja os IPs. Depois `ping google.com` e anote o tempo. Compare com `ping` para um site de outro país. A diferença é a distância.
