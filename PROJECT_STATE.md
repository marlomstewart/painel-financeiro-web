# Estado atual — Web FinControle

**Atualizado em:** 07/12/2026

## Objetivo atual

O PR Web #1 reconcilia AUD-007/BCB e o aviso de caixa não reconciliado com a `main`
`ec83c03c5560f0972939f685cd7e1f32b9ba4f43`, confirmada no domínio público. A base
inclui a edição da meta do mês no Raio-X e o registro de troca de peças na Garagem.
[Deploy ativo em 07/12](https://vercel.com/marlom-stewart-s-projects/painel-financeiro-web/56kXyHuVMECX4LnJAoqLn6iAxM9F)

A composição mantém a separação da fatura e das contas fixas a lançar. A data programada
segue Fortaleza, o fechamento define a competência e a fração pessoal entra uma vez no
Resultado previsto. Inclui também o alerta de combustível e a fila offline por conta.
Os IDs de decisão da meta e da Garagem passam a D-017 e D-018 nesta branch para manter
D-016 do caixa histórico.

A revisão de 07/12 mantém terser corrigido e corrige avisos novos em cross-spawn e nas cópias
de minimatch usadas pelo ESLint. Restam quatro registros moderados da cadeia dev do Workbox.
Todas as correções, os avisos residuais e a recomendação por aviso constam no relatório.
[Auditoria e critérios de liberação](docs/SEGURANCA_BUILD_PR1.md)

O candidato passou 140 testes, lint com zero erros e 11 avisos, e build/PWA com 39 entradas.
Em HML, a atualização a partir de `ec83c03` e de `21ad731` preservou a sessão, a fila e a
quarentena em desktop e móvel emulado. A limpeza das quatro contas sintéticas verificou 24
tabelas por execução, com zero resíduos. O smoke cobre o shell offline. A evidência do
aparelho físico de 18/11 continua vinculada aos builds testados naquela sessão.

O checkout da CI do head de código `c8d00b2` confirmou o merge
`7203b06ec4b2ce78e9e79d1376f352acc852bd14` sobre `ec83c03`. Passaram os 140 testes
e o build/PWA. [CI do código reconciliado](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/47951078801/job/147089025494)

A revisão independente e o aceite de risco continuam pendentes. Para a futura liberação
conjunta, o head atual do PR API #1, `bd67f60`, ainda precisa incorporar as rotas produtivas
de metas e Garagem de `1439297`. Nenhum deploy de produção foi acionado nesta revisão.

A CI de 04/12 passou 138 testes no merge `ca9188df1b28908d1ba1f00c3a42675d4c0e8456`,
head `21ad731` e base `f480b8d`. O smoke HML daquele build preservou sessão e fila
no desktop e no móvel emulado. O relatório de segurança registra a evidência por candidato.
[CI da composição de 04/12](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/47384598722/job/145221474016)

### Evidências anteriores

Validação em 30/11: 135/135 testes, lint sem erros com 11 avisos existentes e build com
39 entradas de precache. Os 37 arquivos gerados, incluindo o SW, conferem com o baseline
de 18/11. A publicação desta revisão abrange a documentação e o snapshot da auditoria.

Validação em 18/11: npm ci, 135/135 testes em 26 arquivos, lint zero erros/11 avisos e build/PWA
com 39 entradas. SW idêntico ao do head anterior. Repetido smoke real c812a3b → build atual,
desktop 1366 px/móvel emulado 390 px: fila integral, isolamento A/B, parcelas, tentativas,
legado em quarentena e recarga offline preservados. Registros sintéticos removidos, perfis/processos
temporários e servidor encerrados; API externa bloqueada. Não é prova em dispositivo físico/hospedado.
Correção publicada sem force-push no head `f18649c0bc0da5c14770b4dbb82c0eb8453f66b9`.
CI 44301401844 aprovada em 18/11: checkout efetivamente testado
`322aacb944f6f0157235363609418f832fa8a8ed`, merge sintético desse head com a base
`d6bccdbd7ba4998f2e0739ef12d25b8e560ca0b8`; 135/135 e build/PWA com 39 entradas.
CI anterior 42044602309 também reconferida (head `4fc7a54`, merge `2ad48ca`). Certificados e
links em `docs/SEGURANCA_BUILD_PR1.md`. Checkpoint posterior só registra documentação;
conferir também a CI do último head documental no PR, sem confundi-lo com o merge testado.
Sem diff em src/configuração PWA, mudança financeira, API, schema, merge em main ou deploy.

PR Web #1: `App` repassa `caixaNaoReconciliado` ao Dashboard. O aviso geral aparece quando
a API retorna caixa desconhecido; cartão e detalhe preservam o estado sem convertê-lo em zero.
Regressões de integração cobrem aviso presente/ausente usando App e Dashboard reais e API simulada.
Suíte Web: 135/135 em 26 arquivos; lint sem erros (11 avisos preexistentes); build/PWA com
39 entradas, com o aviso conhecido de chunk >500 kB. A correção do aviso não mudou o contrato;
as atualizações de ferramentas estão documentadas separadamente acima.

Smoke HML do código `8b6d16ff5d015bc0c5c5ef8372e60c5d8d8bf202` com API
`c77287f0d454cd5d2156b26233c51473949b4893`: HTTP 200 para caixa, desktop 1366 px e
móvel emulado 390 px. Com `valor: null, reconciliado: false`, aviso geral, marcador
“Não reconciliado” e detalhe sem data confirmados. Com `valor: -125.50, reconciliado: true`,
saldo exibido e aviso ausente nos dois tamanhos. Duas contas sintéticas removidas, zero resíduos
nas 24 tabelas conferidas; quatro perfis e processos temporários encerrados. Sem deploy em produção.

Reconciliação da branch `codex/reconciliacao-bcb` com `origin/main` (`d6bccdb`), na ordem AUD-007 → BCB.
A mescla incorpora o hotfix de combustível `10f2b61`: o Raio-X alerta para estouro projetado,
preserva a prioridade do gasto já acima da meta e não altera o calendário nem os valores.
A Web desta etapa é compatível com a API final AUD-008/009. Hotfix legado, desfazer, rateio,
resumos de cobrança, emojis e orçamento de metas publicados foram preservados por ancestralidade.
Recebidos datados e históricos desconhecidos permanecem explícitos; cancelamento tem confirmação
única e o item do mês não se repete na seção histórica. D-015 continua WhatsApp; caixa datado é D-016.

Validação histórica da mescla: 133/133 testes em 25 arquivos. O lockfile que era igual a main
foi atualizado de forma dirigida em 05/11, conforme o inventário de segurança acima.
Permanece o aviso conhecido de chunk >500 kB. A contagem antiga de quatro vulnerabilidades
altas não representa a auditoria atual; consultar o relatório datado antes/depois.

Checkpoints `codex/reconciliacao-aud007` e `codex/reconciliacao-bcb`; `main` e branches originais
preservadas. O PR Web #1 continua draft, com CI do aviso e da cadeia de ferramentas confirmada
nos certificados acima. A CI histórica 41640781572 (head `00085cf`, merge `fe2874d`) cobria
133 testes antes do aviso e não é o certificado atual.
A CI API 37936395498 passou 209/209 no merge de PR
`f032f108` do head `c77287f`, sem comprovar execução isolada do head. Promoção/deploy não
executados. O smoke específico do aviso está concluído; os demais gates de smoke e de rollout
conjunto API/Web permanecem aplicáveis. Procedimento canônico:
`../painel-financeiro-api/docs/RECONCILIACAO_MAIN_HML.md`. Não abrir preview contra API produtiva
para testar o contrato datado; confirmar `VITE_API_URL` de HML antes do smoke.

## Estado geral

- AUD-007 validada em checkpoint: Cobranças pede data efetiva, mostra recebidos quitados sem data histórica e
  permite informar data conhecida/cancelar declaração incorreta. Dashboard usa API para cortes,
  não converte NULL em zero e suspende projeção dependente de caixa não reconciliado. Nenhuma
  data antiga foi presumida; prévia orçamentária permanece independente. API D-025 é canônica.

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

- BCB: Investimentos e Calculadora mostram origem/referência/consulta e avisam taxa antiga;
  erro não fica carregando indefinidamente nem preserva números antigos como atuais. Carteira
  CDB vazia/prefixada permanece acessível; CDI null pausa simuladores, não vira zero. Hook de
  leitura compartilhado aborta requisições substituídas/desmontadas e recusa refresh de contexto
  antigo. Resposta 503 genérica de proxy não é atribuída automaticamente ao BCB.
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
- Dashboard separa saída integral por pagamento e entradas datadas dos terceiros no saldo
  histórico. Não reduz setembro por um recebimento feito em outubro (AUD-007).
- Raio-X de combustível alerta quando a projeção ultrapassa o orçamento, sem sinalizar excesso
  no valor exatamente igual ao limite; o alerta de gasto já realizado mantém prioridade.
- Dívidas e financiamentos para terceiros agora são excluídos também do Fluxo de Caixa Projetado;
  recebimentos registrados no Extrato reduzem o total geral de A Receber sem alterar o status da
  conta/fatura.
- Configurações permite saldo conciliado; depois do marco, o Saldo Líquido usa datas efetivas de
  pagamento e recebimento para representar caixa real entre meses. Novo marco confirmado pode
  cobrir legado observado antes dele, mas não reconciliar retroativamente períodos anteriores.
- A busca de transações agora preserva também movimentos pagos após o marco de caixa, mesmo se a
  data de compra estiver fora da janela padrão de 24 meses. O pagamento/reversão de fatura usa
  uma operação atômica da API, em vez de uma requisição por parcela.
- O Dashboard consulta o caixa canônico da API com ou sem marco para o mês visível; Configurações mostra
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

## Trabalho em andamento

- Contorno dos emojis publicado: atualizar a PWA e conferir autenticado a cobrança no WhatsApp
  Web do PC, preservando também o celular e a cópia. Subtotais foram confirmados pelo usuário;
  a exibição de emojis no compositor após o contorno continua sem confirmação.
- Rateio do modal publicado e visível no print do usuário. Conferir a composição individual de
  Ninho com as compras atribuídas a ele, incluindo as já recebidas; o print isolado não basta.

- BCB e AUD-007 integram o candidato reconciliado do PR Web #1, com CI Web confirmada acima;
  as branches originais continuam checkpoints históricos, sem promoção/deploy. Manter os gates
  de smoke integrado/recuperação DNS hospedada e rollout compatível da API/Web/PWA.
  A CI Web não certifica a API ou o ambiente hospedado. Exigir
  recarregamento da PWA e não misturar instâncias antigas escrevendo recebimentos.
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

- BCB: cache da API se perde no restart; sem taxa válida, posições dependentes recebem 503.
  Web antiga não identifica metadados nem aceita CDI null; atualização compatível necessária.
  Rentabilidade continua estimativa simplificada, não cotação oficial/rendimento histórico.
- AUD-007: pendente smoke visual integrado em HML, CI e deploy conjunto. Datas antigas desconhecidas
  não foram estimadas; um novo fechamento cobre somente os cortes posteriores. PWA antiga não
  envia data e pode tratar NULL como zero: atualizar durante janela controlada. A API antiga ignora
  datas, portanto não manter versões mistas. Devolução real/recebimento parcial e AUD-009 separados.
- Confirmar no produto se o saldo conciliado de R$ 43,90 em 31/08/2026 foi salvo pelo usuário;
  essa informação não é confirmável pelo repositório.
- `npm run lint` não possui erros. Restam 11 avisos de hooks sobre carregamentos iniciados em efeitos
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

- Checkpoint final BCB em 03/10: `npm test` repetido, 91/91 em 23 arquivos;
  16 regressões novas cobrem 503 tipado/genérico,
  recuperação, descarte de dado anterior, taxa antiga, requisição atrasada, troca/desmontagem,
  refresh antigo ignorado, CDI null sem veredito, carteira vazia e erro de Tesouro sem total falso.
  Lint zero erros/11 avisos: dois efeitos anteriores foram centralizados em um hook com cancelamento,
  preservando um aviso desse padrão; outros avisos fora do escopo. Build/PWA aprovado, aviso conhecido
  do chunk >500 kB. Diff/whitespace/padrões de segredo revisados e catálogo atualizado;
  API 185/185 e unitários 98/98.
  BCB/Sentry simulados nos novos testes, SQL real só na suíte existente de `fincontrole-hml`.
  Nenhuma nova decisão Web independente: política/contrato registrados na API D-026.
  Smoke visual hospedado, CI remota e deploy não executados.
  Publicação da implementação conferida por `git ls-remote` nos dois repositórios;
  `origin/main` permaneceu Web `19381a8` / API `1da24c6`. Nenhum PR ou deploy criado nesta etapa.
- Checkpoint final AUD-007 em 03/10: 75/75 testes em 19 arquivos, cobrindo setembro/outubro, recebimento posterior ao
  marco, legado desconhecido, estado NULL, prompts cancelados, falha HTTP e ações de Cobranças.
  Lint: zero erros/12 avisos preexistentes. Build/PWA aprovado, com aviso conhecido do chunk >500 kB.
  Diff completo, arquivos novos, whitespace e padrões de credenciais revisados/aprovados.
  README e catálogo funcional deixaram de descrever a compensação pela flag atual. D-016
  revisada e D-005 alinhada à autoridade canônica, sem nova decisão de arquitetura no checkpoint.
  API: suíte completa 160/160, unitários 73/73 e sintaxe de 27 arquivos aprovados.
  API validada somente com dados sintéticos HML; nenhum smoke visual hospedado/produtivo executado.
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
- Fluxo de terceiros: o lançamento integral no Extrato e o pagamento da fatura permanecem
  independentes do recebimento. AUD-007 substitui a compensação pela flag atual: saída integral
  no pagamento, entrada própria datada no recebimento, sem renda duplicada no Extrato.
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
## Próximos passos recomendados

1. Confirmar CI e SHAs dos PRs reconciliados e executar smoke autenticado HML conjunto,
   incluindo legado, participante normalizado, dívida, datas, cancelamento e caixa NULL.
   Conferir também o alerta de combustível no desktop e celular e a composição real do planejamento.
2. Conferir taxa válida, 503/Retry-After, cache desatualizado e CDI null com a API BCB compatível.
3. Seguir `../painel-financeiro-api/docs/RECONCILIACAO_MAIN_HML.md` para a janela de produção:
   main dispara deploy automático; controlar escritores antigos e atualizar abas/PWA antes de reabrir.
4. Confirmar no desktop/mobile os resumos/emojis, rateio de faturas e orçamento de metas preservados.
5. Reavaliar glob e minimatch na cadeia Workbox até 03/12/2026, conforme as propostas de
   `docs/SEGURANCA_BUILD_PR1.md`. O responsável pela liberação decide a alternativa
   para cada risco residual. Demais pendências seguem no backlog canônico da API.
