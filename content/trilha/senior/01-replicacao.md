---
title: Replicação e atraso nas leituras
resumo: Por que um dado pode sumir logo depois de salvo e como fazer a pessoa enxergar a própria mudança.
videos: replicacao
quiz:
  - pergunta: "Você mudou o apelido e a tela seguinte mostrou o antigo. Uma réplica respondeu à consulta. O que pode ter ocorrido?"
    opcoes: ["O navegador apagou o banco", "A réplica ainda não aplicou a mudança", "O apelido era curto demais", "O primário virou um cache"]
    certa: 1
    porque: "A confirmação pode ter saído do primário antes de a cópia receber e aplicar a escrita."
  - pergunta: "O primário está no limite por causa das gravações. O que acontece ao adicionar uma réplica só para leitura?"
    opcoes: ["As gravações se dividem igualmente", "As gravações deixam de usar disco", "O primário continua recebendo todas as gravações", "Cada escrita vira uma leitura"]
    certa: 2
    porque: "Nesse desenho todas as alterações começam no primário. A réplica ajuda a dividir consultas."
  - pergunta: "Qual consulta mais precisa enxergar o que você acabou de salvar?"
    opcoes: ["A lista de assuntos populares", "As fotos públicas de ontem", "A lista de cidades disponíveis", "A tela que confirma sua mudança de endereço"]
    certa: 3
    porque: "A pessoa precisa conferir se a alteração que acabou de fazer deu certo."
---

## Em uma frase

**Replicar** é manter cópias dos mesmos dados em outros servidores para dividir leituras ou ter uma máquina pronta para assumir se outra cair.

## Por que isso existe

Você troca seu apelido de Bia para Beatriz. O app diz que salvou. Você abre o perfil e lá está Bia. Tenta editar de novo e, dessa vez, o formulário já mostra Beatriz. Afinal, qual nome ficou salvo?

Em um app com muita gente, o computador que recebeu a alteração pode ser diferente daquele que montou a tela do perfil. Por um instante, os dois têm respostas diferentes para a mesma pergunta. Entender esse intervalo ajuda a decidir quais consultas você pode distribuir.

## Analogia

Na secretaria de uma escola, a lista oficial de alunos fica com a secretária. Cada professor tem uma cópia. Quando um aluno muda de turma, a secretária atualiza a lista e manda um aviso aos professores.

Se a chamada começar antes de o aviso chegar, o aluno pode ouvir seu nome na sala antiga. Para conferir a transferência na hora, vale perguntar direto na secretaria.

## Como funciona

Em um modelo comum, todas as escritas vão para o banco **primário**. Ele mantém um registro das mudanças. Outros bancos, as **réplicas**, leem esse registro e aplicam as mudanças na mesma ordem.

```
                  +--> [Réplica A] <-- leituras
[Primário] -------+
   ^              +--> [Réplica B] <-- leituras
   |
 escritas
```

Na replicação **assíncrona**, o primário pode confirmar a escrita sem esperar a réplica. Veja uma sequência possível.

1. No instante zero, o primário salva Beatriz e confirma a edição. Essa mudança ocupa a posição 42 no registro.
2. Depois de 50 ms, a tela consulta a réplica A. Ela ainda está na posição 41 e responde Bia.
3. Depois de 300 ms, a réplica aplica a posição 42. Agora a consulta já encontra Beatriz.

O tempo que a cópia fica atrás do primário é o **atraso de replicação** (replication lag). Uma rede lenta ou uma importação grande pode fazer esse atraso crescer.

Como garantir que você veja o que acabou de escrever? Essa garantia se chama **read-your-writes**. Uma saída simples é consultar o primário ao abrir o próprio perfil depois de uma edição. As visitas de outras pessoas podem continuar nas réplicas.

Outra saída é guardar na sessão a posição confirmada. Se a réplica já aplicou pelo menos a posição 42, pode atender. Se estiver atrás, a API espera um pouco ou consulta o primário. Esperar sempre 300 ms seria uma aposta. Amanhã o atraso pode ser de dois segundos.

## Trade-offs: quando confirmar a escrita?

| Escolha | O que se ganha | O que pode acontecer |
|---|---|---|
| Confirmar só no primário | A resposta sai mais cedo | Se ele cair, uma escrita recente pode faltar na próxima máquina |
| Esperar outra cópia gravar em disco | Há mais uma cópia durável da mudança | A escrita demora mais e pode ficar bloqueada se a cópia sumir |

Na replicação **síncrona**, confira o que a outra máquina confirma. Gravar o registro em disco e aplicar a mudança para leitura são etapas diferentes.

Se o problema é uma consulta sem índice, investigue a consulta antes de pagar por mais cópias. E mantenha backups separados. Se alguém apagar a tabela sem querer, as réplicas podem copiar esse erro também.

## Na entrevista

O entrevistador quer saber o que acontece se o primário cair logo depois de confirmar a posição 42. Mostre como escolher uma réplica atualizada para assumir e como impedir o primário antigo de aceitar escritas quando voltar. Se nenhuma cópia recebeu a posição 42, explique qual alteração corre risco e se o produto aceita essa perda.

## Pratique

1. Desenhe três linhas do tempo no papel. Marque a escrita no primário em 0 ms, na réplica A em 100 ms e na B em 900 ms.
2. Aos 200 ms, circule os bancos que podem mostrar o apelido novo. Qual você escolheria para abrir o próprio perfil?
3. Desenhe uma queda do primário aos 300 ms. Qual réplica escolheria para assumir? Repita com a queda aos 50 ms.
