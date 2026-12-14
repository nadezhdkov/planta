---
title: Circuit breaker
summary: Um provedor cai. Sem proteção toda chamada espera e falha; com um breaker você falha rápido e se recupera sozinho.
---

Os usuários chamam sua API, que chama um **provedor de pagamento externo** por um **circuit breaker**. Hoje o provedor está bem.

### Experimente

1. Aperte **▶ Play**. Tudo verde; o breaker está **fechado**.
2. Clique em **Payments** e ligue **Fora do ar (caiu)**. Olhe o breaker: depois de um instante ele fica **aberto**. Os erros são respondidos na hora, e o Payments recebe quase nada, só uma sonda de vez em quando.
3. Desligue **Fora do ar**. Depois da pausa o breaker vai para **testando**, algumas requisições passam, dão certo e ele **fecha** de novo. Ninguém precisou reiniciar nada.
4. Clique no **breaker** e ligue **Fallback**. Derrube o Payments de novo: agora os usuários recebem uma resposta padrão ("pagamento pendente") em vez de erro.
5. Aumente **Parte das chamadas que falha** do Payments para 60% em vez de derrubá-lo. Quando o breaker abre? Mude o limite dele e veja a diferença.

### Na vida real

- Coloque sempre um **timeout** na chamada e um breaker em volta, senão chamadas lentas se acumulam antes de o breaker ver uma falha.
- Escolha o fallback com o negócio: um preço em cache serve, um "pagamento ok" falso não.
- Alerte quando um breaker abrir: é sintoma de que algo atrás dele está doente.
