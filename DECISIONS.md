# Decisões duráveis — Web FinControle

## D-001 — SPA com hooks por domínio e navegação nativa

- **Data:** não confirmada
- **Status:** aceita
- **Contexto:** o projeto é uma SPA React sem roteador externo ou store global.
- **Decisão:** `App.jsx` instancia hooks de domínio e controla tela/URL pela History API. As
  telas autenticadas usam caminhos canônicos legíveis (por exemplo, `/dashboard` e `/extrato`);
  competência mensal fica no estado do histórico, não em parâmetros de consulta.
- **Motivo:** arquitetura existente simples e funcional para o tamanho atual do produto.
- **Consequência:** não introduzir Redux/Context/Zustand em feature pequena; reavaliar apenas em
  refatoração dedicada ao prop-drilling/re-renderização.

## D-002 — Offline opera por lote no IndexedDB

- **Data:** 03/09/2026
- **Status:** aceita
- **Contexto:** parcelas não podem sincronizar parcialmente após perda de rede.
- **Decisão:** tratar a criação offline como lote transacional e parar retries automáticos para
  falhas 4xx permanentes.
- **Motivo:** evita duplicidade, órfãos e tentativas infinitas.
- **Consequência:** a fila depende da aba aberta; não assumir background sync de Service Worker.

## D-003 — Frontend só acessa dados pela API

- **Data:** 02/09/2026
- **Status:** aceita
- **Contexto:** Supabase é banco primário, mas Data API/RLS automáticos não são o modelo adotado.
- **Decisão:** frontend usa `fetch` contra a API autenticada; não adicionar cliente Supabase.
- **Motivo:** regras financeiras, autorização e auditoria permanecem centralizadas no backend.
- **Consequência:** qualquer nova operação financeira exige rota segura na API e testes adequados.

## D-004 — Caixa conciliado não é competência orçamentária

- **Data:** 03/09/2026
- **Status:** aceita
- **Contexto:** o histórico mensal não prova o saldo real disponível no banco.
- **Decisão:** saldo confirmado pelo usuário vira marco de caixa; após ele, lançamentos pagos
  entram pela `data_pagamento`. `mesReferencia` continua para orçamento/fatura.
- **Motivo:** permitir carregar dinheiro real entre meses sem criar lançamento artificial de renda.
- **Consequência:** não alterar esse cálculo para usar competência sem reavaliar a decisão no API.

## D-005 — A API é a autoridade do saldo conciliado

- **Data:** 03/09/2026
- **Status:** aceita
- **Contexto:** a Web precisava filtrar e somar dados históricos para apresentar caixa real.
- **Decisão:** o Dashboard consulta o saldo calculado pela API para o fim do mês visível, com ou
  sem marco, conforme D-016. Cálculo local auxilia detalhes; indisponibilidade ou saldo não
  reconciliado não podem apresentar um valor parcial como confirmado.
- **Motivo:** concentrar a regra financeira que depende do banco e reduzir divergência entre
  dispositivos.
- **Consequência:** alterações no cálculo de caixa devem evoluir primeiro na API e manter a Web
  compatível com a resposta canônica.

## D-006 — A Web coleta e exibe a âncora da parcela de dívida

- **Data:** 04/09/2026
- **Status:** aceita
- **Contexto:** a numeração de dívidas não pode depender de quantos lançamentos pendentes a API
  já criou.
- **Decisão:** o cadastro informa a competência em que a parcela 1 aparece no Extrato, e a
  projeção usa essa competência diretamente; dívidas antigas sem esse dado são sinalizadas para
  correção explícita.
- **Motivo:** evitar inferências que alterariam retrospectivamente valores, status ou rótulos
  financeiros.
- **Consequência:** o usuário deve ancorar cada dívida legada antes de retomar sua geração mensal.

## D-007 — Combustível é planejado por abastecimento e conciliado com o Extrato

- **Data:** 05/09/2026
- **Status:** aceita
- **Contexto:** dias de abastecimento não representam literalmente dias trabalhados, e uma folga
  pode apenas antecipar ou reduzir o próximo abastecimento.
- **Decisão:** a Garagem configura a rotina e os ajustes mensais; o Dashboard usa a resposta
  canônica da API para substituir previsões atendidas pelo valor já lançado.
