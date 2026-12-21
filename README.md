# planta

Plataforma de estudo de **System Design** para quem está começando, em português.

Cada assunto responde três perguntas — **o que é**, **por que existe** e **quando não usar** — e termina com um teste
rápido, vídeos em português e uma prática: mexer no simulador, desenhar no draw.io ou rodar um laboratório de nuvem.

## O que tem

| Página | O que faz |
|---|---|
| **Trilha** | 38 lições em quatro trilhas (Júnior, Pleno, Sênior e **SQL**), com teste rápido e progresso salvo no navegador |
| **Playground SQL** | SQLite rodando no navegador com a loja de exemplo e 22 exercícios com conferência automática |
| **Simulador** | Monte arquiteturas com peças (servidor, Lambda, fila, cache, CDN, S3, DynamoDB…), rode tráfego e veja gargalos, erros, latência e um custo mensal aproximado. Troca os nomes entre Genérico / AWS / Azure |
| **Nuvem** | Tradutor AWS ↔ Azure ↔ ideia genérica, com analogia e "quando não usar" |
| **Entrevistas** | 8 problemas guiados em 6 passos (encurtador de URL, xadrez online, chat, fotos, motoristas próximos, Google Drive, YouTube e bilheteria), com resposta de referência |
| **Desenhar** | draw.io embutido (com ícones AWS e Azure), salva no navegador, exporta `.drawio` e SVG |
| **Caderno** | Quadros do Excalidraw para rabiscar e explicar com suas palavras |
| **Laboratórios** | Comandos reais da AWS CLI e da Azure CLI contra imitações locais e gratuitas (moto, Azurite; LocalStack opcional) |

## Rodar

Precisa de Node 20+ e, para draw.io offline e laboratórios, Docker.

```bash
make install       # dependências
make nuvem         # liga draw.io (8081), moto (5000) e Azurite (10000-10002) no Docker
make dev           # abre em http://localhost:5173
```

`make` sozinho lista todos os atalhos (`check`, `build`, `nuvem-parar`, `localstack`…). Sem make, os mesmos comandos
existem como `npm run dev`, `npm run nuvem` e `npm run check`.

## Como o conteúdo é organizado

```
content/
  trilha/<nivel>/NN-slug.md      lições (frontmatter: title, resumo, videos, pratica, quiz)
  cenarios/<id>/                 cenários do simulador (scenario.yaml + texto.md)
  entrevistas/NN-slug.yaml       entrevistas guiadas em 6 passos
  laboratorios/NN-slug.md        laboratórios de nuvem
  videos.json                    vídeos por assunto (conferidos um a um)
labs/aws, labs/az                AWS CLI e Azure CLI em Docker apontando para as imitações locais
```

Os testes (`src/**/*.test.ts`) conferem o formato de cada lição, se os cenários e vídeos citados existem e se o
simulador se comporta como os textos dizem.

## Fontes e créditos

- Níveis e expectativas: vídeo *"Quanto de System Design você precisa saber"* (Augusto Galego).
- Lista de assuntos: roadmap de System Design do [roadmap.sh](https://roadmap.sh/system-design).
- Motor do simulador: vem do projeto codetrail (mesmo autor), ampliado com peças de nuvem.
- [draw.io](https://github.com/jgraph/drawio) (Apache-2.0), [Excalidraw](https://github.com/excalidraw/excalidraw) (MIT),
  [moto](https://github.com/getmoto/moto) (Apache-2.0), [Azurite](https://github.com/Azure/Azurite) (MIT).
- Vídeos: canais citados em cada lição; escolhidos com ajuda do Codex e conferidos.
- Resumos de 24 vídeos em português (Renato Augusto, Augusto Galego e Fernanda Kipper) alimentaram as seções "Aprofunde", as lições de senhas, outbox e arquitetura limpa e as entrevistas de Google Drive, YouTube e bilheteria.
- A trilha de SQL é original, com exemplos conferidos no SQLite.
- Rascunhos das lições Pleno/Sênior e de 3 entrevistas feitos com o Codex e revisados.
