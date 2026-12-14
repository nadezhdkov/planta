---
title: Múltiplas regiões e recuperação de desastres
resumo: Como decidir onde manter cópias do sistema e medir quanto tempo e quantos dados você pode perder.
videos: multi-regiao
quiz:
  - pergunta: "Uma região inteira ficou inacessível. O que também pode estar fora do alcance?"
    opcoes: ["Só o computador de um cliente", "As cópias nas outras zonas da mesma região", "Todos os bancos do mundo", "Apenas as máquinas de teste"]
    certa: 1
    porque: "Zonas separadas ajudam em falhas locais. Uma interrupção regional pode atingir várias zonas de uma vez."
  - pergunta: "A falha ocorreu às 15h e a última cópia recuperável é das 14h52. Qual é a janela de possível perda de dados?"
    opcoes: ["Dois minutos", "Cinquenta e dois minutos", "Oito minutos", "Uma hora"]
    certa: 2
    porque: "As alterações feitas entre 14h52 e 15h podem estar ausentes da cópia."
  - pergunta: "A meta de RTO é de 30 minutos. Quando termina a contagem de uma recuperação bem-sucedida?"
    opcoes: ["Quando o alerta chega", "Quando a equipe entra na reunião", "Quando a cópia começa a ser restaurada", "Quando o serviço volta a atender no nível combinado"]
    certa: 3
    porque: "O prazo cobre o caminho inteiro desde a interrupção até a retomada do serviço combinado."
---

## Em uma frase

Usar **mais de uma região** permite preparar o sistema para continuar atendendo mesmo que toda a infraestrutura de uma área fique inacessível.

## Por que isso existe

Uma rede de cursos abre matrículas às oito da manhã. Às oito e dez, o site sai do ar. Há uma cópia dos dados em outra cidade, mas ninguém sabe quanto tempo leva para colocar o site de pé com essa cópia.

A equipe precisa responder a duas perguntas diferentes. Por quanto tempo os alunos podem ficar sem fazer matrícula? Quantas matrículas já confirmadas podem desaparecer na recuperação? Ter uma cópia dos dados resolve só uma parte do problema.

## Analogia

Uma escola guarda os documentos em dois prédios do mesmo bairro. Se faltar energia em um prédio, a secretaria pode trabalhar no outro. Se uma enchente bloquear o bairro inteiro, os dois ficam inacessíveis.

A escola também pode manter uma secretaria em outra cidade. Deixar a sala pronta, com funcionários e computadores ligados, custa mais do que guardar só uma cópia dos documentos lá. Em compensação, dá para começar a atender mais cedo.

## Como funciona

Na nuvem, uma **região** é uma área geográfica onde o provedor oferece recursos. Dentro dela há **zonas de disponibilidade** (AZs). Cada zona reúne um ou mais centros de dados com infraestrutura separada para reduzir a chance de falharem juntos.

Distribuir a aplicação e o banco entre zonas já protege contra muitas falhas locais. Se o risco inclui perder acesso à região inteira, desenhe uma segunda região e decida quem atende os usuários.

```
[Alunos] ---> [Região A, ativa]
                  |
             cópia dos dados
                  v
              [Região B, em espera]
```

No modelo **ativo-passivo**, a região A atende e a B fica de reserva. Na troca, chamada **failover**, a equipe precisa impedir novas escritas na antiga região, conferir até onde a cópia chegou e direcionar o tráfego para B.

No modelo **ativo-ativo**, as duas regiões recebem tráfego em condições normais. Isso pode aproximar o site dos alunos. Mas e se duas pessoas tentarem pegar a última vaga ao mesmo tempo em regiões diferentes? Uma saída é dar a uma região a responsabilidade pelas escritas de cada turma. O aluno distante pode esperar mais para confirmar a matrícula.

## Trade-offs: quanto custa voltar rápido?

A estratégia de **recuperação de desastres** (DR) depende de duas metas.

- **RPO** é a janela máxima de dados que se aceita perder, medida em tempo. Com RPO de cinco minutos e queda às 8h10, precisamos recuperar pelo menos as alterações até as 8h05.
- **RTO** é o prazo para voltar a oferecer o serviço combinado. Com RTO de meia hora, as matrículas precisam funcionar até as 8h40.

| Estratégia | O que já existe na outra região | O que falta na hora da queda |
|---|---|---|
| Restaurar backup | Cópias guardadas | Criar o ambiente e restaurar os dados |
| Ambiente reduzido em espera | Banco atualizado e poucas máquinas | Aumentar a capacidade e mudar o tráfego |
| Ativo-ativo | Duas regiões em uso | Desviar usuários e aguentar a carga extra |

Se a última cópia disponível for das 8h02 e o site voltar às 8h25, a equipe voltou em 15 minutos, dentro do RTO. Mas pode ter perdido oito minutos de dados, acima do RPO. Manter duas regiões ativas também não protege contra uma exclusão acidental copiada para ambas. Teste a restauração de backups.

## Na entrevista

Quem entrevista espera ouvir como você comprovaria essas metas. Simule a perda da região A, cronometre a troca e faça uma matrícula de teste na B. Confira se o login também funciona. Antes de voltar para A, copie as mudanças feitas na B e compare os registros. Se a empresa aceita horas de interrupção, avalie uma restauração testada antes de pagar por duas regiões completas.

## Pratique

1. Desenhe uma linha do tempo com falha às 9h, última cópia às 8h57 e volta às 9h35.
2. Use as metas de cinco minutos e meia hora. Qual delas foi atendida?
3. Suponha que criar os servidores levou 20 minutos. Refaça a conta com servidores prontos e as demais etapas iguais. O que mudou para as matrículas já salvas?
