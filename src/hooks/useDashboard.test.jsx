import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import assert from 'node:assert/strict'
import { vi, test } from 'vitest'
import { useDashboard } from './useDashboard'
import { useSetup } from './useSetup'
import { criarPlano } from '../testUtils/planoCombustivel'

test('edita e restaura só a meta da competência atual no Raio-X, inclusive na virada em Fortaleza', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-01T02:59:59Z'))
  const fetchMeta = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ meta: 1250.50 }) })
    .mockResolvedValueOnce({ ok: true })
  vi.stubGlobal('fetch', fetchMeta)
  try {
    const modal = { alert: vi.fn(), setConfig: vi.fn() }
    const novembro = { mes: 11, ano: 2026 }
    const dezembro = { mes: 12, ano: 2026 }
    const janeiro = { mes: 1, ano: 2027 }
    const { result, rerender } = renderHook(dataVis => {
      const props = criarProps(dataVis, [])
      const setup = useSetup(props)
      const dashboard = useDashboard({ ...props, modal, categorias: setup.categorias, salvarMetaMensal: setup.salvarMetaMensal })
      return { setup, dashboard }
    }, { initialProps: dezembro })
    act(() => result.current.setup.setCategorias([{ id: 'sonho', nome: 'Sonho', meta: 500, tipo: 'investimento' }]))

    function abrirRaioX() {
      const categoria = result.current.dashboard.categoriasDinamicas[0]
      result.current.dashboard.abrirDetalhesCategoria(categoria.nome, 0, categoria.meta, categoria.tipo, categoria.id)
      return render(modal.alert.mock.lastCall[0])
    }

    let detalhe = abrirRaioX()
    assert.equal(screen.queryByText('Editar meta deste mês'), null)
    detalhe.unmount()

    vi.setSystemTime(new Date('2026-12-01T03:00:00Z'))
    rerender({ ...dezembro })
    detalhe = abrirRaioX()
    fireEvent.click(screen.getByText('Editar meta deste mês'))
    fireEvent.change(screen.getByLabelText('Valor da meta (R$)'), { target: { value: '1.250,50' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar neste mês' }))
    await waitFor(() => assert.equal(result.current.dashboard.categoriasDinamicas[0].meta, 1250.50))
    assert.equal(result.current.dashboard.previstoFimMes, -1250.50)
    assert.equal(result.current.setup.categorias[0].meta, 500)
    assert.deepEqual(fetchMeta.mock.calls[0], [
      'https://api.test/categorias/sonho/meta-mensal/2026-12',
      { method: 'PUT', headers: {}, body: '{"meta":1250.5}' },
    ])
    detalhe.unmount()

    rerender(novembro)
    assert.equal(result.current.dashboard.categoriasDinamicas[0].meta, 500)
    rerender(janeiro)
    assert.equal(result.current.dashboard.previaCompetenciaFutura.reservaMetas, 500)
    rerender(dezembro)
    detalhe = abrirRaioX()
    fireEvent.click(screen.getByText('Editar meta deste mês'))
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao valor padrão' }))
    await waitFor(() => assert.equal(result.current.dashboard.categoriasDinamicas[0].meta, 500))
    assert.equal(fetchMeta.mock.calls[1][1].method, 'DELETE')
    detalhe.unmount()
  } finally {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  }
})

test('planejamento zerado não volta à meta antiga e mantém acesso ao Raio-X', () => {
  const plano = criarPlano('2026-09', { config: { diasSemana: [], valorCentavos: 2300, categoriaId: 'gas', veiculoId: null } })
  const { result } = renderHook(() => useDashboard({ ...criarProps({ mes: 9, ano: 2026 }, []),
    temGaragem: true, categorias: [{ id: 'gas', nome: 'Gasolina', tipo: 'despesa', meta: 299 }], garagem: { planoMes: plano } }))
  assert.equal(result.current.categoriasDinamicas[0].meta, 0)
  assert.equal(result.current.categoriasDinamicas[0].planejamentoCombustivel, true)
  assert.equal(result.current.previstoFimMes, 0)
})

test('reserva somente os abastecimentos não atendidos e usa previsão canônica no Raio-X', () => {
  const plano = criarPlano()
  plano.resumo = { planejadoCentavos: 29900, registradoCentavos: 2163, restanteCentavos: 27600, previstoCentavos: 29763 }
  const lista = [{ id: 't1', descricao: 'Combustível', categoria: 'Gasolina', tipo: 'despesa', valorParcela: 21.63,
    mesReferencia: 9, anoReferencia: 2026, status: 'pago' }]
  const modal = { alert: vi.fn() }
  const { result } = renderHook(() => useDashboard({ ...criarProps({ mes: 9, ano: 2026 }, lista), modal,
    temGaragem: true, categorias: [{ id: 'gas', nome: 'Gasolina', tipo: 'despesa', meta: 299 }], garagem: { planoMes: plano } }))
  assert.equal(result.current.previstoFimMes, -297.63)
  result.current.abrirDetalhesCategoria('Gasolina', 21.63, 299, 'despesa')
  const { unmount } = render(modal.alert.mock.calls[0][0])
  assert.ok(screen.getByText(/Planejamento em dia: você deve gastar cerca de R\$\s*297,63/))
  unmount()
})

test('Raio-X de combustível alerta sobre o estouro projetado mesmo com gasto registrado abaixo da meta', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-10-15T12:00:00-03:00'))
  const plano = criarPlano('2026-10')
  plano.resumo = { planejadoCentavos: 29900, registradoCentavos: 17970, restanteCentavos: 18400, previstoCentavos: 36370 }
  const resumoOriginal = { ...plano.resumo }
  const modal = { alert: vi.fn() }
  const { result } = renderHook(() => useDashboard({ ...criarProps({ mes: 10, ano: 2026 }, []), modal,
    temGaragem: true, categorias: [{ id: 'gas', nome: 'Gasolina', tipo: 'despesa', meta: 299 }], garagem: { planoMes: plano } }))

  result.current.abrirDetalhesCategoria('Gasolina', 179.70, 299, 'despesa')
  const { unmount } = render(modal.alert.mock.calls[0][0])
  assert.ok(screen.getByText(/⚠️ Pelo planejamento atual, o mês deve fechar em R\$\s*363,70.*R\$\s*64,70 acima da meta de R\$\s*299,00/))
  assert.ok(screen.getByText(/Já foram R\$\s*179,70.*R\$\s*184,00/))
  assert.equal(screen.queryByText(/Planejamento em dia/), null)
  assert.equal(screen.queryByText(/você já gastou.*acima/), null)
  assert.deepEqual(plano.resumo, resumoOriginal)
  unmount()
  vi.useRealTimers()
})