- **Motivo:** representar valores parciais e mudanças de data sem criar nem alterar transações.
- **Consequência:** a Web nunca infere consumo ou quilometragem; ambiguidades entre lançamentos na
  mesma data exigem vínculo explícito do usuário.

## D-008 — Antecipação de parcela altera a fatura, não a liquidação

- **Data:** 13/09/2026
- **Status:** aceita
- **Contexto:** antecipar uma compra parcelada no crédito precisa trazê-la para uma fatura anterior,
  sem reescrever o histórico da compra nem afirmar que a conta foi paga.
- **Decisão:** a Web solicita antes a data da antecipação em calendário de Fortaleza, envia-a à
  prévia canônica e confirma data, quantidade, total e destino. A operação altera somente
  `mesReferencia`/`anoReferencia` das parcelas futuras pendentes elegíveis.
- **Motivo:** manter a competência da fatura separada do caixa e impedir que antecipação gere renda,
  pagamento ou alteração de valor.
- **Consequência:** status e `data_pagamento` continuam exclusivos do fluxo de quitar fatura; a data
  informada não altera a compra e serve exclusivamente para escolher a competência da fatura.

## D-009 — Falha de chunk da PWA tenta uma única recarga controlada

- **Data:** 12/09/2026
- **Status:** aceita
- **Contexto:** após um deploy, uma aba/PWA com HTML antigo pode tentar carregar um chunk com hash
  que já foi removido e acabar no ErrorBoundary.
- **Decisão:** reconhecer somente assinaturas conhecidas de falha de importação dinâmica, recarregar
  uma vez por rota/sessão e interceptar também o evento `vite:preloadError`.
- **Motivo:** recuperar a versão atual automaticamente sem criar loop de recargas ou ocultar erros
  de renderização não relacionados a deploy.
- **Consequência:** após uma segunda falha de chunk na mesma sessão, o ErrorBoundary continua
  disponível ao usuário; demais erros não acionam recarga automática.

## D-010 — Valores de participantes são totais da compra e a API faz o rateio

- **Data:** 22/09/2026
- **Status:** aceita
- **Contexto:** ratear várias pessoas em cada tela ou em cada dispositivo poderia gerar centavos
  diferentes e misturar recebimento de terceiro com pagamento da fatura.
- **Decisão:** a Web coleta um valor total por participante e envia a mesma lista com o lote inteiro.
  A resposta da API traz os participantes já normalizados por parcela; a Web apenas exibe e altera o
  recebimento individual. Enquanto offline, uma prévia local é mostrada, mas o lote pendente mantém
  os totais para validação e distribuição canônicas na sincronização.
- **Motivo:** manter o servidor como autoridade financeira sem degradar o uso offline.
- **Consequência:** receber uma pessoa nunca altera `status`/`data_pagamento` ou outra pessoa; a
  edição comum preserva o rateio normalizado. Compras antigas continuam usando o terceiro único
  legado até serem substituídas por dados explicitamente normalizados.

## D-011 — CSV do Extrato reproduz a tabela filtrada pela competência

- **Data:** 22/09/2026
- **Status:** aceita
- **Contexto:** a comparação de uma fatura precisa incluir parcelas pela competência, inclusive
  compras realizadas em meses anteriores, e não pode divergir dos filtros exibidos no Extrato.
- **Decisão:** exportar somente `dadosTabela`, já filtrada por competência, busca, status e filtros
  avançados; `dataCompra` é uma coluna informativa, enquanto `mesReferencia`/`anoReferencia`
  definem a competência da fatura.
- **Motivo:** manter a conciliação reproduzível e impedir que uma exportação da coleção global
  omita ou inclua parcelas indevidas.
- **Consequência:** filtros de data ativos continuam se aplicando à data de compra por escolha
  explícita do usuário, sem redefinir a competência da fatura.

## D-012 — Prévia futura do Dashboard é orçamentária e independente do caixa

- **Data:** 22/09/2026; revisada em 07/10/2026
- **Status:** aceita
- **Contexto:** uma competência futura precisa responder se as rendas conhecidas cobrem os
  compromissos dela, sem transformar o Dashboard em uma projeção de saldo bancário.
