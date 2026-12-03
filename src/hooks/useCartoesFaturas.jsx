import { useCallback } from 'react';
import { ehPagamentoCredito, extrairCartaoId, resolverCartao } from '../utils/cartaoUtils';
import { hojeEmFortaleza, mapearContasFixasCartao } from '../utils/contasFixasCartao';

const nomesMeses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

// A API já entrega o rateio por parcela. Recebimento não altera a participação na fatura.
const obterParticipantes = (t) => Array.isArray(t.participantes) && t.participantes.length > 0
    ? t.participantes
    : (t.isThirdParty ? [{
        nome: t.thirdPartyName || 'Terceiro',
        valorParcela: t.thirdPartyValue !== null && t.thirdPartyValue !== undefined
            ? t.thirdPartyValue : t.valorParcela
    }] : []);
const emCentavos = (valor) => Math.round((Number(valor) || 0) * 100);

/**
 * @file src/hooks/useCartoesFaturas.jsx
 * @description Hook Customizado para Gestão de Faturas de Cartão de Crédito.
 * Suporta abates de estornos (reembolsos) e o novo modelo de Split (divisão fracionada com terceiros).
 */
export function useCartoesFaturas({ setTransacoes, transacoesMes, cartoes, contasFixas = [], dataVis, API, getHeaders, modal, showToast }) {

    const pagarFaturaCartao = useCallback(async (cartaoId) => {
        const cartao = cartoes.find(c => String(c.id) === String(cartaoId));
        if (!cartao) return;

        const confirmacao = await modal.confirm(`Deseja marcar TODOS os lançamentos pendentes na fatura do "${cartao.nome}" como PAGO?`, '💳 Pagar Fatura');
        if (!confirmacao) return;

        try {
            const resposta = await fetch(`${API}/transacoes/fatura/${cartaoId}/status`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify({ mes: dataVis.mes, ano: dataVis.ano, status: 'pago' }) });
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.message || 'Falha ao pagar fatura');
            const ids = new Set(dados.ids);
            setTransacoes(prev => prev.map(t => ids.has(t.id) ? { ...t, status: 'pago', data_pagamento: dados.data_pagamento } : t));
            modal.close();
            showToast('Fatura marcada como paga com sucesso!', 'success');
        } catch (err) {
            showToast(err.message || 'Erro ao processar pagamento da fatura.', 'error');
        }
    }, [cartoes, dataVis, API, getHeaders, modal, setTransacoes, showToast]);

    const reverterFaturaCartao = useCallback(async (cartaoId) => {
        const cartao = cartoes.find(c => String(c.id) === String(cartaoId));
        if (!cartao) return;

        const confirmacao = await modal.confirm(`Deseja REVERTER os pagamentos da fatura do "${cartao.nome}" para PENDENTE?`, '↩️ Reverter Fatura');
        if (!confirmacao) return;

        try {
            const resposta = await fetch(`${API}/transacoes/fatura/${cartaoId}/status`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify({ mes: dataVis.mes, ano: dataVis.ano, status: 'pendente' }) });
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.message || 'Falha ao reverter fatura');
            const ids = new Set(dados.ids);
            setTransacoes(prev => prev.map(t => ids.has(t.id) ? { ...t, status: 'pendente', data_pagamento: null } : t));
            modal.close();
            showToast('Fatura revertida com sucesso!', 'success');
        } catch (err) {
            showToast(err.message || 'Erro na reversão.', 'error');
        }
    }, [cartoes, dataVis, API, getHeaders, modal, setTransacoes, showToast]);

    const verFaturasPorCartao = useCallback(() => {
        const porCartao = new Map();
        const programadas = mapearContasFixasCartao(contasFixas, cartoes, dataVis);
        const hoje = hojeEmFortaleza();
        const idsLancados = new Set(transacoesMes.map(t => String(t.id)));
        const obterFatura = (formaPagamento) => {
            const id = extrairCartaoId(formaPagamento);
            if (!porCartao.has(id)) {
                const cartao = resolverCartao(formaPagamento, cartoes);
                porCartao.set(id, {
                    id, nome: cartao?.nome || 'Cartão Excluído / Desconhecido',
                    total: 0, pago: 0, pendente: 0, terceiros: new Map(), contasFixasALancar: []
                });
            }
            return porCartao.get(id);
        };

        transacoesMes.forEach(t => {
            if (!ehPagamentoCredito(t.formaPagamento)) return;
            const fatura = obterFatura(t.formaPagamento);
            const sinal = t.tipo === 'reembolso' ? -1 : 1;
            const centavos = sinal * emCentavos(t.valorParcela);
            const terceiros = obterParticipantes(t).map(p => ({
                nome: String(p.nome || 'Terceiro').trim() || 'Terceiro',
                valor: sinal * emCentavos(p.valorParcela) / 100
            }));
            const conta = programadas.get(String(t.id));
            if (conta && t.status !== 'pago' && conta.dataPrevista > hoje) {
                fatura.contasFixasALancar.push({
                    id: t.id, descricao: t.descricao || conta.descricao, dataPrevista: conta.dataPrevista,
                    valorFatura: centavos / 100, terceiros, gerada: true
                });
                return;
            }
            fatura.total += centavos;
            fatura[t.status === 'pago' ? 'pago' : 'pendente'] += centavos;
            terceiros.forEach(({ nome, valor }) => {
                fatura.terceiros.set(nome, (fatura.terceiros.get(nome) || 0) + emCentavos(valor));
            });
        });

        // Não projetar o cadastro atual para faturas de competências históricas.
        const competencia = `${dataVis.ano}-${String(dataVis.mes).padStart(2, '0')}`;
        if (competencia >= hoje.slice(0, 7)) {
            for (const conta of programadas.values()) {
                if (!idsLancados.has(conta.id)) {
                    obterFatura(conta.formaPagamento).contasFixasALancar.push({
                        id: conta.id, descricao: conta.descricao, dataPrevista: conta.dataPrevista, valorFatura: conta.valor
                    });
                }
            }
        }

        const itens = [...porCartao.values()].map(v => {
            const totalTerceiros = [...v.terceiros.values()].reduce((acc, valor) => acc + valor, 0);
            return {
                id: v.id,
                nome: v.nome,
                total: v.total / 100,
                pago: v.pago / 100,
                pendente: v.pendente / 100,
                pendenteParaPagar: (v.pendente + v.contasFixasALancar.reduce(
                    (total, c) => total + (c.gerada ? emCentavos(c.valorFatura) : 0), 0
                )) / 100,
                gastoPessoal: (v.total - totalTerceiros) / 100,
                listaTerceiros: [...v.terceiros].map(([nome, valor]) => ({ nome, valor: valor / 100 })),
                contasFixasALancar: v.contasFixasALancar,
                totalPrevisto: (v.total + v.contasFixasALancar.reduce((total, c) => total + emCentavos(c.valorFatura), 0)) / 100
            };
        });

        modal.setConfig({
            type: 'faturas',
            title: `💳 Gastos no Crédito — ${nomesMeses[dataVis.mes - 1]} ${dataVis.ano}`,
            itens,
            pagarFatura: pagarFaturaCartao,
            reverterFatura: reverterFaturaCartao,
            onCancel: modal.close,
            onClose: modal.close
        });
    }, [transacoesMes, cartoes, contasFixas, dataVis, modal, pagarFaturaCartao, reverterFaturaCartao]);

    return { verFaturasPorCartao, pagarFaturaCartao, reverterFaturaCartao };
}
