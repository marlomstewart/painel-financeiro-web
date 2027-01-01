import { useMemo, useState } from 'react';
import { Handshake, Eye, CheckCircle2, MessageCircle, X, Landmark, CreditCard, Undo2 } from 'lucide-react';
import { ehPagamentoCredito, resolverCartao } from '../utils/cartaoUtils';
import { montarLinkWhatsApp } from '../utils/whatsappUtils';
import { hojeEmFortaleza } from '../utils/contasFixasCartao';
import { competenciaISO, participantesDaCobranca, referenciaDaCobranca } from '../utils/competenciaCobranca';

const diaUTC = data => new Date(`${data}T00:00:00Z`);
const formatarVencimento = (data, incluirAno) => data.toLocaleDateString('pt-BR', {
    timeZone: 'UTC', day: '2-digit', month: '2-digit', ...(incluirAno && { year: 'numeric' })
});

/**
 * @file src/components/Cobrancas.jsx
 * @description Central de Gestão de Terceiros. Agrupa transações e dívidas por mês.
 */
export function Cobrancas({ transacoes = [], dividas = [], cartoes = [], dataVis, marcarRecebidoTerceiro, modal, showToast, chavePix }) {

    const mesAtual = dataVis ? dataVis.mes : new Date().getMonth() + 1;
    const anoAtual = dataVis ? dataVis.ano : new Date().getFullYear();
    const competenciaAtual = competenciaISO(anoAtual, mesAtual);
    const hoje = diaUTC(hojeEmFortaleza());

    const [pessoaDetalhe, setPessoaDetalhe] = useState(null);

    const cobrancasPorPessoa = useMemo(() => {
        const mapa = {};

        const registrarNoMapa = (nomeBruto) => {
            const nomeStr = String(nomeBruto).trim();
            const chave = nomeStr.toUpperCase();

            if (!mapa[chave]) {
                mapa[chave] = {
                    nomeExibicao: nomeStr,
                    telefone: null,
                    totalPendenteGeral: 0,
                    totalPagoGeral: 0,
                    totalMesAtual: 0,
                    itensMesAtual: [],
                    itensRecebidosMesAtual: [],
                    todasTransacoes: []
                };
            }
            return mapa[chave];
        };

        // Guarda o primeiro telefone encontrado pra essa pessoa (não sobrescreve um já salvo por um vazio)
        const registrarTelefone = (pessoa, telefone) => {
            if (telefone && !pessoa.telefone) pessoa.telefone = telefone;
        };

        const dividasDeTerceiros = (dividas ?? []).filter(d => (d.para_terceiros == 1 || d.isThirdParty)
            && (d.nome_terceiro || d.thirdPartyName));
        const dividasPorGrupo = new Set(dividasDeTerceiros.map(d => `divida_${d.id}`));
        transacoes.forEach(t => {
            const participantes = participantesDaCobranca(t);
            // Parcelas de dívidas cadastradas entram no resumo do contrato.
            if (participantes.length === 0 || dividasPorGrupo.has(t.grupo_id)) return;
            let vencimentoPadrao = new Date(t.dataCompra);
            let nomeForma = 'PIX/Débito';

            if (ehPagamentoCredito(t.formaPagamento) && cartoes.length > 0) {
                const cartao = resolverCartao(t.formaPagamento, cartoes);
                if (cartao) {
                    const ultimoDia = new Date(Date.UTC(t.anoReferencia, t.mesReferencia, 0)).getUTCDate();
                    vencimentoPadrao = new Date(Date.UTC(t.anoReferencia, t.mesReferencia - 1, Math.min(cartao.vencimento, ultimoDia)));
                    nomeForma = cartao.nome;
                }
            }

            participantes.forEach(participante => {
                const valorCobrado = Number(participante.valorParcela || 0);
                if (valorCobrado <= 0) return;
                const { competencia, vencimento } = referenciaDaCobranca(t, participante);
                const isMesAtual = competencia === competenciaAtual;
                const p = registrarNoMapa(participante.nome);
                registrarTelefone(p, participante.telefone);
                const itemFormatado = { ...t, participanteId: participante.legado ? null : participante.id, thirdPartyName: participante.nome,
                    thirdPartyPhone: participante.telefone, terceiro_recebido: Boolean(participante.recebido),
                    recebimento: participante.recebimento || null,
                    competenciaCobranca: competencia, importada: Boolean(vencimento),
                    valorCobradoCalculado: valorCobrado, dataVencimento: vencimento ? diaUTC(vencimento) : vencimentoPadrao,
                    nomeForma, isTransacaoSimples: true };
                p.todasTransacoes.push(itemFormatado);
                if (!participante.recebido) {
                    p.totalPendenteGeral += valorCobrado;
                    if (isMesAtual) {
                        p.totalMesAtual += valorCobrado;
                        p.itensMesAtual.push(itemFormatado);
                    }
                } else {
                    p.totalPagoGeral += valorCobrado;
                    if (isMesAtual) p.itensRecebidosMesAtual.push(itemFormatado);
                }
            });
        });

        // 2. PROCESSAR DÍVIDAS (Empréstimos/Consórcios para Terceiros)
        if (dividasDeTerceiros.length > 0) {
            dividasDeTerceiros.forEach(d => {
                const nomeDoTerceiro = d.nome_terceiro || d.thirdPartyName;
                const p = registrarNoMapa(nomeDoTerceiro);
                registrarTelefone(p, d.telefone_terceiro);

                // Mapeamento snake_case (banco) para o cálculo
                const valorParcela = Number(d.valor_parcela || d.valorParcela || 0);
                const qtdTotalParcelas = Number(d.qtd_parcelas || d.qtdParcelas || 1);
                const parcelasIniciais = Number(d.parcelas_pagas_iniciais || d.pagas || 0);
                // As parcelas geradas depois do cadastro têm o recebimento gravado no Extrato.
                // O contador inicial é apenas o histórico anterior à entrada no sistema e não
                // pode apagar nem duplicar esses recebimentos reais.
                const parcelas = transacoes.filter(t => t.grupo_id === `divida_${d.id}` && t.tipo === 'despesa');
                const parcelasRecebidas = parcelas.filter(t => t.terceiro_recebido === true);
                const parcelasPagas = Math.min(qtdTotalParcelas, parcelasIniciais + parcelasRecebidas.length);

                const parcelasPendentes = qtdTotalParcelas - parcelasPagas;
                const valorDaParcela = t => Number(t.thirdPartyValue ?? t.valorParcela);
                const parcelasNaoGeradas = Math.max(0, qtdTotalParcelas - parcelasIniciais - parcelas.length);
                const valorPendenteTotal = parcelas.filter(t => !t.terceiro_recebido)
                    .reduce((total, t) => total + valorDaParcela(t), parcelasNaoGeradas * valorParcela);
                const valorPagoTotal = parcelasRecebidas.reduce((total, t) => total + valorDaParcela(t), parcelasIniciais * valorParcela);

                p.todasTransacoes.push({
                    isDividaDeLongoPrazo: true,
                    descricao: `Empréstimo: ${d.descricao} (${parcelasPagas}/${qtdTotalParcelas})`,
                    valorCobradoCalculado: valorParcela * qtdTotalParcelas,
                    status: parcelasPendentes <= 0 ? 'pago' : 'pendente',
                    parcelasTotais: qtdTotalParcelas,
                    parcelasPagas: parcelasPagas,
                    valorPendente: valorPendenteTotal,
                    valorPago: valorPagoTotal
                });

                p.totalPendenteGeral += valorPendenteTotal;
                p.totalPagoGeral += valorPagoTotal;

                // 🔒 CORREÇÃO (2026-08-20): a pendência do mês NÃO vem mais de um contador solto
                // (`parcelas_pagas_iniciais`) — ele é só o ponto de partida da dívida e também
                // governa até onde o motor de geração de lançamentos já avançou; incrementá-lo aqui
                // a cada clique inflava esse número e podia fazer o motor parar de gerar parcelas
                // futuras cedo demais, além de nunca "sumir" da lista (sem noção de mês nenhum).
                // Agora só existe pendência se a parcela REAL deste mês já foi gerada pelo motor
                // (mesmo grupo_id usado lá) e ainda não foi marcada como recebida NELA — exatamente
                // o mesmo controle (`terceiro_recebido` por transação) que as compras normais usam.
                for (const parcelaDoMes of parcelas) {
                    const { competencia, vencimento } = referenciaDaCobranca(parcelaDoMes, { legado: true });
                    if (competencia !== competenciaAtual) continue;
                    const valorCobrado = valorDaParcela(parcelaDoMes);
                    const numeroDaParcela = String(parcelaDoMes.descricao || '').match(/\((\d+\/\d+)\)$/)?.[1] || `${parcelasPagas + 1}/${qtdTotalParcelas}`;
                    const itemParcela = {
                        id: parcelaDoMes.id,
                        isEmprestimo: true,
                        descricao: `Parcela: ${d.descricao} (${numeroDaParcela})`,
                        valorCobradoCalculado: valorCobrado,
                        dataVencimento: vencimento ? diaUTC(vencimento) : new Date(parcelaDoMes.dataCompra),
                        competenciaCobranca: competencia,
                        importada: Boolean(vencimento),
                        nomeForma: d.forma_pagamento || d.formaPagamento || 'Empréstimo',
                        terceiro_recebido: parcelaDoMes.terceiro_recebido,
                        recebimento: parcelaDoMes.recebimentos?.find(r => r.participante_chave === 'legado') || null,
                        _pendingSync: parcelaDoMes._pendingSync
                    };
                    if (parcelaDoMes.terceiro_recebido) {
                        p.itensRecebidosMesAtual.push(itemParcela);
                    } else {
                        p.totalMesAtual += valorCobrado;
                        p.itensMesAtual.push(itemParcela);
                    }
                }
            });
        }

        return Object.values(mapa).sort((a, b) => b.totalMesAtual - a.totalMesAtual);
    }, [transacoes, dividas, cartoes, competenciaAtual]);

    const formatarMoeda = (valor) => Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    const totalGeralMes = cobrancasPorPessoa.reduce((acc, p) => acc + p.totalMesAtual, 0);
    const totalGeralRestante = cobrancasPorPessoa.reduce((acc, p) => acc + p.totalPendenteGeral, 0);
    const cobrancasDoMes = cobrancasPorPessoa.filter(pessoa => pessoa.itensMesAtual.length > 0 && pessoa.totalMesAtual > 0);
    const recebidosDoMes = cobrancasPorPessoa.flatMap(pessoa =>
        pessoa.itensRecebidosMesAtual.map(item => ({ ...item, nomePessoa: pessoa.nomeExibicao })));
    const recebimentosForaDoMes = cobrancasPorPessoa.flatMap(p => p.todasTransacoes).filter(t =>
        t.terceiro_recebido && t.competenciaCobranca !== competenciaAtual);
    const textoDataRecebimento = item => item.recebimento?.data_recebimento
        ? `Recebido em ${String(item.recebimento.data_recebimento).slice(0, 10).split('-').reverse().join('/')}`
        : 'Recebido sem data histórica';

    // Mantém só dígitos e prefixa 55 (Brasil) se a pessoa não tiver informado o código do país.
    // Decide pela quantidade de dígitos (DDD+número = 10 ou 11) em vez do prefixo, já que o
    // DDD 55 existe de verdade (Santa Maria/RS) e não pode ser confundido com o código do país.
    const formatarTelefoneWhatsApp = (telefone) => {
        const digitos = String(telefone).replace(/\D/g, '');
        if (!digitos) return null;
        return digitos.length >= 12 ? digitos : `55${digitos}`;
    };

    const gerarTextoCobranca = async (pessoa) => {
        if (pessoa.itensMesAtual.length === 0) {
            showToast('Não há cobranças pendentes para esta pessoa no mês atual.', 'error');
            return;
        }

        const nomeMes = new Date(anoAtual, mesAtual - 1).toLocaleString('pt-BR', { month: 'long' });
        const mesCapitalizado = nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);

        let texto = `Oi ${pessoa.nomeExibicao}, tudo bem? ✌️\nAqui estão as cobranças referentes ao mês de *${mesCapitalizado}*:\n\n`;

        const itensOrdenados = [...pessoa.itensMesAtual].sort((a, b) => a.dataVencimento - b.dataVencimento);
        const totaisPorVencimento = new Map();

        itensOrdenados.forEach(item => {
            const vencFormatado = formatarVencimento(item.dataVencimento, item.importada);
            const valorFormatado = formatarMoeda(item.valorCobradoCalculado);
            const valorCentavos = Math.round(Number(item.valorCobradoCalculado) * 100);
            totaisPorVencimento.set(vencFormatado, (totaisPorVencimento.get(vencFormatado) || 0) + valorCentavos);
            texto += `🛍 *${item.descricao}*\n`;
            texto += `   💵 Valor: ${valorFormatado}\n`;
            texto += `   🗓 Vencimento: ${vencFormatado} (${item.nomeForma})\n\n`;
        });

        totaisPorVencimento.forEach((totalCentavos, vencimento) => {
            texto += `🗓 *Total vence ${vencimento}: ${formatarMoeda(totalCentavos / 100)}*\n`;
        });
        texto += '\n';
        texto += `💰 *Total do Mês: ${formatarMoeda(pessoa.totalMesAtual)}*\n\n`;
        texto += chavePix
            ? `Quando puder, me avisa! Chave PIX: ${chavePix} 🚀`
            : `Quando puder, me avisa! 🚀`;

        const telefoneFormatado = formatarTelefoneWhatsApp(pessoa.telefone);

        if (telefoneFormatado) {
            window.open(montarLinkWhatsApp(telefoneFormatado, texto), '_blank');
            return;
        }

        try {
            await navigator.clipboard.writeText(texto);
            const avisoSemTelefone = ' Cadastre o WhatsApp dessa pessoa (na compra ou na dívida) pra abrir direto da próxima vez.';
            showToast(`Cobrança de ${pessoa.nomeExibicao} copiada!${avisoSemTelefone}`, 'success');
        } catch {
            showToast('Não foi possível copiar automaticamente.', 'error');
        }
    };

    const agruparComprasDetalhamento = (transacoesDaPessoa) => {
        const compras = {};

        transacoesDaPessoa.forEach(t => {
            if (t.isDividaDeLongoPrazo) {
                compras[t.descricao] = {
                    nome: t.descricao,
                    isParcelado: true,
                    totalParcelasDaCompra: t.parcelasTotais,
                    valorTotal: t.valorCobradoCalculado,
                    valorPago: t.valorPago,
                    valorPendente: t.valorPendente,
                    parcelasPagas: t.parcelasPagas,
                    parcelasPendentes: t.parcelasTotais - t.parcelasPagas,
                    isEmprestimoBadge: true
                };
                return;
            }

            let baseName = t.descricao;
            let isParcelado = false;
            let totalParcelasDaCompra = 1;

            const parcelMatch = t.descricao.match(/(.+?)\s*\((\d+)\/(\d+)\)$/);
            if (parcelMatch) {
                baseName = parcelMatch[1].trim();
                isParcelado = true;
                totalParcelasDaCompra = Number(parcelMatch[3]);
            }

            if (!compras[baseName]) {
                compras[baseName] = {
                    nome: baseName,
                    isParcelado,
                    totalParcelasDaCompra,
                    valorTotal: 0,
                    valorPago: 0,
                    valorPendente: 0,
                    parcelasPagas: 0,
                    parcelasPendentes: 0,
                    isEmprestimoBadge: false
                };
            }

            compras[baseName].valorTotal += t.valorCobradoCalculado;

            if (t.terceiro_recebido) {
                compras[baseName].valorPago += t.valorCobradoCalculado;
                compras[baseName].parcelasPagas += 1;
            } else {
                compras[baseName].valorPendente += t.valorCobradoCalculado;
                compras[baseName].parcelasPendentes += 1;
            }
        });

        return Object.values(compras);
    };

    const handleMarcarPago = async (item) => {
        const confirm = await modal.confirm(
            `Confirma o recebimento de ${formatarMoeda(item.valorCobradoCalculado)} referente a "${item.descricao}"?`,
            'Confirmar Recebimento',
            { confirmLabel: 'Sim, Recebi', confirmColor: 'bg-emerald-600 hover:bg-emerald-700' }
        );

        if (confirm) {
            // Parcela de empréstimo e compra normal de terceiro agora usam o mesmo controle
            // (terceiro_recebido na transação real) — ver correção de 2026-08-20 acima, que parou
            // de usar o contador solto da dívida pra isso.
            await marcarRecebidoTerceiro(item.id, item.terceiro_recebido, item.participanteId);
        }
    };

    const handleDesfazerRecebimento = async (item) => {
        const confirmado = await modal.confirm(
            `Desfazer o recebimento de ${formatarMoeda(item.valorCobradoCalculado)} referente a "${item.descricao}"? A cobrança voltará às pendências e o histórico de caixa será corrigido. Esta ação não registra devolução de dinheiro.`,
            'Desfazer Recebimento',
            { confirmLabel: 'Sim, Desfazer', confirmColor: 'bg-amber-600 hover:bg-amber-700' }
        );
        if (confirmado) await marcarRecebidoTerceiro(item.id, true, item.participanteId, false, true);
    };

    return (
        <div className="p-4 md:p-6 space-y-6 w-full max-w-7xl mx-auto pb-24 animate-fade-in relative">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 md:p-6 rounded-2xl shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 transition-colors">
                <div className="flex items-center gap-3">
                    <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                        <Handshake className="w-5 h-5" strokeWidth={2} />
                    </div>
                    <div>
                        <h1 className="text-xl md:text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
                            A Receber (Terceiros)
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Unificação de gastos no cartão e empréstimos cedidos a terceiros.
                        </p>
                    </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                    <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/30 px-5 py-3 rounded-xl shadow-sm flex-1 lg:flex-none">
                        <p className="text-[10px] font-bold text-blue-600 dark:text-blue-500 uppercase tracking-wider mb-0.5">Total Restante (Geral)</p>
                        <p className="text-xl font-black text-blue-700 dark:text-blue-400">
                            {formatarMoeda(totalGeralRestante)}
                        </p>
                    </div>
                    <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 px-5 py-3 rounded-xl shadow-sm flex-1 lg:flex-none">
                        <p className="text-[10px] font-bold text-amber-700 dark:text-amber-500 uppercase tracking-wider mb-0.5">A Receber no Mês ({dataVis ? `${String(dataVis.mes).padStart(2, '0')}/${dataVis.ano}` : 'Atual'})</p>
                        <p className="text-xl font-black text-amber-600 dark:text-amber-400 tracking-tight">
                            {formatarMoeda(totalGeralMes)}
                        </p>
                    </div>
                </div>
            </div>

            {cobrancasDoMes.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center shadow-sm">
                    <Handshake className="w-12 h-12 mx-auto mb-4 text-slate-400 dark:text-slate-600" strokeWidth={1.5} />
                    <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mb-2 tracking-tight">Nenhuma cobrança pendente neste mês</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{recebidosDoMes.length > 0 ? 'Veja os recebimentos abaixo para desfazer algum registro.' : 'Altere a competência para consultar cobranças pendentes de outro período.'}</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {cobrancasDoMes.map((pessoa, index) => (
                        <div key={index} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm flex flex-col transition-colors">

                            <div className="p-5 border-b border-slate-100 dark:border-slate-800/50 bg-slate-50 dark:bg-slate-950/50 flex justify-between items-center gap-2">
                                <div className="flex items-center gap-3 min-w-0 pr-2">
                                    <div className="w-12 h-12 shrink-0 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-700 dark:text-blue-400 font-black uppercase text-xl shadow-inner border border-blue-200 dark:border-blue-800/50">
                                        {pessoa.nomeExibicao.charAt(0)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 dark:text-slate-500 mb-0.5">Devedor</p>
                                        <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 truncate">{pessoa.nomeExibicao}</h3>
                                    </div>
                                </div>
                                <button onClick={() => setPessoaDetalhe(pessoa)} className="shrink-0 p-2 text-slate-400 hover:text-blue-500 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm transition-colors cursor-pointer" title="Ver Detalhamento Completo">
                                    <Eye className="w-5 h-5" strokeWidth={2} />
                                </button>
                            </div>

                            <div className="p-4 flex-1 max-h-72 overflow-y-auto custom-scrollbar space-y-3">
                                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">Pendências do Mês Atual</p>
                                {pessoa.itensMesAtual.length === 0 ? (
                                    <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800 rounded-xl p-4 text-center">
                                        <CheckCircle2 className="w-6 h-6 mx-auto mb-1 text-emerald-500" strokeWidth={2} />
                                        <p className="text-xs font-bold text-slate-500">Tudo pago neste mês!</p>
                                    </div>
                                ) : (
                                    pessoa.itensMesAtual.map((item, i) => (
                                        <div key={i} className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col gap-3 group transition-colors">
                                            <div className="flex justify-between items-start gap-2">
                                                <div className="min-w-0">
                                                    {item.isEmprestimo && <span className="inline-block px-1.5 py-0.5 rounded text-[8px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400 mb-1 uppercase tracking-wider">Empréstimo</span>}
                                                    <p className="text-sm font-black text-slate-800 dark:text-slate-200 line-clamp-2 leading-tight mb-1" title={item.descricao}>{item.descricao}</p>
                                                    <p className="text-[10px] font-bold text-slate-500">{item.importada && item.dataVencimento < hoje ? 'Vencido em ' : 'Venc: '}{formatarVencimento(item.dataVencimento, item.importada)} <span className="uppercase text-slate-400">({item.nomeForma})</span></p>
                                                </div>
                                                <span className="text-sm font-black text-rose-600 dark:text-rose-400 shrink-0">{formatarMoeda(item.valorCobradoCalculado)}</span>
                                            </div>
                                            <button onClick={() => handleMarcarPago(item)} disabled={Boolean(item._pendingSync)} className="w-full bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 py-2.5 rounded-lg text-xs font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors active:scale-95 shadow-sm cursor-pointer flex items-center justify-center gap-1.5">
                                                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} /> {item._pendingSync ? 'Aguardando sincronização' : 'Marcar como Recebido'}
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                                <div className="flex justify-between items-end px-2">
                                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total do Mês</span>
                                    <span className="text-2xl font-black text-amber-600 dark:text-amber-400 tracking-tight">{formatarMoeda(pessoa.totalMesAtual)}</span>
                                </div>
                                <button onClick={() => gerarTextoCobranca(pessoa)} disabled={pessoa.itensMesAtual.length === 0} className="w-full bg-slate-800 dark:bg-slate-800 hover:bg-slate-700 dark:hover:bg-slate-700 disabled:bg-slate-300 disabled:dark:bg-slate-800 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl text-sm transition-all shadow-md flex items-center justify-center gap-2 active:scale-95 cursor-pointer">
                                    <MessageCircle className="w-4 h-4" strokeWidth={2} /> {pessoa.telefone ? 'Abrir WhatsApp' : 'Copiar Cobrança Mensal'}
                                </button>
                            </div>

                        </div>
                    ))}
                </div>
            )}

            {recebidosDoMes.length > 0 && (
                <section aria-labelledby="recebidos-title" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm space-y-4">
                    <div>
                        <h2 id="recebidos-title" className="text-lg font-black text-slate-800 dark:text-slate-100">Recebidos nesta competência</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Marcou uma compra por engano? Desfaça o recebimento para ela voltar às pendências.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {recebidosDoMes.map(item => (
                            <div key={`${item.id}:${item.participanteId || 'legado'}`} className="bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-4 space-y-3">
                                <div className="flex justify-between items-start gap-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{item.nomePessoa}</p>
                                        <p className="text-sm font-black text-slate-800 dark:text-slate-200 line-clamp-2" title={item.descricao}>{item.descricao}</p>
                                        {item.isEmprestimo && <p className="text-xs text-slate-500">Empréstimo</p>}
                                        <p className="text-xs text-slate-600 dark:text-slate-300">{textoDataRecebimento(item)}</p>
                                        <button type="button" className="text-xs text-blue-700 dark:text-blue-300 underline disabled:opacity-50" disabled={Boolean(item._pendingSync || item.recebimento?.data_recebimento)} onClick={() => marcarRecebidoTerceiro(item.id, true, item.participanteId, true)}>Informar data conhecida</button>
                                    </div>
                                    <span className="text-sm font-black text-emerald-700 dark:text-emerald-400 shrink-0">{formatarMoeda(item.valorCobradoCalculado)}</span>
                                </div>
                                <button type="button" onClick={() => handleDesfazerRecebimento(item)} disabled={Boolean(item._pendingSync)} aria-label={`Desfazer recebimento de ${item.descricao} para ${item.nomePessoa}`} className="w-full border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 rounded-lg py-2.5 text-xs font-bold hover:bg-amber-50 dark:hover:bg-amber-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
                                    <Undo2 className="w-3.5 h-3.5" strokeWidth={2} /> Desfazer recebimento
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {recebimentosForaDoMes.length > 0 && (
                <details className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm">
                    <summary className="cursor-pointer font-bold text-slate-800 dark:text-slate-100">
                        Recebimentos de outros meses ({recebimentosForaDoMes.length})
                    </summary>
                    <ul className="mt-4 space-y-2">
                        {recebimentosForaDoMes.map(t => (
                            <li key={`${t.id}_${t.participanteId || 'legado'}`} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-200">
                                <p className="font-medium">{t.thirdPartyName} — {t.descricao}</p>
                                <p className="text-xs text-slate-600 dark:text-slate-300">{textoDataRecebimento(t)}</p>
                                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                                    <button type="button" className="text-blue-700 dark:text-blue-300 underline disabled:opacity-50" onClick={() => marcarRecebidoTerceiro(t.id, true, t.participanteId, true)} disabled={Boolean(t._pendingSync || t.recebimento?.data_recebimento)}>Informar data conhecida</button>
                                    <button type="button" className="text-amber-800 dark:text-amber-300 underline disabled:opacity-50" onClick={() => marcarRecebidoTerceiro(t.id, true, t.participanteId)} disabled={Boolean(t._pendingSync)}>Cancelar marcação incorreta</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </details>
            )}

            {/* 🔥 MODAL DE DETALHAMENTO */}
            {pessoaDetalhe && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setPessoaDetalhe(null)}></div>
                    <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden animate-scale-in">

                        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex justify-between items-start">
                            <div>
                                <h3 className="text-xl font-black text-slate-800 dark:text-slate-100">Detalhamento Completo</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Histórico financeiro com <strong>{pessoaDetalhe.nomeExibicao}</strong></p>
                            </div>
                            <button onClick={() => setPessoaDetalhe(null)} className="p-2 bg-white dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 transition-colors shadow-sm cursor-pointer">
                                <X className="w-5 h-5" strokeWidth={2.5} />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800">
                            <div className="min-w-0 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/30 p-3 sm:p-4 rounded-2xl">
                                <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase tracking-wider mb-1">Total Já Pago</p>
                                <p className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 break-words">{formatarMoeda(pessoaDetalhe.totalPagoGeral)}</p>
                            </div>
                            <div className="min-w-0 bg-rose-50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-800/30 p-3 sm:p-4 rounded-2xl">
                                <p className="text-[10px] font-bold text-rose-600 dark:text-rose-500 uppercase tracking-wider mb-1">Dívida Restante (Geral)</p>
                                <p className="text-xl sm:text-2xl font-black text-rose-700 dark:text-rose-400 break-words">{formatarMoeda(pessoaDetalhe.totalPendenteGeral)}</p>
                            </div>
                        </div>

                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Resumo Consolidado</h4>
                            {agruparComprasDetalhamento(pessoaDetalhe.todasTransacoes).map((compra, idx) => (
                                <div key={idx} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm flex flex-col gap-3">
                                    <div className="flex justify-between items-start gap-2">
                                        <div>
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 mb-1.5 uppercase tracking-wider border border-slate-200 dark:border-slate-700">
                                                {compra.isEmprestimoBadge ? <><Landmark className="w-2.5 h-2.5" strokeWidth={2.5} /> Empréstimo</> : <><CreditCard className="w-2.5 h-2.5" strokeWidth={2.5} /> Cartão/Pix</>}
                                            </span>
                                            <h5 className="font-black text-slate-800 dark:text-slate-100 text-base leading-tight">{compra.nome}</h5>
                                            <p className="text-xs font-semibold text-slate-500 mt-1">
                                                {compra.isParcelado ? `Parcelado em ${compra.totalParcelasDaCompra}x` : 'Pagamento Único'}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Valor Original</span>
                                            <span className="font-black text-slate-700 dark:text-slate-300">{formatarMoeda(compra.valorTotal)}</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-900 rounded-lg p-2.5 border border-slate-100 dark:border-slate-800">
                                        <div className="min-w-0 flex flex-col gap-1 px-2 sm:border-r border-slate-200 dark:border-slate-700">
                                            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">{compra.parcelasPagas} Pagas</span>
                                            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 break-words">{formatarMoeda(compra.valorPago)}</span>
                                        </div>
                                        <div className="min-w-0 flex flex-col gap-1 px-2">
                                            <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider">{compra.parcelasPendentes} A Receber</span>
                                            <span className="text-xs font-bold text-rose-600 dark:text-rose-400 break-words">{formatarMoeda(compra.valorPendente)}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}