- **Decisão:** para mês posterior ao atual, calcular somente rendas previstas menos gastos
  previstos, faturas abertas e reserva ainda necessária das metas. Rendas e despesas já lançadas
  entram pela competência; recorrências não geradas entram como previsão. Compras no crédito são
  incluídas exclusivamente em faturas, usando a mesma resolução de competência, melhor dia e
  fechamento já adotada para cartões. O detalhamento mantém o total da fatura e as partes de
  terceiros por cartão, mas o resultado usa somente a fração pessoal do titular. Saldo Líquido,
  saldo anterior, saldo acumulado e pagamentos já realizados não compõem o resultado. Cada meta
  prevê pelo menos seu orçamento mensal: total previsto da categoria = `max(orçamento, lançado)`;
  reserva adicional = `max(0, orçamento - lançado)`, em centavos. O lançado é o valor líquido pessoal
  da própria competência (despesas e investimentos menos reembolsos), sem parcelas de terceiros.
  Gastos/Faturas já incluem os compromissos pendentes; somente o restante é deduzido como reserva
  adicional. Pagamentos realizados reduzem o restante da meta, mas continuam fora do resultado
  pendente. Sem lançamentos, reserva-se o orçamento inteiro; acima dele, não há reserva extra.
  O orçamento de combustível usa o planejado canônico do mês quando disponível, inclusive zero;
  o mês atual mantém sua reserva por abastecimentos ainda não atendidos (D-007). A revisão elimina
  a referência ao progresso do mês atual: não se importam valores de outra competência nem se
  criam lançamentos.
- **Detalhamento de faturas:** o modal separa lançamentos da fatura e contas fixas a lançar.
  A data programada usa o mês nominal da cobrança e o calendário de Fortaleza. O fechamento
  escolhe a fatura de destino, que pode ser do mês seguinte. Uma conta gerada cujo dia ainda
  não chegou aparece na prévia com o valor do lançamento. Quando o dia chega, ela entra no
  total da fatura se existir. Sem lançamento, permanece na prévia. O ID determinístico criado
  pelo gerador impede que a mesma conta entre novamente como compromisso estimado. No Resultado
  previsto, considera-se apenas a fração pessoal. Parcelas de dívida ainda não geradas continuam
  no resultado e são identificadas à parte no modal.
- **Motivo:** separar a decisão orçamentária futura do caixa conciliado e impedir duplicidade entre
  compra no cartão e fatura.
- **Consequência:** a prévia não é um fluxo de caixa nem altera lançamentos; seus detalhes devem
  identificar rendas, contas, parcelas, lançamentos, faturas e, por meta, orçamento, já lançado,
  total previsto e reserva adicional. Ao virar mês atual, mantém o acompanhamento real da competência.

## D-013 — Fluxo de Caixa Projetado inclui faturas conhecidas pela competência

- **Data:** 23/09/2026
- **Status:** aceita
- **Contexto:** a projeção acumulada de saldo precisa refletir a fatura do cartão já conhecida em
  cada mês, sem tratar como disponível uma despesa pessoal que ainda será cobrada nem incorporar
  valores de terceiros.
- **Decisão:** lançamentos pendentes de despesa e reembolso pagos no crédito entram no Fluxo de
  Caixa pela sua `mesReferencia`/`anoReferencia`; o saldo deduz exclusivamente a fração pessoal.
  O detalhamento exibe o total da fatura, a parte pessoal, os gastos pessoais que a formam e os
  valores de terceiros excluídos. Lançamentos de conta fixa e dívida já materializados no cartão
  substituem a recorrência prevista, de modo que cada compromisso apareça uma única vez.
- **Motivo:** alinhar o saldo previsto ao vencimento da fatura e preservar a separação entre o
  dinheiro pessoal e a parcela de terceiros.
- **Consequência:** compras não lançadas continuam fora da projeção; investimentos seguem fora da
  fatura projetada; alterações em competência ou participantes atualizam o mês e a fração usados
  no próximo cálculo.

## D-014 — Fila offline pertence a uma conta; legado sem dono fica em quarentena

- **Data:** 29/09/2026
- **Status:** aceita
- **Contexto:** o IndexedDB é compartilhado pelo perfil do navegador, e a fila anterior não
  registrava quem criou cada lançamento; ao trocar A por B, o JWT de B podia enviar dados de A.