test.each([
  [29900, 11930, false],
  [29901, 11931, true]
])('Raio-X compara a projeção de %i centavos com o limite sem antecipar estouro', (previsto, restante, deveAlertar) => {
  const plano = criarPlano()
  plano.resumo = { planejadoCentavos: 29900, registradoCentavos: 17970, restanteCentavos: restante, previstoCentavos: previsto }
  const modal = { alert: vi.fn() }
  const { result } = renderHook(() => useDashboard({ ...criarProps({ mes: 9, ano: 2026 }, []), modal,
    temGaragem: true, categorias: [{ id: 'gas', nome: 'Gasolina', tipo: 'despesa', meta: 299 }], garagem: { planoMes: plano } }))
  result.current.abrirDetalhesCategoria('Gasolina', 179.70, 299, 'despesa')
  const { unmount } = render(modal.alert.mock.calls[0][0])
  if (deveAlertar) {
    assert.ok(screen.getByText(/R\$\s*0,01 acima da meta/))
    assert.equal(screen.queryByText(/Planejamento em dia/), null)
  } else {
    assert.ok(screen.getByText(/Planejamento em dia/))
    assert.equal(screen.queryByText(/acima da meta/), null)
  }
  unmount()
})

test('Raio-X de combustível alerta quando o gasto registrado ultrapassa o planejado', () => {
  const plano = criarPlano()
  plano.resumo = { planejadoCentavos: 2300, registradoCentavos: 2500, restanteCentavos: 0, previstoCentavos: 2500 }
  const modal = { alert: vi.fn() }
  const { result } = renderHook(() => useDashboard({ ...criarProps({ mes: 9, ano: 2026 }, []), modal,
    temGaragem: true, categorias: [{ id: 'gas', nome: 'Gasolina', tipo: 'despesa', meta: 23 }], garagem: { planoMes: plano } }))
  result.current.abrirDetalhesCategoria('Gasolina', 25, 23, 'despesa')
  const { unmount } = render(modal.alert.mock.calls[0][0])
  assert.ok(screen.getByText(/Atenção: você já gastou R\$\s*25,00/))
  unmount()
})

test('Raio-X de combustível confirma quando todos os abastecimentos planejados foram registrados', () => {
  const plano = criarPlano()
  plano.resumo = { planejadoCentavos: 2300, registradoCentavos: 2300, restanteCentavos: 0, previstoCentavos: 2300 }
  const modal = { alert: vi.fn() }
  const { result } = renderHook(() => useDashboard({ ...criarProps({ mes: 9, ano: 2026 }, []), modal,
    temGaragem: true, categorias: [{ id: 'gas', nome: 'Gasolina', tipo: 'despesa', meta: 23 }], garagem: { planoMes: plano } }))
  result.current.abrirDetalhesCategoria('Gasolina', 23, 23, 'despesa')
  const { unmount } = render(modal.alert.mock.calls[0][0])
  assert.ok(screen.getByText(/Planejamento concluído: os abastecimentos previstos/))
  unmount()
})

const transacoes = [
  {
    id: 'renda-julho', descricao: 'Renda julho', tipo: 'renda', categoria: 'Renda', valorParcela: 1000,
    status: 'pago', mesReferencia: 7, anoReferencia: 2026,
  },
  {
    id: 'split-agosto', descricao: 'Split agosto', tipo: 'despesa', categoria: 'Alimentação', valorParcela: 500,
    status: 'pago', mesReferencia: 8, anoReferencia: 2026,
    isThirdParty: true, thirdPartyValue: 416.45, terceiro_recebido: true,
  },
]

function criarProps(dataVis, lista = transacoes, saldoConciliado = null, saldoCaixaCanonico = null) {
  return {
    transacoes: lista,
    transacoesMes: lista.filter(t => t.mesReferencia === dataVis.mes && t.anoReferencia === dataVis.ano),
    setTransacoes: vi.fn(),
    categorias: [],
    dataVis,
    setDataVis: vi.fn(),
    modal: { alert: vi.fn() },
    API: 'https://api.test',
    getHeaders: () => ({}),
    garagem: null,
    cartoes: [],
    showToast: vi.fn(),
    rendasFixas: [],
    contasFixas: [],
    dividas: [],
    saldoConciliado,
    saldoCaixaCanonico,
  }
}

