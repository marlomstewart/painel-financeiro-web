# Segurança da cadeia Web — PR #1

## Reconciliação e auditoria — 07/12/2026

A composição de 04/12 usava o head `21ad731`, a base `f480b8d` e o merge testado
`ca9188df1b28908d1ba1f00c3a42675d4c0e8456`. A `main` e o domínio de produção servem
`ec83c03c5560f0972939f685cd7e1f32b9ba4f43`. A mescla local `9af3eb7` inclui a edição
mensal da meta, a troca de peças na Garagem e os fluxos de faturas, caixa e fila do PR.
[CI anterior](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/47384598722/job/145221474016) ·
[Deploy ativo](https://vercel.com/marlom-stewart-s-projects/painel-financeiro-web/56kXyHuVMECX4LnJAoqLn6iAxM9F)

### Lockfile e auditoria do candidato

O npm retornou cinco registros antes da correção, quatro moderados e um alto. Após os
patches, retornou quatro moderados. A auditoria sem dependências de desenvolvimento
retornou zero. Dois registros residuais são propagação para `workbox-build` e
`vite-plugin-pwa`. O blob final do lockfile é `3ce74807aa16b4f1ddd06dc234439ebcad85f2b8`.
[Antes](security/web-pr1-20261207-before.json) · [Depois](security/web-pr1-20261207-after.json) ·
[Runtime](security/web-pr1-20261207-runtime.json)

- `cross-spawn` passou de 7.1.0 para 7.1.1 na faixa `^7.0.6` de ESLint e foreground-child.
  Mantém as correções anteriores e elimina a nova ocorrência alta no Windows.
  [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f)
- As duas cópias de `minimatch` do ESLint e de `@eslint/config-array` passaram de 11.0.9
  para 11.0.10 na faixa `^11.0.5`. Assim o novo aviso não aparece no snapshot final.
  [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w)
- `terser` continua em 5.51.3, sem recorrência do aviso. A versão é compartilhada pelo
  Vite e pelo plugin Rollup na cadeia do Workbox. `package.json` e o workflow foram preservados.
  [GHSA-6jpm-p5cq-9q44](https://github.com/advisories/GHSA-6jpm-p5cq-9q44)

### Avisos residuais e decisão de Liberação

Workbox Build 7.4.1 ainda declara `glob ^11.0.1` e o Vite PWA 2.0.0 publicado mantém
`workbox-build ^7.4.1`. A última 11.x de glob, 11.1.0, exige `minimatch ^10.1.1`.
A última 10.x, 10.2.6, segue na faixa dos dois avisos. Glob 14.0.6 corrige o aviso
de exclusão por caminho e declara `minimatch ^11.0.5`, mas fica fora da faixa do Workbox.
Uma atualização futura deve confirmar também minimatch 11.0.10 ou posterior no lockfile.
[Workbox](https://registry.npmjs.org/workbox-build/7.4.1) ·
[Vite PWA](https://registry.npmjs.org/vite-plugin-pwa/2.0.0) ·
[Glob 14.0.6](https://registry.npmjs.org/glob/14.0.6)

| Aviso | Exposição verificada | Recomendação |
| --- | --- | --- |
| [glob GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | O precache usa `globSync` sem `AbortSignal`, com `cwd` em `dist` controlado. O job tem timeout externo de 10 minutos. | Exceção temporária restrita ao build até 14/12, se Liberação aprovar. Web e CI reavaliam ao mudar chamada, diretório ou timeout, ou surgir correção compatível. |
| [glob GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) | O defeito exige caminho-base com chaves e exclusão absoluta. A configuração usa saída `dist` sem chaves e exclusão relativa padrão. O build não continha links no diretório de saída. | Propor exceção separada para este build até 14/12, se Liberação aprovar. Web e CI mantêm o caminho controlado, conferem as exclusões e reavaliam se o diretório, os padrões ou a faixa publicada mudarem. |
| [minimatch GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | Padrão versionado de precache e runner hospedado com timeout e checkout sem persistência de credencial. O pacote afetado ainda participa do matching. | Adiar aceite até revisão independente no SHA final. Manutenção Web revisa padrões, lockfile e workflow. Liberação decide. Reavaliar se mudarem as entradas ou houver correção compatível. |
| [minimatch GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | A versão 10.2.5 está na faixa afetada. A configuração inspecionada usa padrões estáticos, sem compor `escape()` a partir de texto do usuário. | Manter a decisão pendente até revisão independente no SHA final. Web reavalia a composição com o Workbox e se surgirem entradas variáveis. Liberação decide. |

Vincular eventual revisão de um mantenedor distinto do autor ao SHA completo do head.
Nenhum aceite de risco foi registrado.

### Validação

O head de código `c8d00b27d373ca8aed4dcbe67cdef3a014ea0f71` passou na
[CI 47951078801](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/47951078801/job/147089025494).
O checkout confirmou o merge `7203b06ec4b2ce78e9e79d1376f352acc852bd14` com a base
`ec83c03`. O log registrou 140 testes, 39 entradas, `persist-credentials: false` e
diretório fixo do runner sem chaves. A árvore do merge é igual à do head correspondente.
O [head documental atual](https://github.com/marlomstewart/painel-financeiro-web/pull/1/checks)
tem seus próprios checks.

`npm ci`, 140 testes em 26 arquivos, lint com zero erros e 11 avisos e build/PWA com
39 entradas. Smoke em Chrome a 1366 px e móvel emulado a 390 px, em duas atualizações
separadas. A partir da Web produtiva `ec83c03` e do PR anterior `21ad731`, o candidato
assumiu o service worker, carregou o chunk novo e preservou o token e a fila integral
após recarga offline. As duas contas e o item em quarentena permaneceram isolados em cada
perfil. A limpeza removeu quatro contas sintéticas ao todo, com zero resíduos em 24
tabelas por execução. O teste usou API HML `bd67f60` e cobre a continuidade da PWA.
O PR da API ainda não inclui `1439297`, que contém as rotas produtivas de metas e Garagem.

O SHA-256 do service worker HML passou de
`d8ccc87b5d8232a07ac795357305fd51605fb788006fc93c22b44a1cf847f182` (base produtiva)
ou `b18286bca2b13152f63b790f5403577f53db61324b23c2e66fde235cd0b2834b` (PR anterior)
para `29b82f82ab7dea9b5b3d266705add897e2cf3747f683b8451ebd397784b6b343`.

## Reconciliação e auditoria — 04/12/2026

Ponto de partida `3821edd3603e6fe929c812b84553c8d0b1d63a57`, na branch
`codex/reconciliacao-bcb`. Base atual `f480b8dace255450bcd99f0611bb1dd82fa8896b`.
O [job 145213105265](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/47382224543/job/145213105265)
aprovou o head de código `962248f19ed380ceb2c6fbd6e489a1d84391baf4`. O checkout
registrou o merge `a2977224dfdb5b18c2ad39ef23eaf091f40b46d8`, com a base
`f480b8d` e o head publicado como pais. A árvore do merge é idêntica à do head. Os
logs confirmaram `persist-credentials: false`, instalação, 138/138 testes e build/PWA
com 39 entradas de precache e `dist/sw.js`. Este registro documental acompanha o
[status do head atual no PR](https://github.com/marlomstewart/painel-financeiro-web/pull/1/checks).
O merge `0328318` e a CI 46638934086 são evidências históricas da base `d6bccdb`.

### Correções no lockfile

| Auditoria do npm | Antes | Depois |
| --- | --- | --- |
| Todos os pacotes | 6 registros, 5 moderados e 1 crítico | 4 registros moderados |
| Sem dependências dev | 0 | 0 |

A revisão tem snapshots [antes](security/web-pr1-20261204-before.json),
[depois](security/web-pr1-20261204-after.json) e
[sem dependências dev](security/web-pr1-20261204-runtime.json). Blobs do lockfile
`b8b6713c12576595715e4874b4fbd2e16283b668` → `e039e2b620331fa84203d8929eac13ccfb2cc5f2`.

| Pacote e caminho | Alteração e compatibilidade | Avisos |
| --- | --- | --- |
| `node_modules/cross-spawn`, via ESLint 10.15.0 e foreground-child 3.3.1 | 7.0.6 → 7.1.0, a menor correção na faixa `^7.0.6` de ambos os pais. Os cenários descritos afetam Windows. | [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) |
| `node_modules/terser`, via Workbox → @rollup/plugin-terser 1.0.0, compartilhado com Vite | 5.50.0 → 5.51.3, a menor correção permitida. O plugin Rollup declara `^5.17.4`. O build inspecionado não emitiu `.map`. | [GHSA-6jpm-p5cq-9q44](https://github.com/advisories/GHSA-6jpm-p5cq-9q44) |

O diff de dependências muda apenas a versão, URL e integridade dessas duas entradas.
`package.json` e a configuração do workflow ficaram intactos. `npm ci` instalou a árvore
com as duas versões corrigidas e `npm ls` confirmou os pais.

### Decisão de liberação proposta para 07/12

A cadeia residual é `vite-plugin-pwa@1.3.0 → workbox-build@7.4.1 → glob@11.1.0 →
minimatch@10.2.5`. Dois dos quatro registros são propagação para Workbox e o plugin.
Workbox 7.4.1 declara glob `^11.0.1`. Vite PWA 2.0.0 ainda usa Workbox `^7.4.1`. O npm
publicado mantém glob 11.1.0 como última 11.x e minimatch 10.2.6 como última 10.x. Os
backports de glob 13.0.7 e 14.0.2 ficam fora da faixa. Glob 13.0.7 ainda requer minimatch 10.
As duas correções de minimatch começam em 11.0.1 e 11.0.8. Uma correção compatível
precisa entrar pela cadeia do Workbox. As cópias 11.0.9 do ESLint não têm esses achados.
[Workbox](https://registry.npmjs.org/workbox-build/7.4.1) ·
[Vite PWA](https://registry.npmjs.org/vite-plugin-pwa/2.0.0) ·
[Glob](https://registry.npmjs.org/glob/11.1.0)

| Aviso | Evidência no candidato | Recomendação, responsável e vencimento |
| --- | --- | --- |
| [glob GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | O precache chama `globSync` com `cwd` no `dist` produzido pelo Vite, sem `AbortSignal`. O advisory trata da travessia assíncrona. A CI limita o job a 10 minutos. | Propor exceção temporária restrita a esse build, até 14/12 se aprovada. Liberação decide. Web e CI reavaliam antes se houver patch compatível ou mudança no diretório, nos links, na chamada ou no timeout. |
| [minimatch GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | O Workbox passa o padrão versionado `**/*.{js,css,html,svg,png,ico}`; glob usa `new Minimatch`. Padrões da aplicação em execução não alimentam esse caminho. Runner Ubuntu hospedado, timeout de 10 minutos e checkout sem persistência de credencial no workflow. | Adiar aceite. Manutenção Web precisa de revisão independente de configuração, lockfile e CI no SHA final. Liberação decide em 07/12 após a evidência. Reavaliar ao sair versão compatível ou mudar padrão, lockfile ou CI. |
| [minimatch GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | A versão instalada está na faixa afetada por `escape()`. A chamada de precache inspecionada passa padrão fixo diretamente para glob/Minimatch e não usa essa função para texto fornecido pelo usuário. | Manter junto ao gate de minimatch. Web revisa as chamadas e a compatibilidade. Liberação decide em 07/12 após revisão independente. Antecipar se surgir uso de `escape()` com entradas variáveis ou patch compatível. |

O GitHub devolveu `protected: false` para a `main` em 04/12. Nesse estado a revisão
independente documenta o SHA inspecionado e não atua como bloqueio de push ou merge. O proprietário
informou que é o único mantenedor com acesso, portanto a revisão segue pendente. A CI verificou
o runner Ubuntu hospedado e o checkout sem persistir credenciais. A especificação padrão de
`ubuntu-latest` em repositório público é 4 vCPUs, 16 GB de memória e 14 GB de disco.
[Especificação do GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners#standard-github-hosted-runners-for-public-repositories)
Nenhum aceite de risco foi registrado.

### Validação do candidato reconciliado

- A mescla `97eb551ca94d41889cf509be091945f775a7a847` preserva os dois imports de
  caixa e faturas, o aviso App → Dashboard, o hotfix de combustível, BCB e a fila por conta.
  As regressões cobrem a passagem do dia programado em Fortaleza, fechamento no mês
  seguinte, fatura com conta gerada antecipadamente e resultado pela parte pessoal.
- `npm ci`, 41 testes direcionados, suíte 138/138 em 26 arquivos e lint com zero erros
  e 11 avisos existentes. Build/PWA com 39 arquivos no precache e o aviso conhecido do
  bundle acima de 500 kB.
- Atualização entre o build de `3821edd` e o candidato com as correções, em Chrome desktop
  de 1366 px e móvel emulado de 390 px, com API HML `bd67f60` e Supabase HML. O build usa
  o gateway local com API no mesmo endereço. Foi confirmada a troca de controlador, o novo
  chunk em cache, a permanência da sessão e a igualdade integral da fila após recarga
  offline. Dois lotes com donos distintos e um registro legado em quarentena mantiveram o
  isolamento. O smoke cobre o shell offline, sem certificar navegação financeira offline.
- SHA-256 do service worker `9a6d38a00304d3bb79a15ee88e38f5b9cc1f8693fd5cfc2d9b9b2723efd86366`
  → `b18286bca2b13152f63b790f5403577f53db61324b23c2e66fde235cd0b2834b`.
  O IndexedDB e os perfis temporários foram descartados. A limpeza das duas contas
  sintéticas conferiu 24 tabelas e encontrou zero resíduos. Jobs e HTTP externo bloqueados.
  O registro local do aparelho físico de 18/11 foi preservado no worktree original.

## Revisão de 30/11/2026

O head local e remoto de partida era `0c683cbb0df1ff87c99535fc4bb686c995d8c600`, na branch
`codex/reconciliacao-bcb`. A [CI 44301804190](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/44301804190)
passou com 135 testes e build. O checkout registrado no log foi
`d60cccb1ff5e92d22301c103698c380117e93669`, merge sintético com a base `d6bccdb`.
O PR segue em rascunho. A edição local em `PROJECT_STATE.md` sobre o teste em aparelho físico
foi preservada fora do commit desta revisão.

| Auditoria npm do lockfile | 18/11 após a correção | 30/11 antes | 30/11 depois |
|---|---:|---:|---:|
| Pacotes afetados, incluindo pais | 14 | 4 | 4 |
| Altos | 12 | 0 | 0 |
| Moderados | 2 | 4 | 4 |
| Baixos e críticos | 0 | 0 | 0 |
| Auditoria sem dev | 0 | 0 | 0 |

O lockfile é o mesmo nas três colunas (blob Git `b8b6713c12576595715e4874b4fbd2e16283b668`).
Os 12 registros altos de 18/11 propagavam picomatch. Na consulta atual, o npm registra os
dois pais `workbox-build` e `vite-plugin-pwa` como moderados pela cadeia glob/minimatch.
São quatro pacotes marcados e dois avisos ativos. Consulte o [snapshot de 30/11](security/web-pr1-20261130.json)
e a [auditoria de 18/11](security/web-pr1-20261118-after.json).

### Picomatch e deepmerge

O GitHub retirou o aviso de picomatch em 18/11, às 15:38:56 UTC, por concluir que o comportamento
relatado não era um problema de segurança. A consulta por avisos que afetam a versão 4.0.7 retornou
o registro retirado, e o npm deixou de apontá-lo. A versão mais recente publicada continua **4.0.7**.
Os pais atuais Vite 8.3.6, Vitest 4.1.12, tinyglobby 0.2.17 e pluginutils 5.4.0 resolvem a mesma
cópia. A retirada substitui a classificação de risco alto de 18/11 e dispensa atualização por esse
aviso. A retirada anterior de deepmerge continua registrada no histórico abaixo.
[GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)

### Correções disponíveis e limites dos pais

- A cadeia instalada é `vite-plugin-pwa@1.3.0 → workbox-build@7.4.1 → glob@11.1.0 → minimatch@10.2.5`.
  Workbox declara glob `^11.0.1`. A série 11 termina em 11.1.0, que pede minimatch `^10.1.1`.
  A 10.2.6 é a última versão do minimatch 10 e ainda integra a faixa afetada.
- O aviso oficial de glob foi atualizado em 30/11. As faixas vigentes são `>=9 <13.0.7` e
  `>=14.0.0 <=14.0.1`, com correções em 13.0.7 e 14.0.2. A resposta do npm ainda trazia
  a faixa anterior `>=9 <=14.0.1`. Ambas incluem o glob 11.1.0 instalado.
  [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)
- O ramo upstream `v7` do Workbox já declara glob `^13.0.6`, mas o npm ainda publica 7.4.1
  com glob `^11.0.1`. Uma versão publicada com a faixa 13 poderia usar glob 13.0.7 para
  corrigir o aviso de glob, porém o glob 13.0.7 ainda pede minimatch `^10.2.2`.
  Para cobrir também minimatch, avaliar um futuro Workbox que permita glob 14.0.2 ou posterior
  com minimatch corrigido no lockfile. Glob 14.0.2 pede minimatch `^11.0.0` e precisa
  resolver pelo menos 11.0.1. Glob 15.0.0 pede `^11.0.5`.
  [Código upstream do Workbox](https://github.com/GoogleChrome/workbox/blob/v7/packages/workbox-build/package.json)
- Vite PWA 2.0.0 continua declarando Workbox `^7.4.1`. Atualizar apenas o plugin não
  libera uma versão corrigida. A sugestão do npm de voltar para Vite PWA 1.1.0 foi descartada.
  Como as correções publicadas para os dois avisos ficam fora das faixas atuais dos pais,
  o checkpoint atualiza a auditoria e a documentação.

### Riscos residuais e responsáveis propostos

| Aviso | Onde se aplica | Mitigação proposta | Responsável e prazo sugeridos |
|---|---|---|---|
| [minimatch GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | Amplificação de trabalho no matcher usado pelo glob do precache. O caminho instalado é dev e usa padrões versionados de build. | Revisar alterações de padrões e lockfile. Executar builds de origem não confiável em runner isolado, sem segredos e com limites de tempo e recursos. Priorizar Workbox que resolva minimatch 11.0.1 ou superior. | Manutenção Web consulta versão/backport até **03/12/2026**. Responsável pela liberação decide a alternativa até **07/12/2026**. |
| [glob GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | Travessia assíncrona pode prosseguir após cancelamento. O precache usa `globSync` sem `AbortSignal` em `workbox-build/build/lib/get-file-details.js`. O vetor do aviso não está presente nessa chamada. | Manter diretório de build controlado e timeout externo do job. Avaliar versão publicada do Workbox que aceite glob corrigido. Validar precache, sessão e fila offline se o gerador mudar. | Manutenção Web com suporte de CI verifica versão e impacto até **03/12/2026**. Responsável pela liberação decide a alternativa até **07/12/2026**. |

As mitigações adicionais de runner são propostas. O workflow atual já limita o job a 10 minutos.
A decisão sobre cada risco residual cabe ao responsável pela liberação.

### Validação de 30/11

- Node 24.19.0 e npm 11.17.0. `npm ls` confirmou a árvore instalada.
  `npm test` passou **135/135 em 26 arquivos**, incluindo aviso de caixa, combustível e fila offline.
  `npm run lint` terminou com **zero erros e 11 avisos existentes**.
- `npm run build` em diretório separado gerou `sw.js`, `workbox-9c191d2f.js` e **39 entradas**
  de precache, com arquivos presentes. Os **37 arquivos** são idênticos ao baseline local da
  validação de 18/11. SHA-256 do SW
  `60652b26540ab1205e188f7b695af5b448b1ec6870833aa2c355dbb41c4078d8`.
  Como a cadeia PWA e o SW ficaram iguais, a validação desta revisão é por equivalência de
  build. O smoke anterior continua como evidência separada de atualização e preservação da fila.
- [CI do PR](https://github.com/marlomstewart/painel-financeiro-web/pull/1/checks) executa testes
  e build sobre o merge sintético. O resultado local de lint não faz parte desse job.

## Histórico da revisão de 18/11/2026

Revisão: **18/11/2026**. Worktree `painel-financeiro-web-reconciliacao`, branch
`codex/reconciliacao-bcb`. Head inicial confirmado:
`4fc7a54f7b64ca5b619b80fe23283bed3fb8f263`.
Node 24.19.0 / npm 11.17.0; CI usa Node 24. Escopo restrito à cadeia dev/build.

## Auditoria atual antes/depois

| Auditoria completa em 18/11 | Antes, head 4fc7a54 | Após atualização dirigida |
|---|---:|---:|
| Pacotes afetados, incluindo pais | 16 | 14 |
| Altos | 12 | 12 |
| Moderados | 4 | 2 |
| Baixos / críticos | 0 / 0 | 0 / 0 |
| Auditoria sem dev | 0 | 0 |

- [Relatório completo antes](security/web-pr1-20261118-before.json) e
  [depois](security/web-pr1-20261118-after.json): pacote, versão, caminho físico,
  faixa, advisory e propagação pelos pais. Todos os caminhos afetados são dev no lockfile.
- `npm audit --json` retorna 1 por haver achados; não é falha dos testes.
  `npm audit --omit=dev --json` retorna 0. Isso não certifica ausência de falhas no produto.
- São **três advisories ativos**, não 14 vulnerabilidades independentes.
  Os 12 pacotes altos são a propagação de picomatch.
- A contagem de 05/11 (18 → 9, sem altos após correções) é histórica:
  [antes](security/web-pr1-audit-before.json) / [depois](security/web-pr1-audit-after.json).
  A base pública mudou: o advisory de picomatch foi atualizado em 17/11 e agora alcança
  4.0.7; o de deepmerge foi retirado em 16/11. Essa diferença não é regressão introduzida
  pela atualização do ESLint nem uma correção de deepmerge pelo lockfile.

### Inventário desta revisão

Caminhos relativos à raiz. M = [minimatch GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249);
G = [glob GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4);
P = [picomatch GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf).

| Pacote | Versão antes → depois | Caminho | Advisory / origem |
|---|---|---|---|
| @eslint/config-array | 0.23.5 → 0.23.6 | `node_modules/@eslint/config-array` | M removido deste pai |
| eslint | 10.3.0 → 10.15.0 | `node_modules/eslint` | M removido deste pai |
| minimatch | 10.2.5 → 10.2.5 | `node_modules/minimatch`, usado por glob | M residual |
| minimatch | novas instalações 11.0.9 | `node_modules/eslint/node_modules/minimatch` e `node_modules/@eslint/config-array/node_modules/minimatch` | fora da faixa M |
| glob | 11.1.0 → 11.1.0 | `node_modules/glob` | G e M |
| picomatch | 4.0.7 → 4.0.7 | `node_modules/picomatch` | P |
| @rollup/pluginutils | 5.4.0 → 5.4.0 | `node_modules/@rollup/pluginutils` | P |
| @rollup/plugin-babel | 6.1.0 → 6.1.0 | `node_modules/@rollup/plugin-babel` | P via pluginutils |
| @rollup/plugin-node-resolve | 16.0.3 → 16.0.3 | `node_modules/@rollup/plugin-node-resolve` | P via pluginutils |
| @rollup/plugin-replace | 6.0.3 → 6.0.3 | `node_modules/@rollup/plugin-replace` | P via pluginutils |
| @vitejs/plugin-react | 6.0.1 → 6.0.1 | `node_modules/@vitejs/plugin-react` | P via pluginutils |
| fdir | 6.5.0 → 6.5.0 | `node_modules/fdir` | P |
| tinyglobby | 0.2.17 → 0.2.17 | `node_modules/tinyglobby` | P e fdir |
| vite | 8.3.6 → 8.3.6 | `node_modules/vite` | P e tinyglobby |
| vitest | 4.1.12 → 4.1.12 | `node_modules/vitest` | P e tinyglobby |
| workbox-build | 7.4.1 → 7.4.1 | `node_modules/workbox-build` | G, M e plugins Rollup/P |
| vite-plugin-pwa | 1.3.0 → 1.3.0 | `node_modules/vite-plugin-pwa` | workbox-build/P |
| deepmerge | 4.3.1 → 4.3.1 | `node_modules/deepmerge` | advisory retirado; não é achado ativo |

`node_modules/filelist/node_modules/minimatch@5.1.9` está fora da faixa M.
O relatório JSON mantém separadas as instalações e as cadeias de propagação.

## Correção compatível aplicada

- ESLint **10.3.0 → 10.15.0**, piso declarado `^10.15.0`, mesma major e Node compatível.
  O pai agora declara minimatch `^11.0.5`; config-array **0.23.5 → 0.23.6** também.
  Ambas as instalações resolvem **11.0.9**, acima da correção 11.0.1.
- Atualizações internas exigidas pelo novo pai incluem config-helpers 0.7.0, plugin-kit 0.7.3,
  file-entry-cache 11.1.5/flat-cache 6.1.23 e suas dependências. Todas dev; versões preexistentes
  só avançaram. Dependências de runtime, Vite/Vitest/Workbox e configuração PWA não mudaram.
- Comando dirigido: `npm update --package-lock-only --ignore-scripts --no-audit --no-fund eslint @eslint/config-array`;
  seguido de `npm ci --no-audit --no-fund`. `npm ls` confirmou árvore válida.
- Sem audit fix, force, downgrade ou override. A correção cobre a cadeia ESLint;
  **não** encerra minimatch sob glob/Workbox.
- Nenhuma alteração em fontes financeiras, hotfix de combustível, integração do aviso de
  caixa, fila offline, API, schema ou produção. Nenhuma nova decisão técnica durável;
  `DECISIONS.md` permanece inalterado.

## Reavaliação dos pais e propostas individuais

Versões consultadas no registry em 18/11 com `npm view <pacote> version dependencies engines --json`.
Prazos abaixo são **propostas para decisão**, não compromissos assumidos nem aceite de risco.

### minimatch — moderado, residual somente na cadeia Workbox

**Estado:** M afeta >=7 <11.0.1. glob 11.1.0 exige `^10.1.1`; a última 10.x é 10.2.6,
também vulnerável. Workbox 7.4.1 exige glob `^11.0.1`. ESLint já foi corrigido nesta revisão.
A migração para minimatch 11 sob glob 11 exigiria romper o contrato do pai.

**Exposição demonstrada:** instalação 10.2.5 usada pelo glob do gerador de precache.
Workbox chama globSync em `build/lib/get-file-details.js`; os padrões vêm da configuração
versionada. Não foi demonstrada entrada de dados financeiros da API nesse matcher, nem exploração
remota no bundle. Padrões/árvores alterados por PR ou dependência não confiável continuam superfície
de DoS no processo de build; audit sem dev zerado não elimina essa superfície.

**Mitigação:** nesta revisão, padrões/configuração e cadeia PWA foram preservados e o build teve
entrada controlada. Recomenda-se restringir builds não confiáveis a runners isolados, sem segredos,
com limites de tempo/memória e revisão de padrões e lockfiles antes de executá-los.
Esses controles adicionais de runner são proposta; não foram implantados neste PR.

**Alternativas / esforço / prazo:** aguardar pai compatível ou backport upstream (integração estimada
0,5–1 dia após publicação, sem prometer data do mantenedor); avaliar fork revisado de Workbox/glob
ou migração do gerador (2–4 dias, com equivalência de precache/atualização/fila).
Proposta: nova consulta até **20/11**, decidir alternativa até **25/11**.

**Recomendação:** manter gate de segurança pendente; priorizar solução no pai compartilhado com glob,
sem override nem downgrade. Nenhum aceite registrado.

### glob — moderado, vetor do advisory não demonstrado no caminho inspecionado

**Estado:** G afeta >=9 <=14.0.1, corrigido em 14.0.2; latest 14.0.6.
A última 11.x continua 11.1.0. Workbox latest 7.4.1 mantém `^11.0.1`.
PWA latest 2.0.0 também usa Workbox `^7.4.1`; atualizar esse pai para 2 não resolve a causa.

**Exposição demonstrada:** glob está no build PWA, mas o caminho de inventário inspecionado usa
**globSync sem AbortSignal**. O advisory trata de travessia assíncrona após cancelamento;
esse vetor específico não foi reproduzido no caminho usado pelo precache. Isso limita a exposição
demonstrada, sem certificar todos os usos transitivos ou autorizar isenção.

**Mitigação:** manter diretórios/padrões de build controlados e timeout externo do processo/runner;
não depender de AbortSignal para encerrar trabalho não confiável. CI existente tem timeout de job;
limites adicionais de recursos/isolamento permanecem proposta, não controle novo implantado.

**Alternativas / esforço / prazo:** backport na major 11 ou suporte oficial de Workbox ao glob corrigido
(0,5–1 dia de integração após release); fork revisado/gerador alternativo (2–4 dias, estimativa
compartilhada com a investigação minimatch, não somar duas migrações).
Reavaliar até **20/11**; proposta de decisão do responsável até **25/11**.

**Recomendação:** preservar o gerador aprovado até existir migração revisada, mantendo o risco como
pendência explícita. Não forçar glob 14 no pai que declara 11; nenhum aceite registrado.

### picomatch — alto, sem versão corrigida publicada

**Estado:** P, atualizado em 17/11, afeta <=4.0.7; latest 4.0.7, sem first_patched_version.
Caminhos: Vite/Vitest → picomatch e tinyglobby → fdir/picomatch; PWA → Workbox → plugins Rollup
→ pluginutils → picomatch. pluginutils latest 5.5.1 ainda exige `^4.0.2`; tinyglobby 0.2.17,
`^4.0.4`; Vite latest 8.3.8 mantém `^4.0.7`. Nenhum desses avanços encerra o advisory;
não foram misturadas atualizações sem correção demonstrada.

**Exposição demonstrada:** prova local limitada no picomatch 4.0.7 instalado: compilar `+(*a)b`
e testar `'a'.repeat(10) + '!'` terminou em menos de 1 ms; com 28 caracteres o processo filho
atingiu **2 s** e foi encerrado por timeout externo, memória limitada a 128 MiB.
Isso demonstra ReDoS do componente, **não** exploração do Dashboard/servidor.
pluginutils/createFilter e tinyglobby compilam padrões; node-resolve cria filtros de `sideEffects`
de pacotes. Configuração/metadata de dependências ou PR não confiável pode fornecer padrões;
não foi demonstrado caminho de lançamento financeiro até essas APIs.

**Mitigação:** prova executada só em filho descartável, sem serviço nem rede. Para a cadeia real,
recomenda-se revisão de padrões/metadata/lockfiles, runners descartáveis sem segredos,
limite externo de memória/tempo e não executar builds de origem não confiável em estação/runner
privilegiado. O timeout de job existente não interrompe seletivamente uma regex síncrona;
os controles adicionais são proposta, não uma correção aplicada.

**Alternativas / esforço / prazo:** correção upstream compatível (0,5–1 dia de integração/regressões
após release); backport/fork revisado do matcher e pais em tarefa isolada (2–3 dias);
substituir os consumidores de globbing exigiria estimativa própria (3–5 dias).
Proposta: triagem até **19/11**, nova consulta em **20/11**, decisão de caminho até **23/11**.

**Recomendação:** tratar como **bloqueio de segurança para liberação** até correção revisada ou
decisão explícita do responsável com mitigação/prazo. CI verde não resolve ReDoS.
Não instalar versões antigas só para sair de uma faixa; nenhum aceite registrado.

### deepmerge — advisory retirado, não é risco residual ativo desta auditoria

deepmerge 4.3.1 continua latest, sob Workbox → node-resolve 16.0.3 (`^4.2.2`).
[GHSA-gcqx-w48m-w2h4](https://github.com/advisories/GHSA-gcqx-w48m-w2h4) foi retirado
em **16/11/2026 18:55:38 UTC**: o mantenedor da base informa que não descreve vulnerabilidade.
A API pública do advisory e a auditoria atual foram conferidas. A mescla de opções do plugin
não mudou; nenhuma atualização de versão foi usada para alegar correção.

Removido da lista de riscos ativos por **retirada do advisory**, sem aceite e sem downgrade.
O snapshot de 05/11 preserva a classificação histórica. Recomendação: acompanhar upstream
na próxima revisão regular; investigação adicional só se surgir evidência/advisory novo
(triagem estimada 0,5 dia). Não há prazo de correção de vulnerabilidade ativa a assumir aqui.

## Validações locais — 18/11

- `npm ci`: instalação própria e limpa; `npm ls minimatch glob deepmerge picomatch --all` válido.
  Revisão do lockfile confirmou mudanças somente dev, sem downgrade.
- `npm test`: **135/135**, 26 arquivos. Inclui App → Dashboard com caixa null/reconciliado,
  hotfix de combustível, orçamento futuro e isolamento/sincronização offline.
- `npm run lint`: **zero erros / 11 avisos existentes**, sem aviso novo.
- `npm run build`: Vite 8.3.6 / generateSW; `sw.js`, `workbox-9c191d2f.js`,
  **39 entradas / 1932,65 KiB**. Aviso existente de chunk >500 kB.
- A cadeia PWA e seus artefatos não mudaram nesta revisão: SW antes/depois SHA-256
  `60652b26540ab1205e188f7b695af5b448b1ec6870833aa2c355dbb41c4078d8`.
  Comparados os 37 arquivos de saída: todos byte a byte idênticos ao baseline 4fc7a54.
  Build anterior de 18/11 preservado no laboratório; bundle principal segue
  `assets/index-KYo5uW32.js`. Nenhum marcador artificial foi inserido no SW.
- Reexecutado smoke de atualização **real entre builds distintos**: baseline c812a3b gerado
  em 05/11 (SW `691c63db07cd4313a0ba0084edd9fc3a7363bf6dca12a57e357954add6e5edc9`)
  → build atual. Não é troca de controlador 4fc7a54 → ESLint atualizado, pois seus SW são idênticos.
- Chrome desktop **1366 px** e móvel emulado **390 px**: controllerchange, novo chunk cacheado,
  app shell recarregado offline e snapshot integral da fila idêntico. Dois lotes A/B, duas
  parcelas no lote A, tentativas/estado/erro e legado sem dono preservados; A/B enxergam
  somente seus lotes e o legado permanece em quarentena.
- Precache contém os 39 arquivos existentes, incluindo Cobranças, Dashboard, Configurações,
  Investimentos, CalculadoraCompra e AvisoTaxasBcb.
- Removidos somente os três registros sintéticos por perfil; assert da fila vazia passou.
  Perfis/processos temporários encerrados/removidos e servidor loopback fechado.
  API externa bloqueada por CSP; sem chamadas/escritas em API, banco ou produção.
- Roteiros no laboratório fora do Git:
  `../fincontrole-hml-local/smoke-pwa-security-pr1.cjs` e
  `../fincontrole-hml-local/probe-picomatch-pr1.cjs`.
  Emulação não certifica dispositivo físico ou ambiente hospedado.

## Certificação de CI e publicação

- PR [Web #1](https://github.com/marlomstewart/painel-financeiro-web/pull/1), draft;
  base confirmada `d6bccdbd7ba4998f2e0739ef12d25b8e560ca0b8`.
- Candidato anterior `4fc7a54f7b64ca5b619b80fe23283bed3fb8f263`:
  [CI 42044602309](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/42044602309)
  **success**, reconferida em 18/11. Checkout efetivamente testado nos logs:
  `2ad48ca3051d705f60003b5569c678aae0537217`, merge sintético desse head com a base.
  135 testes e build/PWA aprovados. Não foi execução isolada do head.
- Correção publicada sem force-push no head
  `f18649c0bc0da5c14770b4dbb82c0eb8453f66b9`:
  [CI 44301401844](https://github.com/marlomstewart/painel-financeiro-web/actions/runs/44301401844)
  **success** em 18/11; job `134791752280`. Checkout confirmado nos logs e pelos pais Git:
  `322aacb944f6f0157235363609418f832fa8a8ed` (base `d6bccdb` + head `f18649c`).
  Instalação limpa, **135/135 testes em 26 arquivos** e build/PWA **39 entradas / 1932,61 KiB**.
  A medida remota Linux difere da local Windows; não se presume igualdade dos hashes entre SOs.
- O checkpoint posterior destes certificados altera somente documentação; preserva o lockfile
  e as fontes certificados acima. A CI do último head documental também deve ser conferida no
  [PR](https://github.com/marlomstewart/painel-financeiro-web/pull/1), distinguindo seu checkout
  de merge do head da branch. Não é teste isolado do head.
- CI atual executa testes/build; lint e smoke PWA acima são validações locais.
  CI verde não é aceite dos riscos residuais, autorização de merge ou deploy.

**Pendências:** minimatch/Workbox, glob/Workbox e picomatch continuam sem aceite;
as propostas acima aguardam decisão do responsável ou correção upstream compatível.
Demais gates financeiros/HML, dispositivo físico e rollout conjunto seguem o plano
`../painel-financeiro-api/docs/RECONCILIACAO_MAIN_HML.md`, que não foi alterado.