- **Decisão:** toda entrada nova leva o ID estável da conta autenticada e só pode ser lida,
  alterada ou enviada por ela. O ID local também inclui a conta. A sincronização captura o token
  do início e interrompe atualizações quando a sessão muda. Entradas anteriores sem proprietário
  não são atribuídas por inferência, apagadas ou reenviadas: ficam preservadas em quarentena, com
  aviso genérico e recuperação somente após verificação manual da conta de origem.
- **Motivo:** impedir mistura de dados financeiros entre contas sem perder dados locais antigos.
- **Consequência:** um lançamento antigo pendente pode exigir suporte antes de aparecer na conta;
  a API exige identidade declarada no envio, então PWAs antigas precisam atualizar.

## D-015 — Cobrança abre diretamente no WhatsApp Web no desktop

- **Data:** 07/10/2026
- **Status:** aceita
- **Contexto:** emojis corretos na fonte e no bundle chegavam como `�` ao WhatsApp no PC,
  enquanto o celular funcionava. Requisição sintética reproduziu a troca por `%EF%BF%BD` no
  link gerado pela página intermediária de `wa.me` para o WhatsApp Web.
- **Decisão:** centralizar a construção do link em `utils/whatsappUtils.js`; desktop abre
  diretamente `web.whatsapp.com/send/`, e dispositivos móveis mantêm `wa.me`. A mensagem é
  codificada uma única vez com `encodeURIComponent`. Client hints e user agent são usados
  somente para escolher o destino de interface; agente desconhecido usa o Web.
- **Motivo:** evitar o intermediário defeituoso sem remover emojis nem mudar o texto financeiro.
- **Consequência:** no PC o botão abre o WhatsApp Web, não o aplicativo nativo automaticamente;
  é necessária uma sessão no Web. Copiar a mensagem permanece independente do link.

## D-016 — Caixa histórico usa recebimentos datados e sinaliza o legado incerto

- **Data:** 02/10/2026
- **Status:** aceita
- **Decisão:** Cobranças pede a data real ao confirmar recebimento e mantém a fatura independente.
  Recebidos antigos sem data ficam visíveis e podem receber data conhecida sem desmarcação.
  Cancelar é corrigir declaração incorreta, não registrar devolução. Cálculo local/detalhes usam
  movimentos próprios, com data e valor devolvidos pela API; orçamento continua por competência.
- **Autoridade:** consultar caixa canônico mesmo sem marco. NULL/não reconciliado ou API indisponível
  não vira zero nem saldo parcial como confirmado. Suspender projeção dependente desse saldo;
  manter prévia orçamentária futura independente. Novo marco cobre legado somente dali em diante.
- **Consequência:** implantação coordenada com D-025 do PR API #1 e atualização da PWA. Sem marco,
  resultado histórico parte de zero e não comprova saldo inicial bancário. Não estimar datas antigas.

## D-017 — A meta do Dashboard pode variar por competência

- **Data:** 04/12/2026
- **Status:** publicada em `ec83c03`
- **Decisão:** o Raio-X oferece edição ou restauração no mês atual de Fortaleza. A meta mensurável
  naquela competência usa a exceção salva na API. Nas demais, usa a meta padrão ou a exceção
  daquela competência, quando houver. Uma exceção de R$ 0,00 mantém o cartão acessível.
- **Consequência:** a exceção alimenta a previsão orçamentária e fica disponível no histórico
  após a virada. A meta de combustível vinculada ao calendário continua vindo da Garagem.

## D-018 — O rastreador registra o encerramento do ciclo da peça

- **Data:** 04/12/2026
- **Status:** publicada em `ec83c03`
- **Decisão:** abrir a troca pela peça, sugerir a leitura atual do veículo e exibir a distância
  calculada antes de confirmar. O Histórico Clínico exibe o KM registrado e a distância do
  ciclo anterior devolvida pela API. O indicador usa o KM da troca como início do ciclo novo.
- **Consequência:** uma troca no KM atual inicia em zero. Uma troca registrada depois do ocorrido
  conserva no novo ciclo a distância que o veículo já percorreu desde o KM informado.