test('saldo de um mês vira saldo anterior idêntico no mês seguinte após split já reembolsado', () => {
  const agosto = { mes: 8, ano: 2026 }
  const { result, rerender } = renderHook(({ dataVis }) => useDashboard(criarProps(dataVis)), {
    initialProps: { dataVis: agosto },
  })

  // R$ 1.000,00 recebidos em julho - R$ 83,55 da própria parte no split de agosto.
  assert.equal(result.current.saldoAtual, 916.45)

  rerender({ dataVis: { mes: 9, ano: 2026 } })

  assert.equal(result.current.saldoMesAnterior, 916.45)
  assert.equal(result.current.saldoAtual, 916.45)
})

test('ignora saldo canônico de agosto ao renderizar setembro e mantém a despesa paga no líquido', () => {
  const lista = [{
    id: 'combustivel-setembro', descricao: 'Combustível', tipo: 'despesa', categoria: 'Gasolina', valorParcela: 21.63,
    status: 'pago', dataCompra: '2026-09-02', data_pagamento: '2026-09-02', mesReferencia: 9, anoReferencia: 2026,
  }]
  const marco = { valor: 43.90, data: '2026-08-31' }
  const respostaAntiga = { ate: '2026-08-31', valor: 43.90 }
  const { result } = renderHook(() => useDashboard(criarProps({ mes: 9, ano: 2026 }, lista, marco, respostaAntiga)))

  assert.equal(result.current.saldoAtual, 22.27)
})

test('saldo conciliado inicia setembro pelo fechamento real de agosto e usa a data do pagamento', () => {
  const lista = [
    {
      id: 'combustivel-setembro', descricao: 'Combustível', tipo: 'despesa', categoria: 'Gasolina', valorParcela: 21.63,
      status: 'pago', dataCompra: '2026-09-02', data_pagamento: '2026-09-02', mesReferencia: 9, anoReferencia: 2026,
    },
    {
      id: 'fatura-agosto-paga-setembro', descricao: 'Fatura de agosto', tipo: 'despesa', categoria: 'Alimentação', valorParcela: 100,
      status: 'pago', dataCompra: '2026-08-20', data_pagamento: '2026-09-03', mesReferencia: 8, anoReferencia: 2026,
    },
  ]
  const saldoConciliado = { valor: 43.90, data: '2026-08-31' }
  const { result, rerender } = renderHook(({ dataVis }) => useDashboard(criarProps(dataVis, lista, saldoConciliado)), {
    initialProps: { dataVis: { mes: 8, ano: 2026 } },
  })

  assert.equal(result.current.saldoAtual, 43.90)

  rerender({ dataVis: { mes: 9, ano: 2026 } })

  assert.equal(result.current.saldoMesAnterior, 43.90)
  assert.equal(result.current.saldoAtual, -77.73)
})

