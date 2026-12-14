---
title: Auto-scaling
summary: O tráfego cresce além do que um servidor aguenta. Adicione cópias à mão, ou deixe o sistema adicionar, e veja quanto tempo leva.
---

Os usuários mandam rajadas: 4× por 2 segundos a cada 10 segundos. Uma cópia da API atende 300 requisições por segundo.

### Experimente

1. Aperte **▶ Play**. Cada rajada traz erros, porque a API é pequena para o pico.
2. Clique em **API** e aumente a **Capacidade**. Os erros param, mas você paga por essa capacidade o tempo todo.
3. Volte a capacidade para 300 e ligue o **Auto-scaling**. Ele confere a cada **15 segundos**, mira cerca de 60% de uso e adiciona cópias de uma vez. Observe a linha de **cópias** no nó.
4. Repare no que sobra: nos primeiros segundos de uma rajada as cópias novas ainda não existem. O auto-scaling segue o tráfego, não o prevê.
5. Diminua as **Requisições por segundo** dos usuários e espere. As cópias só são removidas depois de um minuto calmo, de propósito: tirar rápido causaria uma nova sobrecarga na próxima rajada.
6. Coloque **Auto-scaling: máximo de cópias** em 2 e veja o limite: o escalonamento para onde você mandou parar.

### Na vida real

- Escale por um sinal que acompanha a carga (CPU, requisições por instância, tamanho de fila).
- Mantenha um **mínimo** que aguente o pico repentino e um **máximo** que proteja o orçamento e os serviços a jusante (o banco não escala só porque a API escalou).
- Instâncias novas demoram para subir. Comece antes do que você acha necessário.
