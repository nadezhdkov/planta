---
title: Arquitetura Limpa e Hexagonal
resumo: "Como organizar o código de um serviço para que regras de negócio não dependam de banco, framework ou provedor."
videos: arquitetura-limpa
quiz:
  - pergunta: "Na Arquitetura Limpa, para onde apontam as dependências?"
    opcoes: ["Para fora, em direção aos frameworks", "Para dentro, em direção ao núcleo (entidades e casos de uso)", "Para o banco de dados", "Para a interface gráfica"]
    certa: 1
    porque: "O núcleo não conhece as camadas externas. Quem conhece o núcleo é o adaptador, que traduz o mundo externo."
  - pergunta: "Na Arquitetura Hexagonal, o que é uma 'porta' e o que é um 'adaptador'?"
    opcoes: ["Porta é um servidor; adaptador é um cabo", "Porta é a interface definida pelo núcleo; adaptador é a implementação concreta que fala com o mundo externo", "Porta é o banco; adaptador é o cache", "São sinônimos"]
    certa: 1
    porque: "O núcleo declara o que precisa (porta) e um adaptador a implementa com uma tecnologia específica. Trocar a tecnologia é trocar o adaptador."
  - pergunta: "Essas arquiteturas resolvem o quê?"
    opcoes: ["Escalar o sistema para milhões de usuários", "O acoplamento do código às tecnologias, facilitando manutenção e troca", "A latência da rede", "A escolha entre SQL e NoSQL"]
    certa: 1
    porque: "São arquiteturas de **código**, dentro de um serviço. Não tratam de infraestrutura, microsserviços nem mensageria."
---

## Em uma frase

**Arquitetura Limpa** e **Hexagonal** (portas e adaptadores) são duas formas de organizar o código de um serviço para que as **regras de negócio** não dependam de framework, banco de dados ou provedor externo.

## Por que isso existe

Quando as regras de negócio estão misturadas com o framework web e com o ORM, qualquer troca vira reforma: mudar de provedor de pagamento, trocar o banco ou atualizar o framework obriga a mexer no núcleo do sistema, e os testes só rodam com tudo ligado. Separar o que **é o negócio** do que **é tecnologia** diminui o acoplamento e facilita a manutenção a longo prazo.

## Analogia

Uma tomada com adaptadores de viagem. O aparelho (o negócio) tem um plugue padrão. Em cada país você usa o adaptador do formato local. Ninguém reforma o aparelho para viajar. Na arquitetura hexagonal é isso: o núcleo expõe uma "tomada" (a porta), e cada tecnologia entra por um adaptador.

## Como funciona

### Arquitetura Limpa: as camadas da cebola

Quatro anéis, do centro para fora:

1. **Entidades**: os conceitos do domínio e suas regras (matrícula, pagamento, desconto). Não sabem se os dados estão em SQL, em JSON ou em arquivo.
2. **Casos de uso**: o que o sistema faz, coordenando as entidades (criar aluno, confirmar pagamento, gerar matrícula).
3. **Adaptadores**: traduzem formatos e protocolos (HTTP para caso de uso, caso de uso para SQL).
4. **Frameworks e drivers**: o banco, o servidor web, o SDK do provedor.

**Regra de ouro:** as dependências apontam **para dentro**. Camada interna nunca conhece a externa.

### Arquitetura Hexagonal: portas e adaptadores

Mesmo objetivo, outra forma. O núcleo se comunica com o mundo por **portas** (interfaces que ele mesmo define):

- **Portas de entrada** (primárias): como o mundo pede algo ao núcleo (por exemplo, `ConfirmarPagamento`).
- **Portas de saída** (secundárias): o que o núcleo precisa de fora (por exemplo, `ProvedorDePagamento`, `RepositorioDeMatriculas`).

**Adaptadores** implementam as portas: o controlador HTTP é um adaptador de entrada; o cliente do provedor de pagamento e o repositório com JPA ou SQL são adaptadores de saída. Eles funcionam como tradutores.

### Um exemplo concreto

```
domain/        Matricula, StatusPagamento       (sem import de framework, banco ou HTTP)
application/   ConfirmarPagamento (caso de uso)
               ProvedorPagamento (porta de saída, uma interface)
               RepositorioMatriculas (porta de saída)
adapters/
  http/        Controlador (entrada)
  pagamento/   ProvedorXAdapter implements ProvedorPagamento
  persistencia/ JpaMatriculas implements RepositorioMatriculas
main           liga tudo (injeção de dependência)
```

Detalhe importante: a **entidade de domínio** é separada da **entidade de persistência** do ORM. Assim o domínio não fica acoplado ao JPA ou ao ORM da vez. Num teste, você troca o provedor de pagamento por um "falso" e testa o caso de uso em milissegundos, sem rede nem banco.

## Trade-offs

- **Mais arquivos e mais tradução.** Converter entre entidade de domínio e de persistência dá trabalho. Para um CRUD simples, é só burocracia.
- **A proteção depende de como as classes dependem umas das outras**, não de como as pastas se chamam. Pastas "bonitas" com imports cruzados não protegem nada.
- **Integrações mal desenhadas vazam.** Mesmo com bons adaptadores, o jeito como o provedor funciona (por exemplo, pagamento assíncrono com webhook) influencia o desenho do núcleo.
- **Não é microsserviço nem mensageria.** Essas arquiteturas organizam o **código dentro** de um serviço (ou de um módulo de um monolito modular). Combinam bem com DDD e com o monolito modular da lição de monólito.
- **Quando não usar:** protótipos, scripts e serviços com pouca regra de negócio.

## Na entrevista

Quando pedirem "como você organiza o código do serviço", responda em uma frase: "núcleo com entidades e casos de uso sem dependência de framework; **portas** para banco e provedores externos; **adaptadores** nas bordas, para eu poder trocar o provedor de pagamento ou testar sem rede". Mas só se perguntarem: no System Design de alto nível, o foco é infraestrutura e fluxo de dados, não pastas.

## Pratique

1. Pegue um projeto seu e liste os imports de uma classe de regra de negócio. Algum é de framework, ORM ou HTTP? Esse é o acoplamento a cortar.
2. Escreva a interface `ProvedorPagamento` (porta de saída) e duas implementações: uma real (simulada) e uma "falsa" para testes.
3. Escreva um teste do caso de uso `ConfirmarPagamento` que use só a implementação falsa e rode sem banco.
4. Desenhe, no **draw.io**, o hexágono: núcleo no meio, portas nas bordas e adaptadores do lado de fora.