test('prévia futura usa somente compromissos e rendas da competência, sem saldo acumulado', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-09-22T12:00:00'))
  const modal = { alert: vi.fn() }
  const lista = [
    { id: 'saldo-antigo', descricao: 'Saldo de setembro', tipo: 'renda', categoria: 'Renda', valorParcela: 9999, status: 'pago', mesReferencia: 9, anoReferencia: 2026 },
    { id: 'renda-manual', descricao: 'Freela de outubro', tipo: 'renda', categoria: 'Renda', valorParcela: 1000, status: 'pendente', mesReferencia: 10, anoReferencia: 2026 },
    { id: 'fixa_luz_10_2026', descricao: 'Luz', tipo: 'despesa', categoria: 'Contas Fixas', valorParcela: 300, status: 'pendente', formaPagamento: 'pix', mesReferencia: 10, anoReferencia: 2026 },
    { id: 'mercado', descricao: 'Mercado', tipo: 'despesa', categoria: 'Alimentação', valorParcela: 100, status: 'pendente', formaPagamento: 'pix', mesReferencia: 10, anoReferencia: 2026 },
    { id: 'cartao', descricao: 'Compra no cartão', tipo: 'despesa', categoria: 'Alimentação', valorParcela: 200, status: 'pendente', formaPagamento: 'credito_card', mesReferencia: 10, anoReferencia: 2026, isThirdParty: true, participantes: [{ id: 'ana', nome: 'Ana', valorParcela: 80 }, { id: 'bia', nome: 'Bia', valorParcela: 20 }] },
    { id: 'pago-antes', descricao: 'Já pago', tipo: 'despesa', categoria: 'Alimentação', valorParcela: 900, status: 'pago', formaPagamento: 'pix', mesReferencia: 10, anoReferencia: 2026 }
  ]
  const { result } = renderHook(() => useDashboard({
    ...criarProps({ mes: 10, ano: 2026 }, lista), modal,
    cartoes: [{ id: 'card', nome: 'Nubank', melhorDia: 20 }],
    rendasFixas: [{ id: 'salario', nome: 'Salário fixo', valorPadrao: 500 }],
    contasFixas: [
      { id: 'luz', nome: 'Luz', valorPadrao: 300, vencimento: 10, forma_pagamento: 'pix' },
      { id: 'internet', nome: 'Internet', valorPadrao: 400, vencimento: 25, forma_pagamento: 'credito_card' }
    ],
    dividas: [{ id: 'emprestimo', descricao: 'Empréstimo', valor_parcela: 150, qtd_parcelas: 3, parcelas_pagas_iniciais: 0, mes_primeira_parcela: 10, ano_primeira_parcela: 2026, dia_vencimento: 10, forma_pagamento: 'pix' }],
    categorias: [{ id: 'alimentacao', nome: 'Alimentação', meta: 1100, tipo: 'despesa' }, { id: 'viagem', nome: 'Viagem', meta: 80, tipo: 'despesa' }]
  }))

  assert.equal(result.current.isMesFuturo, true)
  assert.deepEqual(result.current.previaCompetenciaFutura, {
    rendas: 1500,
    gastos: 550,
    faturas: 500,
    reservaMetas: 80,
    resultado: 370,
    detalhes: {
      rendas: [
        { id: 'renda-manual', descricao: 'Freela de outubro', origem: 'Lançamento', valor: 1000 },
        { id: 'renda_salario_10_2026', descricao: 'Salário fixo', origem: 'Renda fixa', valor: 500 }
      ],
      gastos: [
        { id: 'fixa_luz_10_2026', descricao: 'Luz', origem: 'Lançamento', valor: 300 },
        { id: 'mercado', descricao: 'Mercado', origem: 'Lançamento', valor: 100 },
        { id: 'divlanc_emprestimo_10_2026', descricao: 'Empréstimo', origem: 'Parcela de dívida', valor: 150 }
      ],
      faturas: [
        { id: 'cartao', descricao: 'Compra no cartão', origem: 'Lançamento no cartão', valor: 100, valorFatura: 200, cartao: 'Nubank', terceiros: [{ nome: 'Ana', valor: 80 }, { nome: 'Bia', valor: 20 }] },
        { id: 'fixa_internet_10_2026', descricao: 'Internet', origem: 'Conta fixa', valor: 400, valorFatura: 400, cartao: 'Nubank', terceiros: [], dataPrevista: '2026-09-25', contaSemLancamento: true }
      ],
      metas: [
        { id: 'meta_alimentacao', descricao: 'Alimentação', origem: 'Reserva adicional até o orçamento', orcamento: 1100, jaLancado: 1100, previsto: 1100, valor: 0 },
        { id: 'meta_viagem', descricao: 'Viagem', origem: 'Reserva adicional até o orçamento', orcamento: 80, jaLancado: 0, previsto: 80, valor: 80 }
      ]
    },
    faturasPorCartao: [{
      id: 'card', nome: 'Nubank', pessoal: 500,
      terceiros: [{ nome: 'Ana', valor: 80 }, { nome: 'Bia', valor: 20 }],
      itens: [
        { id: 'cartao', descricao: 'Compra no cartão', origem: 'Lançamento no cartão', valor: 100, valorFatura: 200, cartao: 'Nubank', terceiros: [{ nome: 'Ana', valor: 80 }, { nome: 'Bia', valor: 20 }] },
        { id: 'fixa_internet_10_2026', descricao: 'Internet', origem: 'Conta fixa', valor: 400, valorFatura: 400, cartao: 'Nubank', terceiros: [], dataPrevista: '2026-09-25', contaSemLancamento: true }
      ]
    }]
  })

  result.current.abrirResumoCard('previa_faturas')
  render(modal.alert.mock.calls[0][0])
  assert.ok(screen.getByText('Total da fatura'))
  assert.ok(screen.getByText('Sua parte no Resultado previsto'))
  assert.ok(screen.getByText('Ana'))
  assert.ok(screen.getByText('Bia'))
  fireEvent.click(screen.getByTitle('Clique para ver os lançamentos'))
  assert.ok(screen.getByText('Lançamento no cartão: Compra no cartão'))
  assert.ok(screen.getByText('Internet'))
  assert.ok(screen.getByText('25/09/2026'))
  vi.useRealTimers()
})

test('conta de dezembro aparece antes do fechamento na fatura de janeiro sem duplicar a parte pessoal', () => {
  vi.useFakeTimers()
  try {
    vi.setSystemTime(new Date('2026-12-08T02:59:59Z'))
    const modal = { alert: vi.fn() }
    const competencia = { mes: 1, ano: 2027 }
    const lista = [
      { id: 'compra', descricao: 'Compra', tipo: 'despesa', valorParcela: 800, status: 'pendente',
        formaPagamento: 'credito_card', mesReferencia: 1, anoReferencia: 2027,
        participantes: [{ nome: 'Ana', valorParcela: 100, recebido: true }] },
      { id: 'fixa_stream_1_2027', descricao: 'Assinatura', tipo: 'despesa', valorParcela: 50, status: 'pendente',
        formaPagamento: 'credito_card', dataCompra: '2027-01-08', mesReferencia: 1, anoReferencia: 2027,
        participantes: [{ nome: 'Ana', valorParcela: 10 }] }
    ]
    const { result } = renderHook(() => useDashboard({
      ...criarProps(competencia, lista), modal,
      cartoes: [{ id: 'card', nome: 'Nubank', melhorDia: 8 }],
      contasFixas: [{ id: 'stream', nome: 'Assinatura', vencimento: 8, valorPadrao: 50, forma_pagamento: 'credito_card' }]
    }))
    assert.equal(result.current.previaCompetenciaFutura.faturas, 740)
    assert.equal(result.current.previaCompetenciaFutura.resultado, -740)
    assert.deepEqual(result.current.previaCompetenciaFutura.faturasPorCartao[0].terceiros, [{ nome: 'Ana', valor: 110 }])

    result.current.abrirResumoCard('previa_faturas')
    const primeiro = render(modal.alert.mock.lastCall[0])
    assert.match(screen.getByText('Total da fatura').parentElement.textContent, /800,00/)
    assert.match(screen.getByText('Total previsto da fatura').parentElement.textContent, /850,00/)
    assert.ok(screen.getByText('08/12/2026'))
    primeiro.unmount()

    vi.setSystemTime(new Date('2026-12-08T03:00:00Z'))
    result.current.abrirResumoCard('previa_faturas')
    const segundo = render(modal.alert.mock.lastCall[0])
    assert.match(screen.getByText('Total da fatura').parentElement.textContent, /850,00/)
    assert.match(screen.getByText('Total previsto da fatura').parentElement.textContent, /850,00/)
    assert.ok(screen.getByText('Nenhuma cobrança prevista.'))
    assert.equal(result.current.previaCompetenciaFutura.resultado, -740)
    segundo.unmount()
  } finally {
    vi.useRealTimers()
  }
})

