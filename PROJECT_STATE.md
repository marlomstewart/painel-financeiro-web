# Estado atual — Web FinControle

**Atualizado em:** 01/01/2027

## Produção e foco atual

- **Publicação Web:** a branch `main` alimenta `fincontrole.online` e
  `www.fincontrole.online` pela Vercel. A revisão do aviso e de A Receber
  usa o mesmo contrato da API `ac9e48f`. A execução do checkout desta revisão
  fica em [CI Web na main](https://github.com/marlomstewart/painel-financeiro-web/actions/workflows/ci.yml?query=branch%3Amain).
- **Importar pendências:** A Receber mostra o saldo em aberto no mês de destino
  e mantém o vencimento original. O mesmo saldo entra uma vez nos totais e
  no WhatsApp. A parcela importada e a regular podem aparecer no mesmo mês.
  A baixa usa o mesmo participante, pede a data efetiva e mantém o pagamento
  do titular independente. O Dashboard recarrega a janela do caixa sem
  descartar os lotes offline.
- **Evidência da entrega original da importação:** a
  [CI 53172755491](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/53172755491/job/164658414598)
  fez checkout de `e55d1f2`, aprovou 124 testes e gerou a PWA com 39 entradas
  de precache. A Vercel registrou aquele SHA no deploy `dpl_2PwzhyMV5qJFD5A4GoLa41c8mzyc`.
  O log daquele build registra `index-BkaGOuRt.js`,
  `Cobrancas-Cph_RDBP.js` e `sw.js`. A leitura direta dos arquivos pelo domínio
  customizado ficou limitada pela inspeção TLS da rede.
- **Homologação da funcionalidade:** a composição de HML confirmou o PIX sintético
  de R$ 100,00 em janeiro, vencido em 30/12/2026, e a baixa em 01/01/2027
  com o pagamento do titular pendente. O par legado do relato já foi identificado
  em leitura e segue pendente de ajuste individual.
- **PWA e janela conjunta:** o build publicado é distinto da composição de
  reconciliação. A [CI Web 47951387982](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/47951387982/job/147090085418)
  aprovou `651c145` / base `ec83c03` / merge `b39512a` com 140 testes.
  A nova composição precisa preservar as entregas de produção e obter CI
  própria. Produto aprovou preservar a fila existente. A troca automática do
  service worker na transição conjunta final continua sem evidência.

### Revisão do aviso de pendências e de A Receber

O aviso identifica o saldo a receber de terceiros e informa quando a transação
já consta como paga no Extrato. O saldo exibido considera só os participantes
em aberto. O filtro e o lote de importação mantêm as mesmas regras.
A Receber abre com cabeçalho e cobranças da competência. Recebimentos de outros
meses ficam em uma seção recolhida, com contraste no tema escuro e ações preservadas.

A suíte local passou com 124 testes, lint com zero erros e 12 avisos conhecidos,
e build/PWA com 39 entradas de precache. O smoke em Chrome com dados sintéticos
cobriu desktop e celular emulado (390 px).

### Entregas anteriores

O ajuste do Raio-X das metas, publicado no merge `2aad923`, identifica reembolsos e estornos pelo tipo e mostra
o valor negativo e o status na lista. Os indicadores usam somente despesas pessoais
da competência. Os reembolsos continuam reduzindo o gasto líquido usado na reserva e
na previsão. Validação local com 115 testes, lint com 12 avisos e zero erros e build/PWA
com 39 entradas no precache. O [PR Web #2](https://github.com/marlomstewart/painel-financeiro-web/pull/2)
registra a CI e a liberação dessa entrega.

### Entrega anterior de metas mensais e garagem

A publicação de metas mensais e trocas de peças usou a Web `ec83c03c5560f0972939f685cd7e1f32b9ba4f43`,
confirmada no domínio público. O Dashboard edita a meta pelo Raio-X
apenas no mês atual de Fortaleza. A Garagem registra a troca e mostra o KM e a distância
da peça anterior no Histórico Clínico. A API `1439297` foi publicada e verificada antes da Web.
[Deploy da Vercel](https://vercel.com/marlom-stewart-s-projects/painel-financeiro-web/56kXyHuVMECX4LnJAoqLn6iAxM9F)

A CI executou o commit da Web com 113 testes aprovados e build/PWA com 39 entradas. O lint
local teve zero erros e 12 avisos. O domínio público respondeu HTTP 200 e serviu o bundle
`index-CSBfvhff.js`, o chunk da Garagem e o service worker atualizado. O bundle aponta para
`https://api.fincontrole.online/api`. Os fluxos autenticados foram exercitados com dados
fictícios na prévia local. O smoke autenticado em produção segue pendente.
[CI Web](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/47589197303/job/145891309424)

### Entrega anterior de faturas

Publicação Web em `f480b8d` da separação entre total lançado, contas fixas a lançar e total previsto no
modal de faturas. A data exibida é a da cobrança em Fortaleza, enquanto o fechamento define a
competência de destino. A conta gerada antecipadamente aparece uma vez na prévia e, a partir da
data programada, no total lançado. O Resultado previsto considera apenas a fração pessoal.
Esta entrega usa a base de produção da Web e preserva a API e as reconciliações em revisão.

Alerta de projeção do combustível publicado em 15/10 (`10f2b61`, Vercel READY, CI aprovada),
isolado sobre `bbefd4e`. O Raio-X agora alerta também quando o total previsto
pelo calendário excede o orçamento, antes de classificar o planejamento como em dia/concluído.
Mantém prioridade para o alerta de gasto já acima do limite; não altera somas, calendário,
prévia futura, dados reais nem API. Reconciliações AUD-007/BCB permanecem nas branches próprias.
O cenário sintético R$ 179,70 registrados + R$ 184,00 previstos = R$ 363,70 exibe excesso
de R$ 64,70 sobre R$ 299,00. Falta validar visualmente no produto; a composição
individual dos R$ 184,00 reais continua sem auditoria. D-007 preservada, sem nova decisão durável.
Validação local: 108/108 testes em 20 arquivos; lint zero erros/12 avisos preexistentes;
build/PWA aprovado (39 entradas), com o aviso conhecido do chunk principal acima de 500 kB.
Checkpoint final repetiu a suíte completa, lint e build/PWA com sucesso; diff revisado.
Bundle e cache PWA confirmados no domínio público; logs de runtime, drains e monitoramento
não auditados neste checkpoint. Nenhuma consulta ou escrita em dados financeiros reais.

Prévia futura do Dashboard publicada em 07/10 (`00a7969`, Vercel READY, CI aprovada): cada meta representa pelo menos o
orçamento da competência, reservando somente `max(0, orçamento - lançado pessoal no mês)`.
Não importa progresso de outro mês nem duplica gastos/faturas. No cenário sintético de novembro,
reserva R$ 976,50 e resultado R$ 61,38. Textos, detalhamento e D-012 revisados.
Suíte Web 105/105 em 20 arquivos; lint sem erros (12 avisos preexistentes); build/PWA aprovado
com 39 entradas de cache e o aviso conhecido de chunk principal acima de 500 kB. Diff revisado.
Checkpoint final repetiu testes completos, lint e build com sucesso antes do commit.
Bundle e cache da PWA confirmados no domínio público. Conferência autenticada em desktop/celular
ainda pendente; banco/API intactos. Logs de runtime, drains e monitoramento não auditados neste checkpoint.

Contorno dos emojis publicado em 07/10 (`932a9a0`, Vercel READY, CI aprovada): a cobrança abre
o WhatsApp Web diretamente no PC e mantém `wa.me` no celular, conforme D-015. A reprodução
sintética isolou a corrupção na página intermediária de `wa.me`, e o novo bundle/cache da PWA
foi confirmado no domínio público. Falta conferir os emojis no compositor autenticado;
o navegador de teste não iniciou. Valores e recebimentos intactos.

Opção de desfazer recebimento em A Receber publicada na Web (`1f0c651`, Vercel READY):
itens já recebidos da competência selecionada aparecem em seção própria, inclusive quando
não há pendências, com confirmação e retorno à lista pendente. Abrange terceiro único legado,
participantes normalizados e parcelas de dívida; usa as rotas atuais da API com `recebido: false`.
Testes Web 76/76, build/PWA e lint aprovados (12 avisos preexistentes, zero erros).
Smoke autenticado do desfazer pendente. O usuário confirmou que marcar como recebido
passou sem erro em 05/10.

O [resumo por vencimento](https://github.com/marlomstewart/painel-financeiro-web/commit/a7becd8)
agrupa a cobrança de WhatsApp por participante e data. O
[rateio no modal de faturas](https://github.com/marlomstewart/painel-financeiro-web/commit/67e1fae)
preserva a distinção entre valor da fatura e fração pessoal.

## Estado geral

- Checkpoint documental concluído em 12/09; README e catálogo funcional foram alinhados à
  navegação por caminhos, planejamento, abastecimentos técnicos e consumo de combustível.
- A antecipação de parcelas aceita a data em que ela ocorreu e calcula a fatura de destino a partir
  dela, em calendário de Fortaleza.
- Produção é Vercel; a API produtiva é Render/Supabase. A confirmação do deploy mais recente não
  pode ser deduzida somente do Git.
- Múltiplos participantes publicados em produção no commit `fabe894`; o bundle e a API foram
  validados tecnicamente, restando apenas o smoke test funcional autenticado no produto.
- Aplicação é React/Vite PWA sem Redux/Context global; hooks são instanciados no `App.jsx` e
  distribuídos por props.
- Navegação autenticada usa caminhos canônicos legíveis (`/dashboard`, `/novo-lancamento`,
  `/extrato` e demais módulos), sem expor `mes`/`ano` na URL. O fallback do Vercel permite
  abrir e recarregar qualquer rota diretamente.

## Entregas relevantes

- Mensagem de cobrança, aberta no WhatsApp ou copiada, resume os valores pendentes da pessoa
  por vencimento. Soma em centavos a fração de cada participante e agrupa também cartões
  diferentes com a mesma data; mantém a lista detalhada, o total mensal e a chave PIX.
  Publicada em `origin/main` (`a7becd8`) e confirmada tecnicamente no domínio público.
- A abertura da cobrança usa `utils/whatsappUtils.js`: desktop segue direto para o WhatsApp Web,
  sem a página intermediária; celular mantém o link `wa.me`. Texto é codificado uma única vez,
  preservando emojis, acentos, quebras de linha e formatação. O novo caminho do PC não aciona
  automaticamente o aplicativo nativo. Publicado em `origin/main` (`932a9a0`), com bundle/PWA
  conferidos. Não houve envio real de mensagens.
- Modal de faturas soma todos os participantes normalizados por parcela, com valores em centavos
  e abate de estornos; dados legados continuam compatíveis. Recebimento não muda a participação
  na fatura. A explicação distingue gastos neste cartão de pendências de A Receber, que também
  incluem empréstimos e PIX. Hotfix publicado em 06/10 (`67e1fae`, Vercel READY e CI aprovada),
  isolado sobre `91223fa` sem promover BCB/AUD-007. O print de 07/10 confirma a UI atualizada e
  João em R$ 124,22; não confirma todos os lançamentos individuais, inclusive os de Ninho.
- A fila IndexedDB nova grava o ID da conta em cada lote, lista/sincroniza apenas itens do usuário
  autenticado e valida a sessão novamente após operações assíncronas. IDs locais incluem a conta
  para evitar colisões. Entradas antigas sem proprietário permanecem no aparelho, bloqueadas para
  envio e indicadas de forma genérica no ícone da nuvem; clicar nele orienta procurar suporte.
  O logout limpa os lançamentos em memória e uma resposta antiga não deve preencher a nova sessão.
  A criação envia à API a identidade declarada junto ao JWT. O commit `a29e9b1` está em
  `origin/main`, e o bundle público contém o novo cabeçalho e o aviso de legado; o smoke
  autenticado A→B continua pendente.
- O Extrato pede a “Data em que você pagou” antes de marcar um item como pago; o pagamento em
  lote pede a mesma data e a repete na confirmação. O campo começa no dia atual de Fortaleza.
  Cancelar não altera o lançamento, e a seleção do lote só é limpa após sucesso. A data segue
  para a API sem alterar a competência ou o recebimento de terceiros. A publicação e o teste
  autenticado no produto devem ser confirmados separadamente.
- Novo Lançamento permite adicionar vários participantes a uma compra compartilhada, informando
  nome, telefone opcional e valor devido no total da compra. A tela mostra total atribuído e parte
  do titular; Extrato, detalhes e A Receber exibem os valores por parcela e o recebimento de cada
  pessoa. O cartão de participantes usa alto contraste e linguagem financeira simples, explicando
  que o FinControle faz o ajuste de centavos automaticamente. A fila offline preserva os totais
  canônicos enviados à API e monta somente uma prévia local do rateio enquanto aguarda sincronização.
- O Extrato exporta em CSV exatamente as linhas visíveis após competência, busca, status e filtros
  avançados. O arquivo é compatível com Excel brasileiro e informa data de compra, valor da parcela,
  cartão/forma de pagamento, competência, status, grupo e identificação de parcela.
- A PWA recupera falhas conhecidas de chunk sob demanda após deploy com uma única recarga
  controlada por rota/sessão; erros não relacionados continuam no ErrorBoundary.
- Ao consultar uma competência futura, o Dashboard apresenta uma prévia independente: rendas
  previstas menos gastos, faturas abertas e a reserva adicional para completar o orçamento das metas.
  Ela não incorpora Saldo Líquido, saldo inicial, saldo acumulado ou pagamentos já realizados.
  Faturas mostram o total por cartão e os valores de terceiros, enquanto o resultado usa somente a
  parte pessoal do titular. Cada meta mostra orçamento, lançado pessoal da competência, total
  previsto (`max(orçamento, lançado)`) e reserva adicional (`max(0, orçamento - lançado)`).
  Sem lançamento, reserva o orçamento inteiro; acima do limite, não reserva nada extra.
  Pagamentos já realizados reduzem a reserva, mas não entram no resultado pendente. Não importa
  progresso do mês atual. Combustível usa o orçamento canônico do mês, inclusive zero; o cálculo
  por abastecimentos ainda não atendidos permanece intacto no mês atual (D-007).
- O detalhamento do Extrato permite antecipar parcelas futuras pendentes de uma compra parcelada no
  crédito. Antes da prévia, o usuário informa a data da antecipação; a confirmação mostra essa data,
  quantidade, total e fatura canônica de destino. Antecipar não quita nem modifica os dados
  financeiros da compra. Parcelamentos novos recebem `grupo_id` no cadastro; séries antigas completas
  no formato `(1/total)` também exibem a ação e são vinculadas pela API somente ao confirmar.
- Metas & Categorias, A Receber e Planejamento de combustível receberam ajustes responsivos:
  nomes de categorias de Garagem ocupam até duas linhas, a cobrança mostra somente pessoas com
  pendência na competência visível, descrições e valores longos se adaptam ao celular, e o mês de
  combustível usa seletor próprio com navegação e escolha de mês/ano sem tocar no Extrato.
- O calendário fixo da gasolina foi substituído por planejamento configurável na Garagem: categoria,
  veículo opcional, dias habituais e valor padrão. Cada abastecimento pode ser antecipado no mês,
  ajustado ou cancelado; o Dashboard reserva somente previsões ainda não atendidas por lançamentos.
- O detalhe de veículo próprio permite registrar abastecimento técnico com quilometragem, litros,
  preço, total calculado, tanque cheio e observação. Ao vincular uma despesa existente, informar
  litros ou preço por litro calcula o outro campo a partir do valor do Extrato; o histórico mostra
  a ficha técnica sem criar nova previsão.
- O Raio-X de cada meta estratégica agora abre também sem progresso (0%), preserva total,
  média e previsão com valores seguros, e apresenta estado vazio para maior/menor gasto. Quando
  houver movimento, o modal lista os lançamentos pessoais da categoria na competência visível,
  do mais recente ao mais antigo, em área rolável.
- Raio-X de combustível distingue gasto já acima do orçamento de estouro apenas projetado pelo
  calendário. Projeção acima da meta não recebe a mensagem positiva de planejamento em dia;
  valor exatamente no limite não gera alerta de excesso. Publicado em `origin/main` (`10f2b61`).
- Dashboard preserva compras divididas no saldo histórico.
- Dívidas e financiamentos para terceiros agora são excluídos também do Fluxo de Caixa Projetado;
  recebimentos registrados no Extrato reduzem o total geral de A Receber sem alterar o status da
  conta/fatura.
- Configurações permite saldo conciliado; depois do marco, o Saldo Líquido usa datas efetivas de
  pagamento para representar caixa real entre meses.
- A busca de transações agora preserva também movimentos pagos após o marco de caixa, mesmo se a
  data de compra estiver fora da janela padrão de 24 meses. O pagamento/reversão de fatura usa
  uma operação atômica da API, em vez de uma requisição por parcela.
- O Dashboard consulta o saldo conciliado canônico da API para o mês visível; Configurações mostra
  uma prévia confirmável antes de substituir o marco.
- Extrato evidencia quando uma parcela de terceiro foi recebida sem confundir esse fato com o
  pagamento da conta; Dívidas calcula parcelas geradas como `despesa` e usa
  `terceiro_recebido` somente para dívidas para terceiros.
- CI em GitHub Actions executa testes Vitest e build a cada push/pull request.
- Aberturas diretas em módulos protegidos guardam a URL solicitada em `/login?retorno=...` e a
  restauram após autenticação. JWTs localmente expirados são descartados antes do carregamento;
  tokens inválidos são tratados quando a API recusa a primeira sincronização.
- URLs internas migraram de parâmetros de consulta para caminhos semânticos; links antigos com
  `?tela=` ainda abrem e são normalizados no próximo estado da aplicação.

## Acompanhamentos das entregas anteriores

Os smokes e conferências abaixo registram pontos de verificação das entregas
anteriores. A composição publicada e a janela conjunta estão no início do documento.

- Alerta de estouro projetado do combustível publicado: conferir o modal autenticado em
  desktop/celular. Validar separadamente os abastecimentos que formam a previsão do calendário;
  os testes deste ajuste usam somente resumo sintético, não auditam lançamentos reais.
- Contorno dos emojis publicado: atualizar a PWA e conferir autenticado a cobrança no WhatsApp
  Web do PC, preservando também o celular e a cópia. Subtotais foram confirmados pelo usuário;
  a exibição de emojis no compositor após o contorno continua sem confirmação.
- Rateio do modal publicado e visível no print do usuário. Conferir a composição individual de
  Ninho com as compras atribuídas a ele, incluindo as já recebidas; o print isolado não basta.
- Confirmar o SHA ativo no Render após a publicação da API `7349f07` e validar criação online
  pela Web. Uma PWA antiga sem o cabeçalho receberá 403 e precisará atualizar.
- Após o deploy conjunto, fazer teste manual A→B no mesmo navegador, inclusive com uma fila
  legada sem dono; não inserir dados reais para esse teste.
- Definir procedimento assistido para recuperar filas antigas sem identificação após confirmar a
  conta proprietária, sem atribuição automática nem exclusão silenciosa.
- Confirmar após o deploy conjunto, em um lançamento de teste, a data escolhida no pagamento
  individual e em lote, a saída do Radar e a permanência do recebimento do terceiro.
- Múltiplos participantes publicados e validados tecnicamente em produção; aguardam somente smoke
  test funcional autenticado.
- Exclusão independente de abastecimento e lançamento vinculados concluída; aguarda deploy conjunto
  e smoke test em produção.
- Painel de consumo de combustível por veículo próprio concluído localmente; aguarda deploy conjunto
  e validação visual em produção.
- Competência da primeira parcela de Dívidas passou a usar seletores explícitos de mês e ano,
  preservando os campos numéricos do contrato da API; aguarda deploy e validação visual em produção.
- Correção de peças vencidas e padronização dos painéis internos da Garagem concluída localmente;
  aguarda deploy e validação visual responsiva.
- Custos Associados da Garagem agora filtram despesas por competência e têm navegação mensal local;
  aguardam deploy e validação visual.
- Antecipação de parcelas com data informada concluída localmente; aguarda deploy conjunto e
  validação autenticada.
- Nova regra de orçamento da prévia futura do Dashboard publicada (`00a7969`); falta validação autenticada
  com contas e compras de cartão em competências distintas, compras compartilhadas e metas que
  estejam sem lançamento, abaixo, no limite ou acima dele na competência futura.
- Fluxo de Caixa Projetado usa cartões acessíveis, compactos e com moeda; o detalhamento agora
  inclui faturas de cartão já lançadas por competência, o total da fatura, somente a fração
  pessoal e os gastos que a compõem. Valores de terceiros continuam visíveis, mas não afetam o
  saldo; aguarda deploy e smoke test autenticado em desktop e celular.

## Pendências e riscos

- Confirmar no produto o retorno de uma compra legada, uma
  normalizada e uma parcela de dívida às pendências, sem alterar `status` do lançamento.
- Confirmar no produto se o saldo conciliado de R$ 43,90 em 31/08/2026 foi salvo pelo usuário;
  essa informação não é confirmável pelo repositório.
- `npm run lint` não possui erros. Restam 12 avisos de hooks sobre carregamentos iniciados em efeitos
  e dependências que exigem refatoração gradual com cancelamento/testes de ciclo de vida.
- Há arquivos de alta complexidade registrados no backlog da API: `Investimentos.jsx`, `Modal.jsx`,
  `Lancamentos.jsx` e `useDashboard.jsx`.

## Arquivos importantes

- `src/App.jsx`, `src/hooks/useAuth.jsx`, `src/utils/urlEstado.js`, `vercel.json`,
  `src/hooks/useDashboard.jsx`
- `src/hooks/useTransacoes.jsx`, `src/hooks/useOfflineSync.jsx`
- `src/utils/offlineQueue.js`, `src/utils/cartaoUtils.js`, `src/utils/pwaUpdate.js`,
  `src/utils/exportarExtratoCsv.js`
- `src/components/Dashboard.jsx`, `src/components/Configuracoes.jsx`, `src/components/Lancamentos.jsx`
- `src/hooks/*.test.jsx`, `.github/workflows/ci.yml`, `docs/FUNCIONALIDADES.md`

## Validações recentes

- Publicação do alerta em 15/10: `10f2b61` em `origin/main`, CI aprovada e Vercel READY
  em production (deploy `dpl_8qJkrfb3nYipFQU8RmxRaXn4tQ7U`, build 7,932 s).
  `fincontrole.online` e `/dashboard` responderam HTTP 200; `/assets/index-BoCmGEIh.js`
  contém o novo alerta, o excesso sobre a meta e os valores registrados/ainda previstos.
  Service worker inclui esse bundle e `/assets/Dashboard-DVDfS3Ch.js`. Publicação técnica
  confirmada; smoke autenticado e auditoria da composição real do calendário permanecem pendentes.
- Alerta de combustível em 15/10: regressão reproduziu a mensagem positiva indevida antes da
  correção e passou depois. Dashboard e planejamento: 37/37 testes em quatro arquivos, cobrindo
  o exemplo de R$ 363,70/R$ 64,70, projeção no limite e um centavo acima; o resumo canônico não
  é modificado. Preservados os testes de gasto já excedido, planejamento concluído/em dia,
  orçamento futuro e reserva por abastecimentos. Suíte completa: 108/108 em 20 arquivos;
  lint zero erros/12 avisos conhecidos e build/PWA aprovado. Diff revisado e sem erro de whitespace.
  Verificado o caminho resumo canônico → mensagem renderizada com dados sintéticos; sem smoke
  autenticado, consulta de dados reais ou alteração no contrato da API. Publicação confirmada acima.
- Publicação da regra de orçamento em 07/10: `00a7969` em `origin/main`, CI aprovada e Vercel
  READY em production (deploy `dpl_9gqj4tdwfEZe28S7csAyV3mskxw8`, build 12,505 s).
  `fincontrole.online` e `/dashboard` responderam HTTP 200; `/assets/index-BEv3O8qn.js`
  e `/assets/Dashboard-pb_0XvLd.js` contêm a regra e os textos novos, sem a referência antiga
  ao progresso de outro mês. Service worker inclui ambos. 105 testes/20 arquivos, lint sem erros
  (12 avisos conhecidos) e build/PWA aprovados no checkpoint; validação autenticada permanece pendente.
- Publicação dos emojis em 07/10: `932a9a0` em `origin/main`, CI aprovada e Vercel READY em
  production (deploy `dpl_2ehLDGBNspZCL3oVLnwoX4fapkES`). `fincontrole.online` respondeu HTTP 200,
  servindo `/assets/index-DA_OtGFr.js` e `/assets/Cobrancas-CCa9zlen.js`. O chunk contém o destino
  direto do PC, `wa.me` do celular e emojis válidos, sem caractere de substituição. Service worker
  inclui ambos os arquivos novos. Publicação técnica confirmada; smoke autenticado segue pendente.
- Emojis em 07/10: reprodução HTTP sintética isolou a corrupção na página intermediária de
  `wa.me`; fonte e bundle produtivo não continham caracteres de substituição. Nove testes do
  utilitário cobrem Windows/macOS/Linux, Android/iPhone/iPad, client hints e agente desconhecido;
  componente cobre PC/celular/cópia com emojis e subtotais. 23 testes focados e suíte 93/93 em
  20 arquivos aprovados; lint zero erros/12 avisos preexistentes e build/PWA aprovado, com o aviso
  conhecido do chunk >500 kB. D-015 registra o roteamento por plataforma. A requisição HTTP ao
  Web direto retornou página de erro e o navegador de teste falhou ao iniciar; não houve smoke
  autenticado, envio real de mensagem ou alteração financeira. Checkpoint final repetiu a suíte
  93/93, lint e build com sucesso e revisou o diff. Publicação técnica confirmada acima.
- Publicação da mensagem em 07/10: `a7becd8` em `origin/main`, CI aprovada e Vercel READY em
  production (deploy `dpl_3AEyeHSqVHpCxfXjYRNfVTkRUsqy`). `fincontrole.online` respondeu HTTP 200
  com `/assets/index-BpAnfL02.js`; `/assets/Cobrancas-VUhjf-bg.js` contém "Total vence" e o
  service worker inclui o novo bundle. A mensagem retornada pelo usuário confirma os subtotais,
  e revelou a falha de emojis do caminho desktop que motivou o contorno D-015 já publicado.
- Mensagem de cobrança em 07/10: dois testes de componente cobrem WhatsApp/cópia, ordem das datas,
  agrupamento de cartões com o mesmo vencimento, participante normalizado, dívida PIX e exclusão
  de recebidos/outros meses. Cenário de João: R$ 124,22 em 10/10 + R$ 1.041,50 em 16/10 =
  R$ 1.165,72 no mês. Suíte completa 83/83 em 19 arquivos; lint zero erros/12 avisos preexistentes,
  diff revisado e build/PWA aprovado com o aviso conhecido do chunk >500 kB. Nenhum envio real
  de mensagem ou alteração nos dados financeiros. Checkpoint repetiu testes, lint e build com
  sucesso. Nenhuma nova decisão técnica durável; `DECISIONS.md` permanece inalterado.
- Publicação do rateio em 06/10: `67e1fae` está em `origin/main`; Vercel confirmou READY no
  ambiente production (deploy `dpl_DQkigzLRNvBWPfQ5QoSBBDuqJLfP`) e GitHub Actions concluiu
  testes/build com sucesso. `fincontrole.online` respondeu HTTP 200 e serviu
  `/assets/index-C00g5l6_.js`, com participantes e a explicação de escopo. O print de 07/10 confirma
  que a UI chegou ao aparelho; a auditoria individual das compras de Ninho permanece pendente.
- Modal de faturas em 06/10: quatro regressões originais e uma comparação entre fatura e A Receber
  com dados sintéticos dos prints. Cenário confirma João R$ 124,22 no cartão / R$ 1.165,72 com
  empréstimo PIX e Ninho R$ 94,45 no cartão / R$ 655,30 com empréstimos. Não houve consultas
  autenticadas nem alterações nos registros financeiros reais. D-010 já cobre o rateio canônico;
  nenhuma nova decisão técnica. Suíte completa 81/81 em 19 arquivos; lint zero erros/12 avisos
  preexistentes e build/PWA aprovado, com aviso conhecido do chunk >500 kB.
- AUD-001 em 29/09: `npm test` aprovou 67 testes em 18 arquivos, incluindo A→B, troca de sessão
  durante resposta pendente, quarentena de fila legada e isolamento de operações IndexedDB.
  `npm run build` passou; `npm run lint` concluiu com zero erros e 12 avisos conhecidos. O chunk
  principal ainda excede 500 kB.
- Em 25/09, `npm test` aprovou 62 testes, incluindo escolha e cancelamento da data no
  pagamento individual e envio da data no lote. `npm run build` passou; `npm run lint` teve
  zero erros e 12 avisos preexistentes em arquivos fora desta mudança.
- Fluxo de Caixa Projetado em 23/09: faturas de cartão já lançadas passaram a reduzir o saldo na
  competência correspondente apenas pela fração pessoal. O detalhamento apresenta total da fatura,
  valor pessoal considerado, terceiros excluídos e gastos pessoais. A cobertura unitária e do hook
  inclui compra dividida, lançamento pago, conta fixa já materializada e dívida de terceiro no
  cartão; `npm test` aprovou 59 testes, lint terminou sem erros (12 avisos preexistentes) e o build
  concluiu com o aviso conhecido do chunk principal acima de 500 kB.
- Fluxo de Caixa Projetado em 23/09: cards responsivos agora exibem moeda, saldo previsto ao fim
  de cada mês, explicação do cálculo e memória detalhada ao toque. O cálculo continua excluindo
  dívidas de terceiros do saldo e agora expõe o valor excluído como informação. Testes do Dashboard,
  hook e utilitário passaram; `npm test` aprovou 55 testes, lint ficou sem erros e o build concluiu.
- Competência de Dívidas em 23/09: substituído o controle nativo de mês por seletores acessíveis
  de mês/ano, com empilhamento no celular. O teste de componente confirma o payload
  `mes_primeira_parcela`/`ano_primeira_parcela`; `npm test` aprovou 55 testes, `npm run lint`
  terminou sem erros e `npm run build` concluiu com o aviso conhecido do chunk principal acima de 500 kB.
- Múltiplos participantes em 22/09: `npm test` aprovou 46 testes, incluindo 8 cenários direcionados
  de `useTransacoes` e `Cobrancas`; `npm run lint` terminou sem erros (mantendo os 12 avisos
  conhecidos) e `npm run build` concluiu com o aviso já conhecido do chunk principal acima de 500 kB.
  Na API, `npm test` aprovou 55 testes contra o Supabase de homologação restaurado, incluindo o
  contrato integrado de distribuição, recebimento, caixa, antecipação, legado e isolamento.
- Publicação em 22/09: `origin/main` aponta para `fabe894`, a CI concluiu com sucesso e o bundle
  servido por `fincontrole.online` contém os controles de múltiplos participantes. A API publicada
  está pronta e conectada ao Supabase.
- Manutenção de lint em 13/09: imports e variáveis legadas foram removidos, testes Vitest receberam
  globals explícitos, Fast Refresh foi limitado a componentes e o progresso de dívidas foi extraído
  para utilitário. Dependências supérfluas de fatura e de data dinâmica do Dashboard também foram
  removidas. `npm run lint` concluiu sem erros (12 avisos conhecidos), `npm test` aprovou 44
  testes e `npm run build` concluiu; permanece apenas o aviso de chunk principal acima de 500 kB.
- Exportação CSV do Extrato validada em 22/09: 50 testes cobrem formatação para Excel, competência
  de fatura distinta da data de compra e o botão que usa apenas a tabela visível; lint concluiu sem
  erros (12 avisos conhecidos) e build de produção concluiu com o aviso de chunk principal acima de
  500 kB.
- Prévia de competência futura validada em 22/09: testes do Dashboard e do hook cobrem rendas
  fixas e lançadas, contas e dívidas recorrentes, compras de cartão separadas das faturas, reserva
  residual de metas e a ausência de Saldo Líquido/fluxo acumulado. `npm test` aprovou 53 testes,
  `npm run lint` terminou sem erros (12 avisos conhecidos) e `npm run build` concluiu com o aviso
  conhecido de chunk principal acima de 500 kB.
- Ajuste de faturas da prévia em 22/09: o total por cartão e a parcela atribuída a cada terceiro
  permanecem visíveis no detalhamento, mas o card e o Resultado previsto consideram apenas a parte
  pessoal. O teste do hook cobre uma compra compartilhada com dois participantes e conta fixa no
  mesmo cartão.
- Regra de metas da prévia revisada em 07/10 (D-012): substitui a antiga referência ao progresso
  de outro mês pelo orçamento mensal e sua reserva residual. Cenário sintético de novembro confirma
  gasolina R$ 253,00 (R$ 26,50 lançados + R$ 226,50 reservados), manutenção R$ 354,12 sem reserva
  extra e investimento Sonho R$ 600,00. Reserva total R$ 976,50 e resultado R$ 61,38, sem alterar
  rendas R$ 2.518,74, gastos R$ 680,69 ou faturas pessoais R$ 800,17. Não é validação dos dados
  autenticados em produção.
- Recuperação de PWA validada em 12/09: 43 testes cobrem também reconhecimento de erro de chunk,
  recarga única e o evento `vite:preloadError`; build de produção concluído com o aviso conhecido
  de chunk principal acima de 500 kB.
- Antecipação com data informada validada em 13/09: teste do hook confirma o calendário, a prévia e
  a confirmação com a mesma data; `npm test -- --run src/hooks/useTransacoes.test.jsx` aprovou 3
  testes e `npm run build` concluiu. A API validou os limites antes/no/depois do melhor dia e a
  fatura quitada. Permanece o aviso conhecido de chunk principal acima de 500 kB.
- Compatibilidade de parcelamentos antigos validada em 13/09: o Extrato identifica séries completas
  sem grupo pelo padrão `(n/total)`, e a API aprovou em homologação a antecipação de uma compra
  legada com três parcelas, preservando status e caixa.
- Responsividade validada por testes de componente: categorias com tag Garagem preservam nome e
  ações; cobranças filtram a competência e o detalhamento usa grades empilháveis; o planejamento
  troca competência por navegação e seletores próprios. `npm test` aprovou 32 testes e `npm run
  build` foi concluído em 07/09, com apenas o aviso conhecido de chunk principal acima de 500 kB.
- Checkpoint do fluxo de terceiros em 04/09: uma compra parcial de R$ 33,88, com R$ 21,30 atribuídos ao terceiro, preserva o lançamento integral no Extrato; `terceiro_recebido` apenas identifica o reembolso e permanece independente do pagamento da fatura. Ao pagar o cartão, o caixa considera R$ 12,58 se o terceiro já devolveu sua parte e R$ 33,88 caso contrário, sem criar renda artificial.
- Progresso de dívidas validado para parcela `despesa`: dívida de terceiro avança apenas com
  `terceiro_recebido`; dívida própria continua avançando apenas com `status = pago`.
- Regressão do saldo conciliado validada: uma resposta canônica de agosto não substitui o cálculo
  de setembro; R$ 43,90 menos despesa paga de R$ 21,63 resulta em R$ 22,27.
- Smoke test em produção confirmou o Dashboard e a abertura do detalhamento de Outubro/2026 no
  Fluxo de Caixa Projetado.
- Previsão de setembro confirmada em produção: R$ 22,27 + R$ 2.463,35 − R$ 1.521,12 −
  R$ 938,39 = R$ 26,11; despesas já lançadas não são duplicadas na reserva de metas.
- Raio-X de metas validado em 04/09: abre sem lançamentos e lista os lançamentos filtrados por
  categoria/competência quando existirem; `npm test` aprovou 16 testes e `npm run build` foi
  concluído com apenas o aviso conhecido de chunk principal acima de 500 kB.
- Regressões de terceiros e planejamento em 07/09: `A Receber` reduz uma parcela de dívida já
  recebida no Extrato; dívida de terceiro não reduz o Fluxo de Caixa Projetado; os três estados da
  mensagem de combustível (em dia, acima do planejado e concluído) foram validados em teste.
- Revisão documental em 07/09: `git diff --check` aprovou as alterações; `npm test` aprovou 32
  testes e `npm run build` concluiu com apenas o aviso conhecido de chunk acima de 500 kB. Não houve
  mudança de código, configuração, infraestrutura ou decisão técnica.
- Roteamento por caminhos validado em 11/09: testes da URL cobrem Dashboard, Novo Lançamento,
  links legados, competência fora da URL e retorno pós-login; `npm test` aprovou 35 testes e
  `npm run build` concluiu com o aviso conhecido de chunk principal acima de 500 kB.
- Smoke test de abastecimentos em produção em 11/09: uma categoria de teste, um abastecimento e
  uma despesa PIX de R$ 25,00 foram criados uma única vez e vinculados; o odômetro avançou de
  10.000 para 10.010 km e o Extrato confirmou o lançamento. A categoria aparece no formulário
  após recarregar a Garagem.
- Correção de categorias em 11/09: a meta inicial agora é `0,00`, coerente com o campo opcional,
  e não bloqueia o envio nativo do formulário. O teste de componente cobre o cadastro simples;
  testes focados e build concluíram com sucesso. A API não precisou mudar e sua regressão completa
  em homologação aprovou 39 testes.
- Ajuste de cálculo do vínculo em 11/09: `npm test` aprovou 36 testes Vitest e `npm run build`
  concluiu com o aviso conhecido de chunk principal acima de 500 kB. A API aprovou 40 testes de
  integração em homologação, incluindo a rejeição de valor técnico divergente do Extrato.
- Exclusão independente preparada em 11/09: a Garagem mostra confirmação ao apagar a ficha
  técnica vinculada e o Extrato avisa ao apagar a despesa vinculada. Nenhuma confirmação oferece
  exclusão em cascata; a API validou os dois sentidos em homologação com 42 testes aprovados.
- Painel de consumo concluído em 11/09: a Garagem consome o resumo técnico canônico da API para
  exibir último abastecimento, médias de km/L, custo/km e preço/litro, distância desde o último
  tanque cheio e comparação com a média anterior. Veículos convidados não recebem o card; parciais
  não entram nas médias. `npm test` aprovou 36 testes e `npm run build` concluiu com o aviso
  conhecido de chunk acima de 500 kB.
- Garagem revisada em 11/09: peças vencidas mantêm barra em 100%, exibem quilômetros acima da
  troca prevista e usam o mesmo cálculo dos alertas. Rastreador, Histórico Clínico e Custos
  Associados agora preservam cabeçalho fora da área rolável e altura alinhada no desktop, sem
  comprimir a leitura no mobile. `npm test` aprovou 39 testes e `npm run build` concluiu com o
  aviso conhecido de chunk acima de 500 kB.
- Custos Associados ajustados em 11/09: o painel exibe somente despesas do veículo na competência
  selecionada, com navegação entre meses sem alterar o Dashboard. A descrição agora usa o termo
  familiar “Extrato”, em vez de “Livro-Razão”. `npm test` aprovou 39 testes e `npm run build`
  concluiu com o aviso conhecido de chunk acima de 500 kB.
- Formulário e consumo da Garagem ajustados em 11/09: o vínculo de despesa usa seletor visual com
  descrição, data e valor; preço por litro aceita máscara monetária. O card exibe também custo
  médio por dia útil retornado pela API. `npm test` aprovou 40 testes e o build concluiu com o aviso
  conhecido de chunk principal acima de 500 kB.
- Quilometragem do abastecimento ajustada em 11/09: o campo aceita a escrita brasileira, com ponto
  para milhar e vírgula para decimal, e normaliza o valor antes de enviar à API. O teste focado da
  Garagem aprovou `84.437` e `84.660,5`; build concluído com o aviso conhecido de chunk principal
  acima de 500 kB.
- Histórico e consumo de abastecimentos ajustados em 11/09: a Garagem filtra visualmente os últimos
  30 dias, 3 meses ou todo o histórico, sem alterar registros. O indicador passou a identificar o
  custo por dia útil e os dias úteis observados em Aracaju/SE. Teste focado e build concluíram com
  sucesso, preservando o aviso conhecido de chunk principal acima de 500 kB.
## Próximos passos

Conferir a atualização da PWA instalada quando houver reteste da composição publicada.
Na janela conjunta, reconciliar as novas bases e verificar o preview protegido e a
troca automática do service worker com a API correspondente, preservando a fila.

### Acompanhamentos anteriores

- Atualizar a PWA publicada e conferir o alerta do Raio-X de gasolina no PC e
  celular. Conferir no planejamento a composição dos R$ 184,00 antes de concluir sobre os dados reais.
- Atualizar a PWA e conferir autenticado os emojis pelo link direto do PC;
  no celular, confirmar que o fluxo permanece igual. Conferir emojis também na cópia da mensagem.
- Conferir a composição de Ninho no cartão sem comparar diretamente com A Receber: este inclui
  empréstimos/PIX e somente valores ainda não recebidos.
- Validar no produto o desfazer nos três tipos de recebimento.
1. Após o deploy web, validar abertura direta sem sessão em `/extrato`, o retorno à rota após
   login e uma recarga autenticada em `/dashboard`, `/novo-lancamento` e `/extrato`.
2. Após o deploy conjunto, validar autenticado a antecipação de uma compra parcelada em crédito:
   data antes/no/depois do melhor dia, fatura quitada pulada e quitação posterior normal.
3. Após o deploy conjunto, validar visualmente o vínculo existente preenchendo somente litros e,
   em nova tentativa, somente preço por litro; ambos devem calcular o outro campo sem criar uma
   nova despesa.
4. Após o deploy conjunto, validar os avisos de exclusão e confirmar que cada módulo preserva o
   registro do outro.
5. Após o deploy conjunto, validar o card de consumo com dois tanques cheios e um parcial,
   confirmando médias, distância e estado de dados insuficientes.
6. Após o deploy web, validar peças vencidas em % e km, além da rolagem dos três painéis em
   desktop e mobile.
7. Após o deploy web, validar a navegação mensal de Custos Associados e a ausência de despesas
   fora da competência selecionada.
8. Após o deploy conjunto, validar o seletor de vínculo com descrição, data e valor, a máscara do
   preço por litro e o custo médio diário para dois tanques cheios em dias diferentes.
9. Após o deploy web, validar no formulário de abastecimento a quilometragem com ponto de milhar e
   vírgula decimal, confirmando o valor no histórico e no Extrato vinculado.
10. Após o deploy conjunto, validar os filtros de histórico e o custo por dia útil, incluindo um
    intervalo que atravesse fim de semana ou feriado de Aracaju/SE.
11. Após o deploy web, conferir a exportação de uma fatura cuja compra tenha data em mês anterior,
    garantindo que a competência e os filtros ativos do Extrato coincidam com o CSV.
12. Atualizar a PWA publicada e abrir uma competência futura no Dashboard; conferir rendas, contas, dívida,
    compra de cartão antes/depois do melhor dia e reserva de metas, confirmando que a prévia não
    mostra saldo inicial nem duplica valores na fatura. Conferir metas zeradas, parciais e acima do
    limite, inclusive investimento e orçamento canônico de combustível, e os detalhes em desktop/celular.
13. Retomar backlog técnico apenas com objetivo confirmado e escopo isolado.
