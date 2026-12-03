import { ehPagamentoCredito } from './cartaoUtils';
import { resolverMesEfetivo } from './fluxoProjetado';

const calendarioFortaleza = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit'
});

export function hojeEmFortaleza() {
    const { year, month, day } = Object.fromEntries(
        calendarioFortaleza.formatToParts(new Date()).map(({ type, value }) => [type, value])
    );
    return `${year}-${month}-${day}`;
}

export function mapearContasFixasCartao(contasFixas, cartoes, { mes, ano }) {
    const anterior = mes === 1 ? { mes: 12, ano: ano - 1 } : { mes: mes - 1, ano };
    const contas = new Map();

    for (const conta of contasFixas) {
        const formaPagamento = conta.forma_pagamento;
        const diaProgramado = Number(conta.vencimento);
        if (!ehPagamentoCredito(formaPagamento) || !Number.isInteger(diaProgramado) || diaProgramado < 1 || diaProgramado > 31) continue;

        for (const nominal of [{ mes, ano }, anterior]) {
            const fatura = resolverMesEfetivo(nominal.mes, nominal.ano, diaProgramado, formaPagamento, cartoes);
            if (fatura.mes !== mes || fatura.ano !== ano) continue;

            // O gerador usa a competência da fatura no ID e em dataCompra. A cobrança
            // programada é do mês nominal, mesmo quando cai na fatura seguinte.
            const id = `fixa_${conta.id}_${mes}_${ano}`;
            const ultimoDia = new Date(Date.UTC(nominal.ano, nominal.mes, 0)).getUTCDate();
            const dia = Math.min(diaProgramado, ultimoDia);
            const dataPrevista = `${nominal.ano}-${String(nominal.mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
            contas.set(id, { id, descricao: conta.nome, dataPrevista, formaPagamento, valor: Number(conta.valorPadrao) || 0 });
        }
    }

    return contas;
}