test('mês atual mantém os indicadores atuais e não cria prévia futura', () => {
  const { result } = renderHook(() => useDashboard(criarProps({ mes: 9, ano: 2026 }, [])))
  assert.equal(result.current.isMesFuturo, false)
  assert.equal(result.current.previaCompetenciaFutura, null)
})

test('detalhamento do fluxo mostra a fatura e apenas os gastos pessoais do cartão', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-09-22T12:00:00'))
  const modal = { alert: vi.fn() }
  const lista = [
    { id: 'mercado', descricao: 'Mercado', tipo: 'despesa', valorParcela: 200, status: 'pendente', formaPagamento: 'credito_nubank', mesReferencia: 10, anoReferencia: 2026 },
    { id: 'restaurante', descricao: 'Restaurante', tipo: 'despesa', valorParcela: 100, status: 'pendente', formaPagamento: 'credito_nubank', mesReferencia: 10, anoReferencia: 2026, participantes: [{ nome: 'Ana', valorParcela: 70 }] }
  ]
  const { result } = renderHook(() => useDashboard({
    ...criarProps({ mes: 9, ano: 2026 }, lista),
    modal,
    cartoes: [{ id: 'nubank', nome: 'Nubank' }]
  }))

  const outubro = result.current.fluxoProjetado[0]
  assert.equal(outubro.faturasCartao, 230)
  assert.equal(outubro.terceirosExcluidos, 70)
  result.current.abrirDetalheMesProjetado(outubro)
  const { unmount } = render(modal.alert.mock.calls[0][0])

  assert.ok(screen.getByText('Faturas pessoais de cartão'))
  assert.ok(screen.getByText('Faturas de cartão'))
  assert.ok(screen.getByText('Sua parte considerada'))
  assert.ok(screen.getByText('Terceiros excluídos'))
  assert.ok(screen.getByText('Gastos pessoais no cartão'))
  assert.ok(screen.getByText('Mercado'))
  assert.ok(screen.getByText('Restaurante'))
  unmount()
  vi.useRealTimers()
})

