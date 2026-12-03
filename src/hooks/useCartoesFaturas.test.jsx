import { render, renderHook, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { useCartoesFaturas } from './useCartoesFaturas'
import { Modal } from '../components/Modal'
import { Cobrancas } from '../components/Cobrancas'

const criarProps = (transacoesMes) => ({
  transacoesMes,
  cartoes: [{ id: 'card_com_id', nome: 'Meu cartão' }],
  dataVis: { mes: 10, ano: 2026 },
  setTransacoes: vi.fn(), API: 'https://api.test', getHeaders: () => ({}),
  modal: { setConfig: vi.fn(), close: vi.fn() }, showToast: vi.fn(),
})
const compra = (campos = {}) => ({
  id: 'compra', valorParcela: 100, tipo: 'despesa', status: 'pendente',
  formaPagamento: 'credito_card_com_id', ...campos,
})

test('fatura usa todos os participantes, preserva rateio após recebimento e esclarece pendências', () => {
  const participantes = [
    { id: 'ana', nome: 'Ana', valorParcela: 30, recebido: true },
    { id: 'bia', nome: 'Bia', valorParcela: 20, recebido: false },
  ]
  const props = criarProps([compra({
    participantes, isThirdParty: true, thirdPartyName: 'Legado ignorado', thirdPartyValue: 99,
  })])
  const { result, rerender } = renderHook(({ lista }) => useCartoesFaturas({ ...props, transacoesMes: lista }), {
    initialProps: { lista: props.transacoesMes },
  })
  result.current.verFaturasPorCartao()
  const config = props.modal.setConfig.mock.calls[0][0]
  expect(config.itens).toMatchObject([{
    id: 'card_com_id', nome: 'Meu cartão', total: 100, pago: 0, pendente: 100, gastoPessoal: 50,
    listaTerceiros: [{ nome: 'Ana', valor: 30 }, { nome: 'Bia', valor: 20 }],
  }])

  rerender({ lista: [compra({ participantes: participantes.map(p => ({ ...p, recebido: true })) })] })
  result.current.verFaturasPorCartao()
  expect(props.modal.setConfig.mock.calls[1][0].itens).toEqual(config.itens)

  const { unmount } = render(<Modal config={config} onClose={props.modal.close} />)
  expect(screen.getByText('Ana')).toBeTruthy()
  expect(screen.getByText('Bia')).toBeTruthy()
  expect(screen.queryByText('Legado ignorado')).toBeNull()
  expect(screen.getByText(/incluindo valores já recebidos/)).toBeTruthy()
  expect(screen.getByText(/Consulte A Receber para ver as pendências/)).toBeTruthy()
  unmount()
})

test('estorno abate a fatura e as partes dos participantes em centavos por cartão', () => {
  const props = criarProps([
    compra({ status: 'pago', valorParcela: '100.03', participantes: [
      { nome: ' Ana ', valorParcela: '30.01' }, { nome: 'Bia', valorParcela: '20.02' },
    ] }),
    compra({ id: 'estorno', tipo: 'reembolso', status: 'pago', valorParcela: '10.03', participantes: [
      { nome: 'Ana', valorParcela: '3.01' }, { nome: 'Bia', valorParcela: '2.02' },
    ] }),
    compra({ id: 'outra', valorParcela: 15 }),
    compra({ id: 'pix', formaPagamento: 'pix', valorParcela: 900 }),
  ])
  const { result } = renderHook(() => useCartoesFaturas(props))
  result.current.verFaturasPorCartao()
  expect(props.modal.setConfig.mock.calls[0][0].itens).toMatchObject([{
    nome: 'Meu cartão', total: 105, pago: 90, pendente: 15, gastoPessoal: 60,
    listaTerceiros: [{ nome: 'Ana', valor: 27 }, { nome: 'Bia', valor: 18 }],
  }])
})

test.each([true, false])('fatura atual na virada em Fortaleza, conta gerada: %s', gerada => {
  vi.useFakeTimers()
  try {
    vi.setSystemTime(new Date('2026-12-08T02:59:59Z'))
    const assinatura = { id: 'stream', nome: 'Assinatura', valorPadrao: 50, vencimento: 8, forma_pagamento: 'credito_card_com_id' }
    const transacoes = [compra({ valorParcela: 800 })]
    if (gerada) transacoes.push(compra({ id: 'fixa_stream_12_2026', descricao: 'Assinatura', valorParcela: 50, dataCompra: '2026-12-08' }))
    const props = {
      ...criarProps(transacoes), dataVis: { mes: 12, ano: 2026 }, contasFixas: [assinatura],
      cartoes: [{ id: 'card_com_id', nome: 'Meu cartão', melhorDia: 20 }]
    }
    const { result } = renderHook(() => useCartoesFaturas(props))
    const abrir = () => {
      result.current.verFaturasPorCartao()
      return props.modal.setConfig.mock.lastCall[0]
    }

    const dia7 = abrir()
    expect(dia7.itens[0]).toMatchObject({
      total: 800, totalPrevisto: 850,
      contasFixasALancar: [{ descricao: 'Assinatura', dataPrevista: '2026-12-08', valorFatura: 50 }]
    })
    const modalDia7 = render(<Modal config={dia7} onClose={props.modal.close} />)
    expect(screen.getByText('Total da fatura').parentElement.textContent).toMatch(/800,00/)
    expect(screen.getByText('Total previsto da fatura').parentElement.textContent).toMatch(/850,00/)
    expect(screen.getByText('08/12/2026')).toBeTruthy()
    expect(screen.getAllByText('Assinatura')).toHaveLength(1)
    modalDia7.unmount()

    vi.setSystemTime(new Date('2026-12-08T03:00:00Z'))
    const dia8 = abrir()
    expect(dia8.itens[0]).toMatchObject({ total: gerada ? 850 : 800, totalPrevisto: 850 })
    expect(dia8.itens[0].contasFixasALancar).toHaveLength(gerada ? 0 : 1)
  } finally {
    vi.useRealTimers()
  }
})

test.each([
  { thirdPartyValue: 40, gastoPessoal: 60, valorTerceiro: 40 },
  { thirdPartyValue: null, gastoPessoal: 0, valorTerceiro: 100 },
])('mantém terceiro único legado: $valorTerceiro na fatura', ({ thirdPartyValue, gastoPessoal, valorTerceiro }) => {
  const props = criarProps([compra({ participantes: [], isThirdParty: true, thirdPartyName: 'João', thirdPartyValue })])
  const { result } = renderHook(() => useCartoesFaturas(props))
  result.current.verFaturasPorCartao()
  expect(props.modal.setConfig.mock.calls[0][0].itens[0]).toMatchObject({
    total: 100, gastoPessoal, listaTerceiros: [{ nome: 'João', valor: valorTerceiro }],
  })
})

test('compra compartilhada aparece no cartão e A Receber inclui também o empréstimo PIX', () => {
  // Dados sintéticos baseados nos valores visíveis nos prints, sem consultas ou alterações na API.
  const lista = [
    compra({ id: 'tenis', valorParcela: 33, isThirdParty: true, thirdPartyName: 'João', thirdPartyValue: 33 }),
    compra({ id: 'revisao', valorParcela: 62.62, isThirdParty: true, thirdPartyName: 'João', thirdPartyValue: 62.62 }),
    compra({ id: 'medidor', valorParcela: 44.06, participantes: [
      { id: 'joao', nome: 'João', valorParcela: 28.60, recebido: false },
      { id: 'ninho', nome: 'Ninho', valorParcela: 15.46, recebido: false },
    ] }),
    compra({ id: 'remedio', valorParcela: 78.99, isThirdParty: true, thirdPartyName: 'Ninho', thirdPartyValue: 78.99 }),
    compra({ id: 'emprestimo', grupo_id: 'divida_joao', categoria: 'Dívidas e Empréstimos', formaPagamento: 'pix', valorParcela: 1041.50 }),
    compra({ id: 'moto', grupo_id: 'divida_moto', categoria: 'Dívidas e Empréstimos', formaPagamento: 'pix', valorParcela: 445.85 }),
    compra({ id: 'transferencia', grupo_id: 'divida_transferencia', categoria: 'Dívidas e Empréstimos', formaPagamento: 'pix', valorParcela: 115 }),
  ].map(t => ({ ...t, descricao: t.id, mesReferencia: 10, anoReferencia: 2026, dataCompra: '2026-10-01' }))
  const props = criarProps(lista)
  const { result } = renderHook(() => useCartoesFaturas(props))
  result.current.verFaturasPorCartao()
  expect(props.modal.setConfig.mock.calls[0][0].itens[0]).toMatchObject({
    total: 218.67, gastoPessoal: 0,
    listaTerceiros: [{ nome: 'João', valor: 124.22 }, { nome: 'Ninho', valor: 94.45 }],
  })
  const dividas = [
    { id: 'joao', nome_terceiro: 'João', valor_parcela: 1041.50 },
    { id: 'moto', nome_terceiro: 'Ninho', valor_parcela: 445.85 },
    { id: 'transferencia', nome_terceiro: 'Ninho', valor_parcela: 115 },
  ].map(d => ({ ...d, descricao: d.id, para_terceiros: true, qtd_parcelas: 1, forma_pagamento: 'pix' }))
  const { unmount } = render(<Cobrancas {...props} transacoes={lista} dividas={dividas}
    marcarRecebidoTerceiro={vi.fn()} chavePix="" />)
  expect(screen.getByRole('heading', { name: 'João' }).closest('.rounded-3xl').textContent).toContain('1.165,72')
  expect(screen.getByRole('heading', { name: 'Ninho' }).closest('.rounded-3xl').textContent).toContain('655,30')
  unmount()
})
