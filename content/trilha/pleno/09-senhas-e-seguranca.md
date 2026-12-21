---
title: Guardar senhas no banco
resumo: "Do texto puro ao Argon2id: por que hash simples não basta e o que são salt, bcrypt e pepper."
videos: senhas
quiz:
  - pergunta: "Por que MD5 ou SHA-256 não são boas escolhas para guardar senhas?"
    opcoes: ["Geram hashes grandes demais", "São rápidos demais: um atacante testa bilhões de palavras por segundo", "Não são determinísticos", "Só funcionam com números"]
    certa: 1
    porque: "Foram feitos para ser rápidos. Para senha você quer o contrário: um algoritmo lento de propósito, como bcrypt ou Argon2id."
  - pergunta: "O que o salt resolve?"
    opcoes: ["Torna o hash reversível", "Faz senhas iguais gerarem hashes diferentes e inutiliza tabelas pré-calculadas (rainbow tables)", "Substitui o bcrypt", "Esconde o hash do banco"]
    certa: 1
    porque: "O salt é um valor aleatório por usuário, guardado junto do hash (não é segredo). O atacante precisa refazer o trabalho linha por linha."
  - pergunta: "Qual a diferença entre salt e pepper?"
    opcoes: ["Nenhuma", "Salt é aleatório por usuário e fica no banco; pepper é um segredo fixo guardado fora do banco", "Pepper fica na URL", "Salt é secreto e pepper é público"]
    certa: 1
    porque: "Se o banco vazar, o atacante tem o hash e o salt, mas não tem o pepper, que mora na configuração da aplicação."
---

## Em uma frase

Nunca guarde a senha: guarde o **resultado de um cálculo lento e irreversível** feito com ela, e repita o cálculo no login para comparar.

## Por que isso existe

Bancos vazam. Quando o seu vaza, o que o atacante leva decide o tamanho do estrago: se as senhas estavam em texto puro, ele já tem a senha de todo mundo, e como as pessoas **reutilizam senhas**, também tem o e-mail e o banco delas em outros sites. Guardar bem a senha limita o dano mesmo depois do vazamento.

## Analogia

Uma fechadura que só **confere** a chave, sem guardar uma cópia dela. Você guarda a "impressão" da chave, e no login compara a impressão da chave que chegou. Se roubarem o cofre das impressões, ainda precisam fabricar a chave a partir delas, e isso é feito de propósito para ser lento e caro.

## Como funciona

A história mostra por que cada etapa existe:

1. **Texto puro.** Padrão da web nos anos 90 e ainda existe hoje. Um vazamento expõe tudo (foi o caso do site RockYou, em 2009).
2. **Hash simples (MD5, SHA).** Uma função de hash é determinística, unidirecional e tem efeito avalanche (mudar um caractere muda tudo). Parece perfeito, mas há dois problemas. Primeiro: **a mesma senha gera o mesmo hash**, então quem vê o banco descobre quem usa senhas repetidas. Segundo: elas são **rápidas demais**, geram bilhões de hashes por segundo, e existem **rainbow tables** (tabelas de hashes calculados antes, a partir de listas de senhas vazadas) para consultar qualquer vazamento.
3. **Salt.** Um valor **aleatório por usuário**, somado à senha antes do hash e guardado junto dele. Senhas iguais agora geram hashes diferentes, e as tabelas pré-calculadas deixam de servir. Mas o salt sozinho não basta: MD5 e SHA continuam rápidos para varrer um banco.
4. **Funções feitas para senha.**
   - **bcrypt**: lento de propósito, com um **fator de custo** (cada +1 dobra o tempo) e salt gerado sozinho. Com custo alto, uma CPU tenta poucas senhas por segundo. Mas GPUs ainda conseguem muito mais.
   - **Argon2id** (vencedor de uma competição de 2015): além de lento, exige **muita memória** por cálculo (*memory hard*), o que atrapalha o uso de GPUs. É a escolha moderna. Parâmetros típicos do exemplo estudado: 64 MB de memória, 3 iterações e 4 threads.
5. **Pepper.** Um segredo **fixo e global**, guardado **fora do banco** (variável de ambiente, cofre de segredos) e combinado com a senha antes do hash. Se só o banco vazar, o atacante não tem o pepper.

No cadastro: gera o salt, calcula o hash (com pepper) e grava `hash` (que já inclui salt e parâmetros). No login: repete o cálculo com a senha enviada e **compara** com o gravado, em tempo constante.

```sql
CREATE TABLE usuarios (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  senha_hash    TEXT NOT NULL      -- ex.: $argon2id$v=19$m=65536,t=3,p=4$<salt>$<hash>
);
```

## Trade-offs

- **Lento é uma qualidade, mas tem custo para você também.** Cada login gasta CPU (e memória, no Argon2id). Em horário de pico, um login lento demais vira gargalo e vira alvo de ataque de negação de serviço. Ajuste os parâmetros para algo como 100 a 500 ms por verificação no seu hardware.
- **Pepper** protege contra vazamento só do banco, mas trocá-lo exige um plano: usuários antigos continuam a ser validados com o pepper antigo até a próxima troca de senha.
- **Trocar de algoritmo** com o tempo: guarde nos metadados qual algoritmo e quais parâmetros foram usados, e **recalcule o hash no login** quando estiver desatualizado.
- **O hash protege o banco, não o login.** Falta ainda limitar tentativas (*rate limit*), bloquear contas depois de várias falhas e oferecer autenticação em dois fatores.
- **Nunca invente a sua criptografia.** Use a biblioteca do bcrypt ou do Argon2id da sua linguagem.

## Na entrevista

Se pedirem um sistema com login (quase todos), em dois minutos diga: "Guardo `senha_hash` com **Argon2id** (ou bcrypt), com salt automático e um pepper no cofre de segredos. Nunca em texto puro nem com SHA simples, porque é rápido demais. Limito as tentativas de login e uso HTTPS". Isso mostra que você conhece o assunto sem desviar o desenho.

## Pratique

1. Na sua linguagem, gere o hash da senha `abc123` duas vezes com bcrypt. Os hashes são iguais? Por quê? (Não: o salt muda a cada vez.)
2. Compare o tempo de um SHA-256 com o de um bcrypt de custo 12 em 1.000 senhas. Quantas vezes o segundo é mais lento?
3. Imagine que o banco de usuários vazou. Liste o que o atacante tem em cada cenário: texto puro, SHA-256 sem salt, bcrypt e Argon2id com pepper.
4. Escreva o fluxo de login em pseudocódigo, incluindo o limite de tentativas.