test('prévia de novembro reserva o orçamento restante sem importar outubro nem duplicar lançamentos', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-10-07T12:00:00'))
  const modal = { alert: vi.fn() }
  const lista = [
    { id: 'corte-outubro', descricao: 'Corte', tipo: 'despesa', categoria: 'Corte de Cabelo', valorParcela: 35, status: 'pago', mesReferencia: 10, anoReferencia: 2026 },
    { id: 'fixa-outubro', descricao: 'Manutenção fixa', tipo: 'despesa', categoria: 'Manutenção Fixa da Moto', valorParcela: 73.78, status: 'pendente', mesReferencia: 10, anoReferencia: 2026 },
    { id: 'sonho-outubro', descricao: 'Sonho', tipo: 'investimento', categoria: 'Sonho', valorParcela: 600, status: 'pago', mesReferencia: 10, anoReferencia: 2026 },
    { id: 'gasolina-novembro', descricao: 'Abastecimento', tipo: 'despesa', categoria: 'Gasolina', valorParcela: 26.50, status: 'pendente', formaPagamento: 'pix', mesReferencia: 11, anoReferencia: 2026 },
    { id: 'moto-novembro', descricao: 'Reparo da moto', tipo: 'despesa', categoria: 'Manutenção da moto', valorParcela: 354.12, status: 'pendente', formaPagamento: 'credito_card', mesReferencia: 11, anoReferencia: 2026 },
    { id: 'outros-gastos', descricao: 'Outros gastos', tipo: 'despesa', categoria: 'Contas Fixas', valorParcela: 654.19, status: 'pendente', formaPagamento: 'pix', mesReferencia: 11, anoReferencia: 2026 },
    { id: 'outras-faturas', descricao: 'Outras faturas', tipo: 'despesa', categoria: 'Contas Fixas', valorParcela: 446.05, status: 'pendente', formaPagamento: 'credito_card', mesReferencia: 11, anoReferencia: 2026 },
    { id: 'renda', descricao: 'Renda', tipo: 'renda', valorParcela: 2518.74, status: 'pendente', mesReferencia: 11, anoReferencia: 2026 }
  ]
  const categorias = [
    { id: 'corte', nome: 'Corte de Cabelo', meta: 70, tipo: 'despesa' },
    { id: 'gasolina', nome: 'Gasolina', meta: 253, tipo: 'despesa' },
    { id: 'sonho', nome: 'Sonho', meta: 600, tipo: 'investimento' },
    { id: 'fixa-moto', nome: 'Manutenção Fixa da Moto', meta: 80, tipo: 'despesa' },
    { id: 'moto', nome: 'Manutenção da moto', meta: 100, tipo: 'despesa' }
  ]
  const { result, rerender } = renderHook(({ dataVis }) => useDashboard({ ...criarProps(dataVis, lista), categorias, modal }), {
    initialProps: { dataVis: { mes: 11, ano: 2026 } }
  })

  assert.equal(result.current.gCat.Gasolina, 26.50)
  assert.equal(result.current.gCat.Sonho, 0)
  assert.equal(result.current.gCat['Manutenção Fixa da Moto'], 0)
  assert.equal(result.current.gCat['Manutenção da moto'], 354.12)
  assert.equal(result.current.previaCompetenciaFutura.gastos, 680.69)
  assert.equal(result.current.previaCompetenciaFutura.faturas, 800.17)
  assert.equal(result.current.previaCompetenciaFutura.reservaMetas, 976.50)
  assert.equal(result.current.previaCompetenciaFutura.resultado, 61.38)
  assert.deepEqual(result.current.previaCompetenciaFutura.detalhes.metas.map(item => [item.descricao, item.jaLancado, item.previsto, item.valor]), [
    ['Corte de Cabelo', 0, 70, 70],
    ['Gasolina', 26.50, 253, 226.50],
    ['Sonho', 0, 600, 600],
    ['Manutenção Fixa da Moto', 0, 80, 80],
    ['Manutenção da moto', 354.12, 354.12, 0]
  ])
  result.current.abrirResumoCard('previa_metas')
  const { unmount } = render(modal.alert.mock.calls[0][0])
  assert.ok(screen.getByText(/Reserva adicional = orçamento do mês/))
  fireEvent.click(screen.getByTitle('Clique para ver os lançamentos'))
  assert.ok(screen.getByText('Reserva adicional até o orçamento: Gasolina'))
  assert.ok(screen.getByText(/Orçamento: R\$\s*253,00.*Já lançado.*26,50.*Total previsto.*253,00/))
  assert.ok(screen.getByText(/Orçamento: R\$\s*100,00.*Já lançado.*354,12.*Total previsto.*354,12/))
  unmount()
  result.current.abrirDetalhesCategoria('Gasolina', 26.50, 253, 'despesa')
  const raioX = render(modal.alert.mock.calls[1][0])
  assert.ok(screen.getByText(/Reserva adicional: R\$\s*226,50.*Total previsto da categoria: R\$\s*253,00/))
  raioX.unmount()

  vi.setSystemTime(new Date('2026-11-01T12:00:00'))
  rerender({ dataVis: { mes: 11, ano: 2026 } })
  assert.equal(result.current.isMesFuturo, false)
  assert.equal(result.current.previaCompetenciaFutura, null)
  assert.equal(result.current.gCat.Gasolina, 26.50)
  assert.equal(result.current.gCat.Sonho, 0)
  assert.equal(result.current.gCat['Manutenção Fixa da Moto'], 0)
  assert.equal(result.current.gCat['Manutenção da moto'], 354.12)
  vi.useRealTimers()
})

test.each([
  ['abaixo', [{ tipo: 'despesa', valorParcela: 26.50 }], 26.50, 73.50, 26.50],
  ['igual', [{ tipo: 'despesa', valorParcela: 100 }], 100, 0, 100],
  ['acima', [{ tipo: 'despesa', valorParcela: 354.12 }], 354.12, 0, 354.12],
  ['dividido', [{ tipo: 'despesa', valorParcela: 120, participantes: [{ nome: 'Ana', valorParcela: 80 }] }], 40, 60, 40],
  ['só terceiro', [{ tipo: 'despesa', valorParcela: 120, isThirdParty: true }], 0, 100, 0],
  ['reembolso', [{ tipo: 'despesa', valorParcela: 80 }, { tipo: 'reembolso', valorParcela: 30 }], 50, 50, 50],
  ['crédito líquido', [{ tipo: 'reembolso', valorParcela: 20 }], -20, 120, -20],
  ['investimento', [{ tipo: 'investimento', valorParcela: 30 }], 30, 70, 30],
  ['já pago', [{ tipo: 'despesa', valorParcela: 30, status: 'pago' }], 30, 70, 0]
])('reserva futura considera somente a fração pessoal: %s', (_, movimentos, jaLancado, reserva, compromisso) => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-07T12:00:00'))
  const lista = movimentos.map((item, id) => ({
    id, descricao: `Movimento ${id}`, categoria: 'Meta', formaPagamento: 'credito_card', status: 'pendente',
    mesReferencia: 1, anoReferencia: 2027, ...item
  }))
  const { result } = renderHook(() => useDashboard({
    ...criarProps({ mes: 1, ano: 2027 }, lista),
    categorias: [{ id: 'meta', nome: 'Meta', meta: 100, tipo: 'despesa' }]
  }))
  const previa = result.current.previaCompetenciaFutura
  assert.equal(previa.detalhes.metas[0].jaLancado, jaLancado)
  assert.equal(previa.reservaMetas, reserva)
  assert.equal(previa.gastos + previa.faturas, compromisso)
  assert.equal(previa.resultado, -(compromisso + reserva))
  vi.useRealTimers()
})

test.each([0, 25300])('prévia futura respeita o orçamento canônico de combustível: %i centavos', (planejado) => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-10-07T12:00:00'))
  const plano = criarPlano('2026-11')
  plano.resumo = { planejadoCentavos: planejado, registradoCentavos: 2650, restanteCentavos: 0, previstoCentavos: 2650 }
  const lista = [{ id: 'gasolina', descricao: 'Abastecimento', categoria: 'Gasolina', tipo: 'despesa',
    valorParcela: 26.50, status: 'pendente', formaPagamento: 'pix', mesReferencia: 11, anoReferencia: 2026 }]
  const { result } = renderHook(() => useDashboard({
    ...criarProps({ mes: 11, ano: 2026 }, lista), temGaragem: true,
    categorias: [{ id: 'gas', nome: 'Gasolina', tipo: 'despesa', meta: 299 }], garagem: { planoMes: plano }
  }))
  assert.equal(result.current.categoriasDinamicas[0].meta, planejado / 100)
  assert.equal(result.current.previaCompetenciaFutura.reservaMetas, planejado ? 226.50 : 0)
  assert.equal(result.current.previaCompetenciaFutura.resultado, planejado ? -253 : -26.50)
  vi.useRealTimers()
})

test('abre o Raio-X de uma categoria estratégica sem progresso', () => {
  const modal = { alert: vi.fn() }
  const { result } = renderHook(() => useDashboard({
    ...criarProps({ mes: 9, ano: 2026 }, []),
    modal,
  }))

  result.current.abrirDetalhesCategoria('Corte de Cabelo', 0, 70, 'despesa')

  assert.equal(modal.alert.mock.calls.length, 1)
  assert.equal(modal.alert.mock.calls[0][1], 'Raio-X: Corte de Cabelo')
  render(modal.alert.mock.calls[0][0])
  assert.equal(screen.getAllByText('Nenhuma despesa na competência').length, 3)
  assert.ok(screen.getByText('Nenhum lançamento nesta categoria no período.'))
})

test('exibe os lançamentos da categoria no Raio-X', () => {
  const modal = { alert: vi.fn() }
  const lista = [
    {
      id: 'corte-antigo', descricao: 'Corte simples', tipo: 'despesa', categoria: 'Corte de Cabelo', valorParcela: 30,
      status: 'pago', dataCompra: '2026-09-05', mesReferencia: 9, anoReferencia: 2026,
    },
    {
      id: 'corte-recente', descricao: 'Barbearia completa', tipo: 'despesa', categoria: 'Corte de Cabelo', valorParcela: 40,
      status: 'pendente', dataCompra: '2026-09-15', mesReferencia: 9, anoReferencia: 2026,
    },
  ]
  const { result } = renderHook(() => useDashboard({
    ...criarProps({ mes: 9, ano: 2026 }, lista),
    modal,
  }))

  result.current.abrirDetalhesCategoria('Corte de Cabelo', 70, 70, 'despesa')

  render(modal.alert.mock.calls[0][0])
  assert.ok(screen.getByText('Lançamentos desta categoria'))
  assert.ok(screen.getByText('Barbearia completa'))
  assert.ok(screen.getByText('Corte simples'))
  assert.ok(screen.getByText('2 lançamentos'))
})

function renderizarRaioXDeAlimentacao(movimentos) {
  const categoria = { id: 'alimentacao', nome: 'Alimentação', meta: 200, tipo: 'despesa' }
  const lista = movimentos.map((movimento, id) => ({
    id: String(id), categoria: categoria.nome, formaPagamento: 'pix', status: 'pago',
    dataCompra: '2026-09-15', mesReferencia: 9, anoReferencia: 2026, ...movimento
  }))
  const props = criarProps({ mes: 9, ano: 2026 }, lista)
  const { result } = renderHook(() => useDashboard({ ...props, categorias: [categoria] }))
  const gastoLiquido = result.current.gCat[categoria.nome]
  result.current.abrirDetalhesCategoria(categoria.nome, gastoLiquido, categoria.meta, categoria.tipo, categoria.id)
  render(props.modal.alert.mock.lastCall[0])
  return gastoLiquido
}

test('Raio-X distingue o reembolso do gasto pessoal usado nos indicadores', () => {
  const gastoLiquido = renderizarRaioXDeAlimentacao([
    {
      descricao: 'Compra dividida', tipo: 'despesa', valorParcela: 160,
      participantes: [{ nome: 'Ana', valorParcela: 60 }]
    },
    { descricao: 'Compra pessoal', tipo: 'despesa', valorParcela: 60 },
    { descricao: 'Ajuste da loja', tipo: 'reembolso', valorParcela: 40 },
    { descricao: 'Compra de outubro', tipo: 'despesa', valorParcela: 400, mesReferencia: 10 }
  ])

  assert.equal(gastoLiquido, 120)
  const total = within(screen.getByText('Seu Total Atual vs Meta').parentElement)
  assert.ok(total.getByText(/^R\$\s*120,00/))
  const media = within(screen.getByText('Média do Seu Gasto').parentElement)
  assert.ok(media.getByText(/^R\$\s*80,00$/))
  assert.ok(media.getByText('em 2 despesas'))
  assert.ok(within(screen.getByText('Maior Gasto (Seu)').parentElement).getByText(/^R\$\s*100,00$/))
  assert.ok(within(screen.getByText('Menor Gasto (Seu)').parentElement).getByText(/^R\$\s*60,00$/))
  const reembolso = within(screen.getByText('Ajuste da loja').parentElement.parentElement)
  assert.ok(reembolso.getByText(/^−R\$\s*40,00$/))
  assert.ok(reembolso.getByText(/Reembolso · Pago$/))
  assert.ok(screen.getByText('3 lançamentos'))
  assert.equal(screen.queryByText('Compra de outubro'), null)
})

test('Raio-X mantém a lista e deixa os indicadores vazios quando há só reembolsos', () => {
  const gastoLiquido = renderizarRaioXDeAlimentacao([
    { descricao: 'Ajuste do fornecedor', tipo: 'reembolso', valorParcela: 101.31, status: 'pendente' }
  ])

  assert.equal(gastoLiquido, -101.31)
  assert.equal(screen.getAllByText('Nenhuma despesa na competência').length, 3)
  const reembolso = within(screen.getByText('Ajuste do fornecedor').parentElement.parentElement)
  assert.ok(reembolso.getByText(/^−R\$\s*101,31$/))
  assert.ok(reembolso.getByText(/Reembolso · Pendente$/))
  assert.ok(screen.getByText('1 lançamento'))
})

test('importação na virada usa um único POST, informa a falha e permite reenviar a mesma seleção', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-01T03:00:00Z'))
  const atualizar = vi.fn()
    .mockResolvedValueOnce({ ok: false, json: async () => ({ message: 'Pendência alterada.' }) })
    .mockResolvedValueOnce({ ok: true })
    .mockResolvedValueOnce({ ok: true, json: async () => [{ id: 'pix', descricao: 'Importado' }] })
  vi.stubGlobal('fetch', atualizar)
  try {
    const dados = [
      { id: 'pix', descricao: 'Empréstimo pra João', status: 'pendente', valorParcela: 100, mesReferencia: 12, anoReferencia: 2026 },
      { id: 'cartao', descricao: 'Compartilhada', status: 'pago', formaPagamento: 'credito_1', valorParcela: 100,
        mesReferencia: 12, anoReferencia: 2026, participantes: [
          { id: 'bia', nome: 'Bia', valorParcela: 25, recebido: false },
          { id: 'ana', nome: 'Ana', valorParcela: 30, recebido: true },
        ] },
      { id: 'paga', descricao: 'Dívida própria paga', status: 'pago', grupo_id: 'divida_propria',
        valorParcela: 1041.50, mesReferencia: 10, anoReferencia: 2026 },
      { id: 'vigente', descricao: 'Parcela do mês vigente', status: 'pendente', grupo_id: 'divida_propria',
        valorParcela: 1041.50, mesReferencia: 1, anoReferencia: 2027 },
      { id: 'transferido', descricao: 'Importação antiga', status: 'transferido', valorParcela: 100, mesReferencia: 12, anoReferencia: 2026 },
    ]
    const props = criarProps({ mes: 12, ano: 2026 }, dados, { data: '2026-12-01', valor: 100 })
    props.modal.close = vi.fn()
    const { result } = renderHook(() => useDashboard(props))
    const abrirEImportar = () => {
      result.current.abrirModalPendencias()
      const tela = render(props.modal.alert.mock.lastCall[0])
      assert.equal(screen.queryByText('Importação antiga'), null)
      assert.equal(screen.queryByText('Dívida própria paga'), null)
      assert.equal(screen.queryByText('Parcela do mês vigente'), null)
      const compartilhada = within(screen.getByText('Compartilhada').closest('li'))
      assert.ok(compartilhada.getByText('A receber de terceiros'))
      assert.ok(compartilhada.getByText('Pagamento no Extrato: pago'))
      assert.ok(compartilhada.getByText(/^R\$\s*25,00$/))
      assert.ok(screen.getByText('Pagamento pendente'))
      fireEvent.click(screen.getByRole('button', { name: 'Importar' }))
      tela.unmount()
    }
    abrirEImportar()
    await waitFor(() => assert.deepEqual(props.showToast.mock.lastCall, ['Pendência alterada.', 'error']))
    assert.equal(atualizar.mock.calls.length, 1)
    assert.equal(props.setTransacoes.mock.calls.length, 0)
    abrirEImportar()
    await waitFor(() => assert.deepEqual(props.setDataVis.mock.lastCall, [{ mes: 1, ano: 2027 }]))
    assert.deepEqual(atualizar.mock.calls[0], atualizar.mock.calls[1])
    assert.equal(atualizar.mock.calls[0][0], 'https://api.test/transacoes/importar-pendencias')
    assert.deepEqual(JSON.parse(atualizar.mock.calls[0][1].body), { ids: ['pix', 'cartao'], mesReferencia: 1, anoReferencia: 2027 })
    const consulta = new URL(atualizar.mock.calls[2][0])
    assert.equal(consulta.searchParams.get('desdeCaixa'), '2026-12-01')
    const atualizarLista = props.setTransacoes.mock.lastCall[0]
    const loteLocal = { id: 'lote-local', _pendingSync: true }
    assert.deepEqual(atualizarLista([{ id: 'pix', _pendingSync: true }, loteLocal ]),
      [{ id: 'pix', descricao: 'Importado' }, loteLocal])
  } finally {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  }
})
