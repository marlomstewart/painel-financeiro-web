import { useState, useEffect } from 'react';
import {
    X, Bike, Car, Users, Plus, Pencil, Trash2, Settings, Wrench,
    AlertTriangle, Stethoscope, ClipboardList, Wallet, CreditCard,
    Calendar, ArrowLeft, Lightbulb, ChevronLeft, ChevronRight
} from 'lucide-react';
import { calcularDesgasteItem } from '../utils/desgasteVeiculo';

const API = import.meta.env.VITE_API_URL;
const gerarIdAbastecimento = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

/**
 * @function formatarMoeda
 * @description Formata valor numérico para BRL.
 */
const formatarMoeda = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * @function formatarData
 * @description Formata a data ISO para o padrão brasileiro de exibição (dd/mm/aaaa).
 */
const formatarData = (d) => d ? new Date(d).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

const numeroCampoMonetario = (valor) => {
    const centavos = String(valor ?? '').replace(/\D/g, '');
    return centavos ? Number(centavos) / 100 : 0;
};

const formatarCampoMonetario = (valor) => {
    if (valor === '' || valor === null || valor === undefined) return '';
    const centavos = typeof valor === 'number'
        ? Math.round(valor * 100)
        : Number(String(valor).replace(/\D/g, '') || 0);
    return (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const numeroQuilometragem = (valor) => {
    const normalizado = String(valor ?? '').replace(/\./g, '').replace(',', '.');
    return Number(normalizado);
};

const formatarQuilometragemCampo = (valor) => {
    const digitado = String(valor ?? '').replace(/[^\d,.]/g, '');
    if (!digitado) return '';
    const [inteiroBruto, ...fracao] = digitado.split(',');
    const inteiro = (inteiroBruto.replace(/\./g, '').replace(/^0+(?=\d)/, '') || '0')
        .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return digitado.includes(',') ? `${inteiro},${fracao.join('').slice(0, 3)}` : inteiro;
};

/**
 * @component ModalInterno
 * @description Shell de modal reutilizado pelos formulários internos da Garagem (veículo, item, manutenção).
 */
const ModalInterno = ({ titulo, children, onFechar }) => (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 transition-colors duration-300 animate-fade-in bg-black/60 backdrop-blur-sm" onClick={onFechar}>
        <div role="dialog" aria-modal="true" aria-label={titulo} className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm md:max-w-md border border-slate-200 dark:border-slate-800 transition-colors duration-300 animate-scale-in relative overflow-hidden" onClick={e => e.stopPropagation()}>
            {/* Cabeçalho do Modal Mobile-First */}
            <div className="flex justify-between items-center p-5 border-b border-slate-100 dark:border-slate-800/50 bg-slate-50 dark:bg-slate-900/50">
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100 tracking-tight">{titulo}</h3>
                <button type="button" aria-label="Fechar" onClick={onFechar} className="p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer">
                    <X className="w-5 h-5" strokeWidth={2.5} />
                </button>
            </div>
            <div className="p-5 overflow-y-auto max-h-[75vh] custom-scrollbar">
                {children}
            </div>
        </div>
    </div>
);

/**
 * @file src/components/Garagem.jsx
 * @description Módulo de gestão automotiva preditiva. Controla veículos, desgaste de peças por odômetro, 
 * linha do tempo de manutenções e rastreio de despesas financeiras associadas.
 */
export function Garagem({ getHeaders, setTelaAtiva, transacoes, setTransacoes, cartoes = [], ModalComponent, modalConfig, modalClose, garagem, dataVis }) {

    // ==========================================
    // ESTADOS GLOBAIS DO MÓDULO
    // ==========================================
    const [veiculosLocais, setVeiculosLocais] = useState([]);
    const veiculos = garagem ? garagem.veiculosGaragem : veiculosLocais;
    const setVeiculos = garagem ? garagem.setVeiculosGaragem : setVeiculosLocais;

    const [carregando, setCarregando] = useState(!garagem);

    const [veiculoSelecionado, setVeiculoSelecionado] = useState(null);
    const [itens, setItens] = useState([]);
    const [manutencoes, setManutencoes] = useState([]);
    const [abastecimentos, setAbastecimentos] = useState([]);
    const [consumoCombustivel, setConsumoCombustivel] = useState(null);
    const [competenciaCustos, setCompetenciaCustos] = useState(() => ({
        mes: dataVis?.mes || new Date().getMonth() + 1,
        ano: dataVis?.ano || new Date().getFullYear()
    }));

    // Estados de Controle de Modais
    const [modalVeiculo, setModalVeiculo] = useState(null);
    const [modalItem, setModalItem] = useState(null);
    const [modalTroca, setModalTroca] = useState(null);
    const [modalManutencao, setModalManutencao] = useState(null);
    const [modalAbastecimento, setModalAbastecimento] = useState(false);
    const [rascunhoAbastecimento, setRascunhoAbastecimento] = useState({ odometro: '', litros: '', precoLitro: '', modo: 'criar', transacaoId: '', campoBase: '' });
    const [seletorLancamentoAberto, setSeletorLancamentoAberto] = useState(false);
    const [periodoAbastecimentos, setPeriodoAbastecimentos] = useState('todo');
    const [modalConfirm, setModalConfirm] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Estados de UI (View Mode)
    const [modoBarras, setModoBarras] = useState('pct');
    const [tipoVeiculoForm, setTipoVeiculoForm] = useState('proprio');

    // ==========================================
    // EFEITOS E CARREGAMENTO INICIAL
    // ==========================================
    const carregarVeiculos = async () => {
        setCarregando(true);
        try {
            const res = await fetch(`${API}/garagem/veiculos`, { headers: getHeaders() });
            if (res.ok) setVeiculos(await res.json());
        } catch (err) { console.error('Erro de conexão ao carregar veículos:', err); }
        setCarregando(false);
    };

    useEffect(() => {
        if (!garagem || veiculos.length === 0) {
            carregarVeiculos();
        } else {
            setCarregando(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [garagem]);

    const carregarDashboard = async (veiculo) => {
        setVeiculoSelecionado(veiculo);
        try {
            const requisicoes = [
                fetch(`${API}/garagem/veiculos/${veiculo.id}/itens`, { headers: getHeaders() }),
                fetch(`${API}/garagem/veiculos/${veiculo.id}/manutencoes`, { headers: getHeaders() }),
                fetch(`${API}/garagem/veiculos/${veiculo.id}/abastecimentos`, { headers: getHeaders() })
            ];
            if (veiculo.tipo !== 'convidado') requisicoes.push(fetch(`${API}/garagem/veiculos/${veiculo.id}/consumo-combustivel`, { headers: getHeaders() }));
            const [resI, resM, resA, resC] = await Promise.all(requisicoes);
            if (resI.ok) setItens(await resI.json());
            if (resM.ok) setManutencoes(await resM.json());
            if (resA.ok) setAbastecimentos(await resA.json());
            if (resC?.ok) setConsumoCombustivel(await resC.json());
            else setConsumoCombustivel(null);
        } catch (err) { console.error(err); }
    };

    // ==========================================
    // CRUD: VEÍCULOS
    // ==========================================
    const salvarVeiculo = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        const fd = new FormData(e.target);
        const tipo = fd.get('tipo') || 'proprio';
        const body = {
            modelo: fd.get('modelo'),
            tipo,
            ano_fabricacao: tipo === 'proprio' ? Number(fd.get('ano_fabricacao')) : null,
            ano_modelo: tipo === 'proprio' ? Number(fd.get('ano_modelo')) : null,
            km_atual: tipo === 'proprio' ? Number(fd.get('km_atual')) : 0
        };

        try {
            if (modalVeiculo === 'novo') {
                body.id = Date.now().toString();
                const res = await fetch(`${API}/garagem/veiculos`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body) });
                if (res.ok) { setVeiculos(prev => [...prev, body]); setModalVeiculo(null); }
            } else {
                const res = await fetch(`${API}/garagem/veiculos/${modalVeiculo.id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(body) });
                if (res.ok) {
                    const atualizado = { ...modalVeiculo, ...body };
                    setVeiculos(prev => prev.map(v => v.id === modalVeiculo.id ? atualizado : v));
                    if (veiculoSelecionado?.id === modalVeiculo.id) setVeiculoSelecionado(atualizado);
                    setModalVeiculo(null);
                }
            }
        } finally { setIsSubmitting(false); }
    };

    const solicitarExclusaoVeiculo = (id) => {
        setModalConfirm({
            titulo: 'Excluir Veículo',
            mensagem: 'Excluir este veículo apagará todos os seus itens mecânicos e histórico de manutenções. Os lançamentos financeiros no extrato não serão apagados. Tem certeza?',
            acao: async () => {
                await fetch(`${API}/garagem/veiculos/${id}`, { method: 'DELETE', headers: getHeaders() });
                setVeiculos(prev => prev.filter(v => v.id !== id));
                if (veiculoSelecionado?.id === id) setVeiculoSelecionado(null);
            }
        });
    };

    // ==========================================
    // CRUD: ITENS DO ODÔMETRO (Desgaste Preditivo)
    // ==========================================
    const salvarItem = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        const fd = new FormData(e.target);
        const body = { nome: fd.get('nome'), intervalo_km: Number(fd.get('intervalo_km')), km_ultima_troca: Number(fd.get('km_ultima_troca')) };

        try {
            if (modalItem === 'novo') {
                body.id = Date.now().toString();
                const res = await fetch(`${API}/garagem/veiculos/${veiculoSelecionado.id}/itens`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body) });
                if (res.ok) { setItens(prev => [...prev, body]); setModalItem(null); }
            } else {
                if (body.km_ultima_troca === Number(modalItem.km_ultima_troca)) delete body.km_ultima_troca;
                const res = await fetch(`${API}/garagem/itens/${modalItem.id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(body) });
                if (res.ok) { setItens(prev => prev.map(i => i.id === modalItem.id ? { ...i, ...body } : i)); setModalItem(null); }
            }
        } finally { setIsSubmitting(false); }
    };

    const registrarTroca = async (evento) => {
        evento.preventDefault();
        const { item, km } = modalTroca;
        const kmTroca = numeroQuilometragem(km);
        const kmAnterior = Number(item.km_ultima_troca);
        if (!Number.isFinite(kmTroca) || kmTroca <= kmAnterior) {
            setModalTroca(atual => ({ ...atual, erro: 'Informe um KM de troca maior que o início do ciclo.' }));
            return;
        }
        setIsSubmitting(true);
        try {
            const resposta = await fetch(`${API}/garagem/itens/${encodeURIComponent(item.id)}/trocas`, {
                method: 'POST', headers: getHeaders(), body: JSON.stringify({ kmTroca, kmAnterior })
            });
            const dados = await resposta.json();
            if (!resposta.ok) {
                if (resposta.status === 409) await carregarDashboard(veiculoSelecionado);
                throw new Error(dados.message || 'Não foi possível registrar a troca.');
            }
            setItens(atuais => atuais.map(i => i.id === item.id ? { ...i, km_ultima_troca: dados.manutencao.km_registro } : i));
            setManutencoes(atuais => [dados.manutencao, ...atuais].sort((a, b) =>
                (b.data_registro || '').localeCompare(a.data_registro || '') || Number(b.km_registro) - Number(a.km_registro)));
            const veiculoId = dados.manutencao.veiculo_id;
            setVeiculoSelecionado(atual => atual?.id === veiculoId ? { ...atual, km_atual: Math.max(Number(atual.km_atual), dados.kmAtual) } : atual);
            setVeiculos(atuais => atuais.map(v => v.id === veiculoId ? { ...v, km_atual: Math.max(Number(v.km_atual), dados.kmAtual) } : v));
            setModalTroca(null);
        } catch (erro) {
            setModalTroca(atual => ({ ...atual, erro: erro.message || 'Não foi possível registrar a troca.' }));
        } finally {
            setIsSubmitting(false);
        }
    };

    const solicitarExclusaoItem = (id) => {
        setModalConfirm({
            titulo: 'Excluir Item',
            mensagem: 'Deseja remover este item do rastreador de desgaste do odômetro?',
            acao: async () => {
                await fetch(`${API}/garagem/itens/${id}`, { method: 'DELETE', headers: getHeaders() });
                setItens(prev => prev.filter(i => i.id !== id));
            }
        });
    };

    // ==========================================
    // CRUD: MANUTENÇÕES MANUAIS (Histórico)
    // ==========================================
    const salvarManutencao = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        const fd = new FormData(e.target);
        const body = { descricao: fd.get('descricao'), km_registro: fd.get('km_registro') ? Number(fd.get('km_registro')) : null, data_registro: fd.get('data_registro'), observacao: fd.get('observacao') };

        try {
            if (modalManutencao === 'novo') {
                body.id = Date.now().toString();
                const res = await fetch(`${API}/garagem/veiculos/${veiculoSelecionado.id}/manutencoes`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body) });
                if (res.ok) { setManutencoes(prev => [body, ...prev].sort((a, b) => new Date(b.data_registro) - new Date(a.data_registro))); setModalManutencao(null); }
            } else {
                const res = await fetch(`${API}/garagem/manutencoes/${modalManutencao.id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(body) });
                if (res.ok) { setManutencoes(prev => prev.map(m => m.id === modalManutencao.id ? { ...modalManutencao, ...body } : m).sort((a, b) => new Date(b.data_registro) - new Date(a.data_registro))); setModalManutencao(null); }
            }
        } finally { setIsSubmitting(false); }
    };

    const solicitarExclusaoManutencao = (id) => {
        setModalConfirm({
            titulo: 'Excluir Registro',
            mensagem: 'Deseja apagar este registro do histórico da linha do tempo da sua manutenção?',
            acao: async () => {
                await fetch(`${API}/garagem/manutencoes/${id}`, { method: 'DELETE', headers: getHeaders() });
                setManutencoes(prev => prev.filter(m => m.id !== id));
            }
        });
    };

    const solicitarExclusaoAbastecimento = (abastecimento) => {
        const descricaoExtrato = abastecimento.transacao_descricao || 'lançamento financeiro vinculado';
        setModalConfirm({
            titulo: 'Excluir abastecimento',
            mensagem: abastecimento.transacao_id
                ? `Este abastecimento está vinculado ao lançamento “${descricaoExtrato}” no Extrato. Apenas a ficha técnica da Garagem será excluída; o lançamento financeiro permanecerá.`
                : 'Apenas a ficha técnica deste abastecimento será excluída.',
            acao: async () => {
                const res = await fetch(`${API}/garagem/abastecimentos/${abastecimento.id}`, { method: 'DELETE', headers: getHeaders() });
                if (!res.ok) throw new Error('Não foi possível excluir o abastecimento.');
                setAbastecimentos(prev => prev.filter(item => item.id !== abastecimento.id));
                const consumo = await fetch(`${API}/garagem/veiculos/${veiculoSelecionado.id}/consumo-combustivel`, { headers: getHeaders() });
                if (consumo.ok) setConsumoCombustivel(await consumo.json());
            }
        });
    };

    const salvarAbastecimento = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const litros = Number(fd.get('litros'));
        const precoLitro = numeroCampoMonetario(fd.get('precoLitro'));
        const transacaoId = fd.get('modo') === 'vincular' ? fd.get('transacaoId') : null;
        if (fd.get('modo') === 'vincular' && !transacaoId) {
            window.alert('Selecione uma despesa deste veículo para vincular ao abastecimento.');
            return;
        }
        if (transacaoId && (!litros || !precoLitro)) {
            window.alert('Informe os litros ou o preço por litro para completar a ficha técnica.');
            return;
        }
        setIsSubmitting(true);
        const body = {
            id: gerarIdAbastecimento(),
            data: fd.get('data'), odometro: numeroQuilometragem(fd.get('odometro')), litros, precoLitro,
            // Ao vincular, o Extrato é a fonte do valor: o formulário só deriva os litros.
            valorTotal: rascunhoAbastecimento.modo === 'vincular' ? valorLancamentoVinculado : Math.round(litros * precoLitro * 100) / 100,
            tanqueCheio: fd.get('tanqueCheio') === 'on', observacao: fd.get('observacao'), transacaoId,
            categoriaId: fd.get('categoriaId') || null, formaPagamento: fd.get('formaPagamento'), status: fd.get('status')
        };
        try {
            const res = await fetch(`${API}/garagem/veiculos/${veiculoSelecionado.id}/abastecimentos`, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body) });
            const resposta = await res.json();
            if (!res.ok) throw new Error(resposta.message || 'Não foi possível registrar o abastecimento.');
            setAbastecimentos(prev => [...prev, resposta.abastecimento].sort((a, b) => new Date(b.data_abastecimento) - new Date(a.data_abastecimento)));
            if (body.odometro > Number(veiculoSelecionado.km_atual)) {
                const atualizado = { ...veiculoSelecionado, km_atual: body.odometro };
                setVeiculoSelecionado(atualizado); setVeiculos(prev => prev.map(v => v.id === atualizado.id ? atualizado : v));
            }
            const extrato = await fetch(`${API}/transacoes`, { headers: getHeaders() });
            if (extrato.ok) setTransacoes?.(await extrato.json());
            const consumo = await fetch(`${API}/garagem/veiculos/${veiculoSelecionado.id}/consumo-combustivel`, { headers: getHeaders() });
            if (consumo.ok) setConsumoCombustivel(await consumo.json());
            setModalAbastecimento(false);
        } catch (err) { window.alert(err.message); }
        finally { setIsSubmitting(false); }
    };

    const lancamentosVeiculo = veiculoSelecionado
        ? transacoes.filter(t => t.veiculo_id === veiculoSelecionado.id).sort((a, b) => new Date(b.dataCompra) - new Date(a.dataCompra))
        : [];
    const custosVeiculoNoMes = lancamentosVeiculo.filter(t => t.tipo === 'despesa'
        && Number(t.mesReferencia) === competenciaCustos.mes && Number(t.anoReferencia) === competenciaCustos.ano);
    const mudarCompetenciaCustos = (direcao) => setCompetenciaCustos(atual => {
        const mes = atual.mes + direcao;
        if (mes === 0) return { mes: 12, ano: atual.ano - 1 };
        if (mes === 13) return { mes: 1, ano: atual.ano + 1 };
        return { ...atual, mes };
    });
    const tituloCompetenciaCustos = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
        .format(new Date(Date.UTC(competenciaCustos.ano, competenciaCustos.mes - 1, 1)));
    const lancamentosParaVinculo = lancamentosVeiculo.filter(t => t.tipo === 'despesa' && !abastecimentos.some(a => a.transacao_id === t.id));
    const categoriaPlanejada = garagem?.planoMes?.config?.categoriaId || '';
    const valorLancamentoVinculado = rascunhoAbastecimento.modo === 'vincular'
        ? Number(lancamentosParaVinculo.find(t => t.id === rascunhoAbastecimento.transacaoId)?.valorParcela || 0)
        : 0;
    const precoLitroInformado = numeroCampoMonetario(rascunhoAbastecimento.precoLitro);
    const litrosCalculados = valorLancamentoVinculado > 0 && precoLitroInformado > 0
        ? Math.round((valorLancamentoVinculado / precoLitroInformado) * 1000) / 1000
        : '';
    const precoLitroCalculado = valorLancamentoVinculado > 0 && Number(rascunhoAbastecimento.litros) > 0
        ? Math.round((valorLancamentoVinculado / Number(rascunhoAbastecimento.litros)) * 1000) / 1000
        : '';
    const litrosRascunho = rascunhoAbastecimento.modo === 'vincular' && rascunhoAbastecimento.campoBase === 'precoLitro'
        ? litrosCalculados
        : rascunhoAbastecimento.litros;
    const precoLitroRascunho = rascunhoAbastecimento.modo === 'vincular' && rascunhoAbastecimento.campoBase === 'litros'
        ? formatarCampoMonetario(precoLitroCalculado)
        : rascunhoAbastecimento.precoLitro;
    const totalRascunho = rascunhoAbastecimento.modo === 'vincular'
        ? valorLancamentoVinculado
        : Number(rascunhoAbastecimento.litros || 0) * precoLitroInformado;
    const abastecimentosVisiveis = (() => {
        const ordenados = [...abastecimentos].sort((a, b) => new Date(b.data_abastecimento) - new Date(a.data_abastecimento));
        if (periodoAbastecimentos === 'todo') return ordenados;
        const limite = new Date();
        limite.setUTCHours(0, 0, 0, 0);
        if (periodoAbastecimentos === '30') limite.setUTCDate(limite.getUTCDate() - 29);
        if (periodoAbastecimentos === '90') limite.setUTCMonth(limite.getUTCMonth() - 3);
        return ordenados.filter(abastecimento => new Date(`${abastecimento.data_abastecimento}T00:00:00Z`) >= limite);
    })();

    // ==========================================
    // COMPONENTES AUXILIARES (UI OTIMIZADA)
    // ==========================================
    const inputCls = "w-full border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 p-3.5 md:p-2.5 rounded-lg text-sm outline-none focus:border-blue-500 dark:focus:border-blue-400 transition-colors shadow-sm";
    const labelCls = "text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 md:mb-1 block";
    const btnSalvar = `flex-1 font-bold py-3.5 md:py-2.5 rounded-lg text-sm transition-colors shadow-sm flex justify-center items-center gap-2 ${isSubmitting ? 'bg-blue-400 text-white cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:scale-[0.98]'}`;
    const btnCancelar = "flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-3.5 md:py-2.5 rounded-lg text-sm transition-colors cursor-pointer border border-transparent dark:border-slate-700 active:scale-[0.98]";

    const renderLoadingIcon = () => (
        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
    );

    const ModalEConfirmacoesBase = () => (
        <>
            <ModalComponent config={modalConfig} onClose={modalClose} />

            {modalConfirm && (
                <ModalInterno titulo={modalConfirm.titulo} onFechar={() => setModalConfirm(null)}>
                    <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 leading-relaxed">{modalConfirm.mensagem}</p>
                    <div className="flex gap-3">
                        <button onClick={() => setModalConfirm(null)} className={btnCancelar} disabled={isSubmitting}>Cancelar</button>
                        <button onClick={async () => { setIsSubmitting(true); await modalConfirm.acao(); setIsSubmitting(false); setModalConfirm(null); }} className={`flex-1 font-bold py-3.5 md:py-2.5 rounded-lg text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.98] shadow-md ${isSubmitting ? 'bg-red-400 text-white cursor-not-allowed' : 'bg-red-600 hover:bg-red-700 text-white cursor-pointer'}`}>
                            {isSubmitting ? renderLoadingIcon() : 'Sim, Excluir'}
                        </button>
                    </div>
                </ModalInterno>
            )}

            {modalVeiculo && (
                <ModalInterno titulo={modalVeiculo === 'novo' ? 'Cadastrar Veículo' : 'Editar Veículo'} onFechar={() => !isSubmitting && setModalVeiculo(null)}>
                    <form onSubmit={salvarVeiculo} className="space-y-5">
                        <div>
                            <label className={labelCls}>Tipo de Veículo</label>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setTipoVeiculoForm('proprio')} className={`flex-1 py-3 md:py-2 rounded-xl text-sm font-bold border-2 transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2 ${tipoVeiculoForm === 'proprio' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 ring-2 ring-blue-200 dark:ring-blue-900/20' : 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}><Car className="w-4 h-4" strokeWidth={2} /> Próprio</button>
                                <button type="button" onClick={() => setTipoVeiculoForm('convidado')} className={`flex-1 py-3 md:py-2 rounded-xl text-sm font-bold border-2 transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2 ${tipoVeiculoForm === 'convidado' ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 ring-2 ring-amber-200 dark:ring-amber-900/20' : 'border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}><Users className="w-4 h-4" strokeWidth={2} /> Convidado</button>
                            </div>
                            <input type="hidden" name="tipo" value={tipoVeiculoForm} />
                        </div>
                        <div><label className={labelCls}>{tipoVeiculoForm === 'convidado' ? 'Nome/Descrição' : 'Modelo'}</label><input name="modelo" defaultValue={modalVeiculo !== 'novo' ? modalVeiculo.modelo : ''} placeholder={tipoVeiculoForm === 'convidado' ? 'Ex: Carro do meu pai' : 'Ex: Veículo principal'} required className={inputCls} /></div>
                        {tipoVeiculoForm === 'proprio' && (
                            <>
                                <div className="flex gap-4">
                                    <div className="flex-1"><label className={labelCls}>Ano Fab.</label><input name="ano_fabricacao" type="number" defaultValue={modalVeiculo !== 'novo' ? modalVeiculo.ano_fabricacao : ''} placeholder="2020" required={tipoVeiculoForm === 'proprio'} className={inputCls} /></div>
                                    <div className="flex-1"><label className={labelCls}>Ano Modelo</label><input name="ano_modelo" type="number" defaultValue={modalVeiculo !== 'novo' ? modalVeiculo.ano_modelo : ''} placeholder="2021" required={tipoVeiculoForm === 'proprio'} className={inputCls} /></div>
                                </div>
                                <div><label className={labelCls}>KM Atual</label><input name="km_atual" type="number" defaultValue={modalVeiculo !== 'novo' ? modalVeiculo.km_atual : '0'} required={tipoVeiculoForm === 'proprio'} className={`${inputCls} font-bold text-blue-600 dark:text-blue-400`} /></div>
                            </>
                        )}
                        {tipoVeiculoForm === 'convidado' && <p className="text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-lg p-3.5 leading-relaxed font-medium flex items-start gap-1.5"><Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2} /> Veículos convidados não rastreiam quilometragem nem peças mecânicas. Eles servem apenas para organizar gastos eventuais (como gasolina) quando você usa um veículo emprestado.</p>}

                        <div className="flex gap-3 pt-2 mt-2">
                            <button type="button" onClick={() => setModalVeiculo(null)} disabled={isSubmitting} className={btnCancelar}>Cancelar</button>
                            <button type="submit" disabled={isSubmitting} className={btnSalvar}>{isSubmitting ? <>{renderLoadingIcon()} Salvando...</> : 'Salvar Veículo'}</button>
                        </div>
                    </form>
                </ModalInterno>
            )}
        </>
    );

    // ==========================================
    // VISÃO 1: LISTAGEM DA FROTA (DASHBOARD)
    // ==========================================
    if (!veiculoSelecionado) {
        return (
            <div className="p-4 md:p-6 space-y-6 w-full max-w-7xl mx-auto pb-24 relative animate-fade-in">
                {ModalEConfirmacoesBase()}

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 md:p-6 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-colors">
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                            <Bike className="w-5 h-5" strokeWidth={2} />
                        </div>
                        <div>
                            <h1 className="text-xl md:text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
                                Minha Garagem
                            </h1>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                Selecione um veículo para auditar histórico mecânico e financeiro.
                            </p>
                        </div>
                    </div>
                    <div className="w-full md:w-auto shrink-0 flex flex-col sm:flex-row items-center justify-start sm:justify-end gap-3 mt-2 md:mt-0">
                        <button type="button" onClick={() => setTelaAtiva('dashboard')} className="w-full sm:w-auto bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold py-3 md:py-2.5 px-4 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-sm transition-colors cursor-pointer shadow-sm border border-transparent dark:border-slate-700 active:scale-[0.98] flex items-center justify-center gap-2">
                            <ArrowLeft className="w-4 h-4" strokeWidth={2} /> Painel Principal
                        </button>
                        <button type="button" onClick={() => { setTipoVeiculoForm('proprio'); setModalVeiculo('novo'); }} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 md:py-2.5 px-4 rounded-lg text-sm transition-colors cursor-pointer shadow-md flex items-center justify-center gap-2 active:scale-[0.98]">
                            <Plus className="w-4 h-4" strokeWidth={2.5} /> Novo Veículo
                        </button>
                    </div>
                </div>

                {garagem && <button type="button" onClick={e => garagem.abrirCalendarioGasolina(e)} className="w-full text-left bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl p-4 text-blue-800 dark:text-blue-200">
                    <span className="font-bold flex items-center gap-2"><Calendar className="w-5 h-5" /> Planejamento de combustível</span>
                    <span className="block text-sm mt-1">Configure dias e valor padrão. Antecipe, cancele ou ajuste cada abastecimento do veículo.</span>
                </button>}

                {carregando ? (
                    <div className="text-center py-20 text-slate-400 dark:text-slate-500 animate-pulse font-bold">Carregando frota do banco de dados...</div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
                        <button type="button" onClick={() => { setTipoVeiculoForm('proprio'); setModalVeiculo('novo'); }} className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 flex flex-col items-center justify-center gap-4 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 transition-all group cursor-pointer active:scale-[0.98]">
                            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30 transition-colors">
                                <Plus className="w-7 h-7 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:scale-110 transition-transform" strokeWidth={2} />
                            </div>
                            <span className="text-sm font-bold text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">Cadastrar Novo Veículo</span>
                        </button>

                        {veiculos.map(v => (
                            <div key={v.id} className={`bg-white dark:bg-slate-800 rounded-xl shadow-sm border dark:border-slate-700 hover:shadow-md hover:-translate-y-1 transition-all duration-200 flex flex-col ${v.tipo === 'convidado' ? 'border-amber-200 dark:border-amber-800/50' : ''}`}>
                                <div role="button" tabIndex={0} onClick={() => carregarDashboard(v)} className="p-6 cursor-pointer flex-1 flex flex-col active:scale-[0.98] transition-transform">
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="w-14 h-14 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center shadow-inner border border-slate-100 dark:border-slate-800/50">
                                            {v.tipo === 'convidado' ? <Users className="w-6 h-6 text-amber-500" strokeWidth={2} /> : <Car className="w-6 h-6 text-blue-500" strokeWidth={2} />}
                                        </div>
                                        <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded shadow-sm ${v.tipo === 'convidado' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800' : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'}`}>
                                            {v.tipo === 'convidado' ? 'Convidado' : 'Próprio'}
                                        </span>
                                    </div>
                                    <h3 className="font-black text-slate-800 dark:text-slate-100 text-lg leading-tight truncate">{v.modelo}</h3>

                                    {v.tipo === 'convidado' ? (
                                        <p className="text-xs font-semibold text-amber-600 dark:text-amber-500 mt-2 bg-amber-50 dark:bg-amber-900/10 inline-block px-2 py-1 rounded">Veículo de terceiros</p>
                                    ) : (
                                        <div className="mt-auto pt-4 space-y-1">
                                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Odômetro Atual</p>
                                            <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{Number(v.km_atual).toLocaleString('pt-BR')} <span className="text-sm font-bold text-indigo-400 dark:text-indigo-600">km</span></p>
                                            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase mt-1">Ano Fab/Mod: {v.ano_fabricacao}/{v.ano_modelo}</p>
                                        </div>
                                    )}
                                </div>
                                <div className="border-t border-slate-100 dark:border-slate-700 flex bg-slate-50 dark:bg-slate-900/50 rounded-b-xl">
                                    <button type="button" onClick={() => { setTipoVeiculoForm(v.tipo || 'proprio'); setModalVeiculo(v); }} className="flex-1 py-3.5 md:py-3 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-slate-800 transition-colors cursor-pointer rounded-bl-xl active:bg-blue-200 dark:active:bg-slate-700 flex items-center justify-center gap-1.5"><Pencil className="w-3.5 h-3.5" strokeWidth={2} /> Editar</button>
                                    <div className="w-px bg-slate-200 dark:bg-slate-700/50 my-2"></div>
                                    <button type="button" onClick={() => solicitarExclusaoVeiculo(v.id)} className="flex-1 py-3.5 md:py-3 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors cursor-pointer rounded-br-xl active:bg-rose-200 dark:active:bg-rose-800 flex items-center justify-center gap-1.5"><Trash2 className="w-3.5 h-3.5" strokeWidth={2} /> Excluir</button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    const kmAtual = Number(veiculoSelecionado.km_atual);

    // ==========================================
    // VISÃO 2: DASHBOARD DO VEÍCULO (Selecionado)
    // ==========================================
    return (
        <div className="p-4 md:p-6 space-y-6 w-full max-w-7xl mx-auto pb-24 relative animate-fade-in">
            {ModalEConfirmacoesBase()}

            {/* MODAL: ITEM DE DESGASTE */}
            {modalItem && (
                <ModalInterno titulo={modalItem === 'novo' ? 'Novo Rastreio de Peça' : 'Editar Rastreio'} onFechar={() => !isSubmitting && setModalItem(null)}>
                    <form onSubmit={salvarItem} className="space-y-5">
                        <div className="bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-200 dark:border-indigo-800/30 rounded-lg p-3 mb-2 flex items-center justify-between shadow-sm">
                            <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-widest">Odômetro Mestre</span>
                            <span className="font-black text-indigo-800 dark:text-indigo-300">{kmAtual.toLocaleString('pt-BR')} km</span>
                        </div>
                        <div><label className={labelCls}>Nome da Peça / Fluido</label><input name="nome" defaultValue={modalItem !== 'novo' ? modalItem.nome : ''} placeholder="Ex: Óleo de Motor, Lona de Freio..." required className={inputCls} /></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className={labelCls}>Vida Útil (km)</label><input name="intervalo_km" type="number" defaultValue={modalItem !== 'novo' ? modalItem.intervalo_km : ''} placeholder="Ex: 1000" required className={inputCls} /></div>
                            <div><label className={labelCls}>Última Troca (km)</label><input name="km_ultima_troca" type="number" defaultValue={modalItem !== 'novo' ? modalItem.km_ultima_troca : kmAtual} required className={`${inputCls} font-bold`} /></div>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">O sistema calculará quando a próxima troca deve ocorrer baseando-se no Odômetro Mestre da garagem.</p>

                        <div className="flex gap-3 pt-3 mt-2">
                            <button type="button" onClick={() => setModalItem(null)} disabled={isSubmitting} className={btnCancelar}>Cancelar</button>
                            <button type="submit" disabled={isSubmitting} className={btnSalvar}>{isSubmitting ? <>{renderLoadingIcon()} Salvando...</> : 'Salvar Rastreador'}</button>
                        </div>
                    </form>
                </ModalInterno>
            )}

            {/* MODAL: REGISTRO HISTÓRICO MANUAL */}
            {modalTroca && (
                <ModalInterno titulo={`Registrar troca: ${modalTroca.item.nome}`} onFechar={() => !isSubmitting && setModalTroca(null)}>
                    <form onSubmit={registrarTroca} className="space-y-4">
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            O ciclo anterior começou aos {Number(modalTroca.item.km_ultima_troca).toLocaleString('pt-BR')} km.
                            A troca entra no Histórico Clínico e inicia um novo ciclo.
                        </p>
                        <div>
                            <label htmlFor="km-da-troca" className={labelCls}>Odômetro no momento da troca (km)</label>
                            <input id="km-da-troca" type="text" inputMode="decimal" required value={modalTroca.km}
                                onChange={e => setModalTroca(atual => ({ ...atual, km: formatarQuilometragemCampo(e.target.value), erro: '' }))}
                                className={inputCls} disabled={isSubmitting} />
                        </div>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Distância do ciclo anterior: {Math.max(0, numeroQuilometragem(modalTroca.km) - Number(modalTroca.item.km_ultima_troca)).toLocaleString('pt-BR')} km
                        </p>
                        {modalTroca.erro && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{modalTroca.erro}</p>}
                        <div className="flex gap-2">
                            <button type="button" disabled={isSubmitting} onClick={() => setModalTroca(null)} className={btnCancelar}>Cancelar</button>
                            <button type="submit" disabled={isSubmitting} className={btnSalvar}>Confirmar troca</button>
                        </div>
                    </form>
                </ModalInterno>
            )}

            {modalManutencao && (
                <ModalInterno titulo={modalManutencao === 'novo' ? 'Registrar Intervenção' : 'Editar Registro'} onFechar={() => !isSubmitting && setModalManutencao(null)}>
                    <form onSubmit={salvarManutencao} className="space-y-5">
                        <div><label className={labelCls}>Resumo do Serviço</label><input name="descricao" defaultValue={modalManutencao !== 'novo' ? modalManutencao.descricao : ''} placeholder="Ex: Aperto da corrente, Troca de fusível..." required className={inputCls} /></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className={labelCls}>Data</label><input name="data_registro" type="date" defaultValue={modalManutencao !== 'novo' ? modalManutencao.data_registro?.split('T')[0] : new Date().toISOString().split('T')[0]} required className={inputCls} /></div>
                            <div><label className={labelCls}>KM na Época (Opcional)</label><input name="km_registro" type="number" step="any" defaultValue={modalManutencao !== 'novo' ? modalManutencao.km_registro : ''} placeholder={kmAtual} readOnly={modalManutencao.km_ciclo != null} className={inputCls} /></div>
                        </div>
                        <div>
                            <label className={labelCls}>Diagnóstico / Observações</label>
                            <textarea name="observacao" defaultValue={modalManutencao !== 'novo' ? modalManutencao.observacao : ''} placeholder="Descreva os problemas encontrados ou detalhes técnicos da peça instalada..." rows={3} className={inputCls + " resize-none"} />
                        </div>
                        <div className="flex gap-3 pt-3 mt-2">
                            <button type="button" onClick={() => setModalManutencao(null)} disabled={isSubmitting} className={btnCancelar}>Cancelar</button>
                            <button type="submit" disabled={isSubmitting} className={btnSalvar}>{isSubmitting ? <>{renderLoadingIcon()} Registrando...</> : 'Salvar no Histórico'}</button>
                        </div>
                    </form>
                </ModalInterno>
            )}

            {modalAbastecimento && (
                <ModalInterno titulo="Registrar abastecimento" onFechar={() => !isSubmitting && setModalAbastecimento(false)}>
                    <form onSubmit={salvarAbastecimento} onInput={(e) => {
                        const { name, value } = e.target;
                        if (['litros', 'modo', 'transacaoId'].includes(name)) setRascunhoAbastecimento(prev => ({ ...prev, [name]: value }));
                    }} className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <div><label className={labelCls}>Data</label><input name="data" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required className={inputCls} /></div>
                            <div><label className={labelCls}>Quilometragem (km)</label><input name="odometro" type="text" inputMode="decimal" required value={rascunhoAbastecimento.odometro} onChange={e => setRascunhoAbastecimento(prev => ({ ...prev, odometro: formatarQuilometragemCampo(e.target.value) }))} placeholder="0" className={inputCls} /></div>
                            <div><label className={labelCls}>{rascunhoAbastecimento.modo === 'vincular' && rascunhoAbastecimento.campoBase === 'precoLitro' ? 'Litros (calculado)' : 'Litros'}</label><input name="litros" type="number" min="0.01" step="0.001" required={rascunhoAbastecimento.modo === 'criar'} value={litrosRascunho} onChange={e => setRascunhoAbastecimento(prev => ({ ...prev, litros: e.target.value, campoBase: 'litros' }))} className={inputCls} /></div>
                            <div><label className={labelCls}>{rascunhoAbastecimento.modo === 'vincular' && rascunhoAbastecimento.campoBase === 'litros' ? 'Preço por litro (calculado)' : 'Preço por litro (R$)'}</label><input name="precoLitro" type="text" inputMode="numeric" required={rascunhoAbastecimento.modo === 'criar'} value={precoLitroRascunho} onChange={e => setRascunhoAbastecimento(prev => ({ ...prev, precoLitro: formatarCampoMonetario(e.target.value), campoBase: 'precoLitro' }))} placeholder="0,00" className={inputCls} /></div>
                        </div>
                        <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-3 flex justify-between items-center"><span className="text-xs font-bold text-blue-800 dark:text-blue-300">{rascunhoAbastecimento.modo === 'vincular' ? 'Valor do lançamento vinculado' : 'Total calculado'}</span><strong className="text-lg text-blue-700 dark:text-blue-300">{formatarMoeda(totalRascunho)}</strong></div>
                        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300"><input name="tanqueCheio" type="checkbox" className="accent-blue-600" /> Tanque cheio <span className="text-[10px] font-normal text-slate-500">(parcial não entra no km/L)</span></label>
                        <div><label className={labelCls}>Como registrar no Extrato</label><select name="modo" value={rascunhoAbastecimento.modo} onChange={e => { setRascunhoAbastecimento(prev => ({ ...prev, modo: e.target.value, transacaoId: '' })); setSeletorLancamentoAberto(false); }} className={inputCls}><option value="criar">Criar novo lançamento</option><option value="vincular">Vincular lançamento já criado</option></select></div>
                        {rascunhoAbastecimento.modo === 'vincular' ? (
                            <div><label className={labelCls}>Lançamento existente</label><input type="hidden" name="transacaoId" value={rascunhoAbastecimento.transacaoId} /><div className="relative"><button type="button" aria-expanded={seletorLancamentoAberto} onClick={() => setSeletorLancamentoAberto(aberto => !aberto)} className={`${inputCls} flex w-full items-center justify-between text-left`}><span className={rascunhoAbastecimento.transacaoId ? 'text-slate-800 dark:text-slate-100' : 'text-slate-500'}>{rascunhoAbastecimento.transacaoId ? (() => { const t = lancamentosParaVinculo.find(item => item.id === rascunhoAbastecimento.transacaoId); return t ? `${t.descricao} · ${formatarData(t.dataCompra)} · ${formatarMoeda(t.valorParcela)}` : 'Selecione uma despesa deste veículo'; })() : 'Selecione uma despesa deste veículo'}</span><ChevronRight className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${seletorLancamentoAberto ? 'rotate-90' : ''}`} /></button>{seletorLancamentoAberto && <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-950 custom-scrollbar">{lancamentosParaVinculo.length ? lancamentosParaVinculo.map(t => <button key={t.id} type="button" onClick={() => { setRascunhoAbastecimento(prev => ({ ...prev, transacaoId: t.id })); setSeletorLancamentoAberto(false); }} className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-blue-50 dark:hover:bg-slate-800"><span className="block font-semibold text-slate-800 dark:text-slate-100">{t.descricao}</span><span className="block text-xs text-slate-500">{formatarData(t.dataCompra)} · {formatarMoeda(t.valorParcela)}</span></button>) : <p className="px-3 py-2 text-sm text-slate-500">Nenhuma despesa disponível para este veículo.</p>}</div>}</div><p className="text-[10px] text-slate-500 mt-1">Informe os litros ou o preço por litro: o outro campo é calculado pelo valor do lançamento. A escolha explícita evita classificar combustível apenas pelo texto.</p></div>
                        ) : <>
                            <div><label className={labelCls}>Categoria de combustível</label><select name="categoriaId" defaultValue={categoriaPlanejada} className={inputCls}><option value="">Usar categoria do planejamento</option>{(garagem?.planoMes?.categorias || []).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
                            <div className="grid grid-cols-2 gap-3"><div><label className={labelCls}>Forma de pagamento</label><select name="formaPagamento" defaultValue="pix" className={inputCls}><option value="pix">PIX</option><option value="dinheiro">Dinheiro</option><option value="debito">Débito</option>{cartoes.map(c => <option key={c.id} value={`credito_${c.id}`}>Crédito — {c.nome}</option>)}</select></div><div><label className={labelCls}>Status</label><select name="status" defaultValue="pago" className={inputCls}><option value="pago">Pago</option><option value="pendente">Pendente</option></select></div></div>
                        </>}
                        <div><label className={labelCls}>Observação (opcional)</label><textarea name="observacao" rows="2" className={inputCls} /></div>
                        <div className="flex gap-3 pt-2"><button type="button" onClick={() => { setSeletorLancamentoAberto(false); setModalAbastecimento(false); }} className={btnCancelar}>Cancelar</button><button type="submit" disabled={isSubmitting} className={btnSalvar}>{isSubmitting ? 'Salvando...' : 'Salvar abastecimento'}</button></div>
                    </form>
                </ModalInterno>
            )}

            {/* CABEÇALHO DO VEÍCULO ESPECÍFICO */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 md:p-6 rounded-2xl shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 transition-colors">
                <div className="flex items-center gap-4 w-full lg:w-auto">
                    <button type="button" onClick={() => setVeiculoSelecionado(null)} className="w-12 h-12 flex items-center justify-center bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700 shadow-sm shrink-0 active:scale-95"><ArrowLeft className="w-5 h-5" strokeWidth={2.25} /></button>
                    <div className="min-w-0">
                        <h1 className="text-xl md:text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 truncate tracking-tight">
                            {veiculoSelecionado.tipo === 'convidado' ? <Users className="w-5 h-5 shrink-0 text-amber-500" strokeWidth={2} /> : <Car className="w-5 h-5 shrink-0 text-blue-500" strokeWidth={2} />} {veiculoSelecionado.modelo}
                        </h1>
                        {veiculoSelecionado.tipo === 'convidado' ? (
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Veículo de uso esporádico (Terceiros)</p>
                        ) : (
                            <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 text-[10px] font-black uppercase px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">{Number(kmAtual).toLocaleString('pt-BR')} km</span>
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Ano: {veiculoSelecionado.ano_fabricacao}/{veiculoSelecionado.ano_modelo}</span>
                            </div>
                        )}
                    </div>
                </div>
                <div className="w-full lg:w-auto shrink-0 flex flex-col sm:flex-row items-center gap-3">
                    <button type="button" onClick={() => { setTipoVeiculoForm(veiculoSelecionado.tipo || 'proprio'); setModalVeiculo(veiculoSelecionado); }} className="w-full sm:w-auto bg-slate-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 px-5 py-3 md:py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer shadow-sm active:scale-[0.98] flex items-center justify-center gap-2">
                        <Pencil className="w-4 h-4" strokeWidth={2} /> Atualizar KM / Editar
                    </button>
                    <button type="button" onClick={() => setTelaAtiva('dashboard')} className="w-full sm:w-auto bg-slate-800 dark:bg-slate-700 text-white border border-slate-800 dark:border-slate-600 hover:bg-slate-900 dark:hover:bg-slate-600 px-5 py-3 md:py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer shadow-sm active:scale-[0.98]">
                        Ir para Dashboard Central
                    </button>
                </div>
            </div>

            {/* GRADES E PAINÉIS DE DADOS */}
            <div className={`grid grid-cols-1 ${veiculoSelecionado.tipo !== 'convidado' ? 'lg:grid-cols-2' : ''} gap-5 md:gap-6`}>

                {/* BLOCO: ODÔMETRO DE DESGASTE PREDITIVO (Apenas Veículos Próprios) */}
                {veiculoSelecionado.tipo !== 'convidado' && (
                    <div className="bg-white dark:bg-slate-800 p-5 md:p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors flex flex-col lg:h-[560px]">
                        <div className="shrink-0 min-h-[84px] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                            <div>
                                <h2 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest flex items-center gap-2"><Settings className="w-4 h-4" strokeWidth={2} /> Rastreador de Peças</h2>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 uppercase font-bold">Baseado no odômetro atual ({kmAtual.toLocaleString()}km)</p>
                            </div>
                            <div className="flex items-center w-full sm:w-auto bg-slate-100 dark:bg-slate-900/80 p-1.5 rounded-lg border border-transparent dark:border-slate-700">
                                <button type="button" onClick={() => setModoBarras('pct')} className={`flex-1 sm:flex-none px-4 py-2 sm:py-1.5 rounded-md text-xs sm:text-[10px] uppercase font-bold transition-colors cursor-pointer ${modoBarras === 'pct' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>Visualizar %</button>
                                <button type="button" onClick={() => setModoBarras('km')} className={`flex-1 sm:flex-none px-4 py-2 sm:py-1.5 rounded-md text-xs sm:text-[10px] uppercase font-bold transition-colors cursor-pointer ${modoBarras === 'km' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>Visualizar KM</button>
                            </div>
                        </div>

                        {itens.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center py-10 px-4 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900/30">
                                <Wrench className="w-9 h-9 opacity-50 mb-3 text-slate-400 dark:text-slate-600" strokeWidth={1.5} />
                                <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Sem rastreio ativo</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">Cadastre o óleo do motor, filtro de ar ou velas para que o painel avise a hora exata da troca.</p>
                                <button type="button" onClick={() => setModalItem('novo')} className="mt-5 text-white bg-blue-600 hover:bg-blue-700 font-bold text-sm py-2.5 px-6 rounded-lg cursor-pointer transition-colors shadow-sm active:scale-95 flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" strokeWidth={2.5} /> Iniciar Rastreamento</button>
                            </div>
                        ) : (
                            <div className="space-y-4 flex-1 min-h-[240px] lg:min-h-0 overflow-y-auto custom-scrollbar pr-1 md:pr-2">
                                {itens.sort((a, b) => calcularDesgasteItem(b, kmAtual).percentualReal - calcularDesgasteItem(a, kmAtual).percentualReal).map(item => {
                                    const desgaste = calcularDesgasteItem(item, kmAtual);
                                    const { intervalo, percentualExibido: pct, kmRestantes, kmAcimaDaTroca, vencido } = desgaste;

                                    // Sistema Semafórico de Cores Preditivas
                                    const isCritico = vencido || pct >= 90;
                                    const isAlerta = pct >= 70 && !isCritico;
                                    const corBarra = isCritico ? 'bg-rose-500 dark:bg-rose-600 shadow-[0_0_10px_rgba(225,29,72,0.6)]' : isAlerta ? 'bg-amber-400 dark:bg-amber-500' : 'bg-emerald-500 dark:bg-emerald-600';
                                    const corTexto = isCritico ? 'text-rose-600 dark:text-rose-400' : isAlerta ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400';
                                    const bgCard = isCritico ? 'bg-rose-50/50 dark:bg-rose-900/10 border-rose-200 dark:border-rose-800/50' : 'bg-white dark:bg-slate-900/40 border-slate-200 dark:border-slate-700';

                                    return (
                                        <div key={item.id} className={`border rounded-xl p-4 md:p-5 shadow-sm transition-colors relative overflow-hidden ${bgCard}`}>
                                            {isCritico && <div className="absolute top-0 right-0 w-16 h-16 bg-rose-500/10 dark:bg-rose-500/5 rounded-bl-full pointer-events-none"></div>}

                                            <div className="flex justify-between items-center mb-3.5 relative z-10">
                                                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 min-w-0 pr-2">
                                                    <span className="font-black text-slate-800 dark:text-slate-100 text-sm md:text-base tracking-tight truncate">{item.nome}</span>
                                                    {isCritico && <span className="inline-flex w-max items-center gap-1 text-[9px] uppercase bg-rose-600 text-white font-black px-2 py-0.5 rounded shadow-sm animate-pulse"><AlertTriangle className="w-2.5 h-2.5" strokeWidth={2.5} /> Troca Imediata</span>}
                                                </div>
                                                <div className="flex items-center gap-4 shrink-0">
                                                    <span className={`text-base md:text-lg font-black tracking-tighter ${corTexto}`}>
                                                        {modoBarras === 'pct' ? `${pct.toFixed(0)}%` : vencido ? `${kmAcimaDaTroca.toLocaleString('pt-BR')} km acima da troca prevista` : `${kmRestantes.toLocaleString('pt-BR')} km`}
                                                    </span>
                                                    <div className="flex gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
                                                        <button type="button" onClick={() => setModalItem(item)} className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Editar Intervalo/KM"><Pencil className="w-3.5 h-3.5" strokeWidth={2} /></button>
                                                        <button type="button" onClick={() => solicitarExclusaoItem(item.id)} className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer rounded hover:bg-slate-200 dark:hover:bg-slate-700" title="Excluir Rastreio"><Trash2 className="w-3.5 h-3.5" strokeWidth={2} /></button>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="w-full bg-slate-200 dark:bg-slate-950 rounded-full h-3 overflow-hidden shadow-inner relative z-10 border border-slate-300 dark:border-slate-800">
                                                <div className={`${corBarra} h-full rounded-full transition-all duration-1000 ease-out`} style={{ width: `${pct}%` }} />
                                            </div>
                                            <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mt-3 relative z-10">
                                                <span>Trocou em: <strong className="text-slate-700 dark:text-slate-300">{Number(item.km_ultima_troca).toLocaleString('pt-BR')} km</strong></span>
                                                <span>Vida Útil: <strong className="text-slate-700 dark:text-slate-300">{intervalo.toLocaleString('pt-BR')} km</strong></span>
                                            </div>
                                            <button type="button" aria-label={`Registrar troca de ${item.nome}`}
                                                onClick={() => setModalTroca({ item, km: kmAtual.toLocaleString('pt-BR'), erro: '' })}
                                                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-950 focus-visible:outline-2">
                                                <Wrench className="h-3.5 w-3.5" aria-hidden="true" /> Registrar troca
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <button type="button" onClick={() => setModalItem('novo')} className="shrink-0 mt-5 w-full border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 font-bold py-3.5 md:py-3 rounded-xl text-sm transition-all cursor-pointer shadow-sm active:scale-[0.98] flex items-center justify-center gap-1.5"><Plus className="w-3.5 h-3.5" strokeWidth={2.5} /> Monitorar Nova Peça</button>
                    </div>
                )}

                {/* BLOCO: LINHA DO TEMPO (TIMELINE) DE MANUTENÇÕES MANUAIS */}
                {veiculoSelecionado.tipo !== 'convidado' && (
                    <div className="bg-white dark:bg-slate-800 p-5 md:p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors flex flex-col lg:h-[560px]">
                        <div className="shrink-0 min-h-[84px] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                            <h2 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest flex items-center gap-2"><Stethoscope className="w-4 h-4" strokeWidth={2} /> Histórico Clínico</h2>
                            <button type="button" onClick={() => setModalManutencao('novo')} className="w-full sm:w-auto bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white text-xs font-bold px-5 py-3 md:py-2.5 rounded-lg transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 active:scale-95">
                                <Plus className="w-3.5 h-3.5" strokeWidth={2.5} /> Registrar Serviço
                            </button>
                        </div>

                        {manutencoes.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center py-10 px-4 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900/30">
                                <ClipboardList className="w-9 h-9 opacity-50 mb-3 text-slate-400 dark:text-slate-600" strokeWidth={1.5} />
                                <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Ficha limpa</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">Registre limpezas de bico, diagnósticos elétricos, troca de pneu ou reparos mecânicos aqui para criar um histórico valioso.</p>
                            </div>
                        ) : (
                            <div className="relative flex-1 min-h-[240px] lg:min-h-0 border-l-2 border-slate-200 dark:border-slate-700 ml-3 md:ml-4 space-y-6 pb-4 mt-2 overflow-y-auto custom-scrollbar pr-1 md:pr-2">
                                {manutencoes.map((m) => (
                                    <div key={m.id} className="relative pl-6 md:pl-8 group">
                                        {/* Ponto da Linha do Tempo */}
                                        <span className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-blue-500 border-4 border-white dark:border-slate-800 group-hover:bg-indigo-500 transition-colors shadow-sm"></span>

                                        <div className="p-4 md:p-5 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-700 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5">
                                            <div className="flex justify-between items-start gap-4 mb-2">
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-black text-slate-800 dark:text-slate-100 text-sm md:text-base leading-tight truncate">{m.descricao}</p>
                                                    <div className="flex flex-wrap items-center gap-2 mt-2">
                                                        {m.data_registro && <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded shadow-sm uppercase tracking-wider">{formatarData(m.data_registro)}</span>}
                                                        {m.km_registro && <span className="text-[9px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 px-2 py-0.5 rounded shadow-sm uppercase tracking-wider">{Number(m.km_registro).toLocaleString('pt-BR')} km</span>}
                                                    </div>
                                                    {m.km_ciclo != null && (
                                                        <p className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                            {Number(m.km_ciclo).toLocaleString('pt-BR')} km rodados no ciclo anterior
                                                            <span className="ml-1 font-normal">· Início aos {(Number(m.km_registro) - Number(m.km_ciclo)).toLocaleString('pt-BR')} km</span>
                                                        </p>
                                                    )}
                                                </div>
                                                {/* Mini menu de contexto (Hover) */}
                                                <div className="flex gap-1 shrink-0 bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                                    <button type="button" onClick={() => setModalManutencao(m)} className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer" title="Editar Registro"><Pencil className="w-3.5 h-3.5" strokeWidth={2} /></button>
                                                    <button type="button" onClick={() => solicitarExclusaoManutencao(m.id)} className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer" title="Excluir Registro"><Trash2 className="w-3.5 h-3.5" strokeWidth={2} /></button>
                                                </div>
                                            </div>
                                            {m.observacao && (
                                                <div className="mt-3 bg-white dark:bg-slate-800/80 p-3 rounded-lg border border-slate-100 dark:border-slate-700/50 shadow-inner">
                                                    <p className="text-xs font-medium text-slate-600 dark:text-slate-400 italic leading-relaxed whitespace-pre-wrap">{m.observacao}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {veiculoSelecionado.tipo !== 'convidado' && (
                    <div className="bg-white dark:bg-slate-800 p-5 md:p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
                        <div className="mb-4"><h2 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest flex items-center gap-2"><Bike className="w-4 h-4" /> Consumo de combustível</h2><p className="text-[10px] text-slate-500 mt-1">Calculado apenas entre abastecimentos de tanque cheio.</p></div>
                        {!consumoCombustivel ? <p className="text-sm text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-5 text-center">Carregando dados técnicos de consumo...</p> : <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-3"><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Último abastecimento</span><strong className="block text-sm text-slate-800 dark:text-slate-100 mt-1">{consumoCombustivel.ultimo_abastecimento ? `${formatarData(consumoCombustivel.ultimo_abastecimento.data_abastecimento)} · ${formatarMoeda(consumoCombustivel.ultimo_abastecimento.valor_total)}` : 'Nenhum registro'}</strong></div>
                                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-3"><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Km/L médio</span><strong className="block text-sm text-slate-800 dark:text-slate-100 mt-1">{consumoCombustivel.km_por_litro_medio === null ? 'Dados insuficientes' : `${Number(consumoCombustivel.km_por_litro_medio).toLocaleString('pt-BR')} km/L`}</strong></div>
                                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-3"><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Custo médio por km</span><strong className="block text-sm text-slate-800 dark:text-slate-100 mt-1">{consumoCombustivel.custo_medio_por_km === null ? 'Dados insuficientes' : formatarMoeda(consumoCombustivel.custo_medio_por_km)}</strong></div>
                                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-3"><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Custo médio por dia útil</span><strong className="block text-sm text-slate-800 dark:text-slate-100 mt-1">{consumoCombustivel.custo_medio_diario === null ? 'Dados insuficientes' : formatarMoeda(consumoCombustivel.custo_medio_diario)}</strong><span className="block text-[10px] text-slate-500 mt-1">{consumoCombustivel.dias_uteis_observados ? `${consumoCombustivel.dias_uteis_observados} dias úteis em Aracaju/SE` : 'Sem período útil observado'}</span></div>
                                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-3"><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Preço médio por litro</span><strong className="block text-sm text-slate-800 dark:text-slate-100 mt-1">{consumoCombustivel.preco_medio_por_litro === null ? 'Dados insuficientes' : `${formatarMoeda(consumoCombustivel.preco_medio_por_litro)}/L`}</strong></div>
                                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-3"><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Desde o último tanque cheio</span><strong className="block text-sm text-slate-800 dark:text-slate-100 mt-1">{consumoCombustivel.distancia_desde_ultimo_abastecimento_km === null ? 'Dados insuficientes' : `${Number(consumoCombustivel.distancia_desde_ultimo_abastecimento_km).toLocaleString('pt-BR')} km`}</strong></div>
                                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 p-3"><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Último consumo x média anterior</span><strong className="block text-sm text-slate-800 dark:text-slate-100 mt-1">{consumoCombustivel.variacao_ultimo_consumo_percentual === null ? 'Ainda sem média anterior' : `${consumoCombustivel.variacao_ultimo_consumo_percentual > 0 ? '+' : ''}${Number(consumoCombustivel.variacao_ultimo_consumo_percentual).toLocaleString('pt-BR')}%`}</strong></div>
                            </div>
                            {!consumoCombustivel.dados_suficientes && <p className="text-xs text-slate-500 mt-3">{consumoCombustivel.motivo_insuficiencia}</p>}
                        </>}
                    </div>
                )}

                {veiculoSelecionado.tipo !== 'convidado' && (
                    <div className="bg-white dark:bg-slate-800 p-5 md:p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4"><div><h2 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest flex items-center gap-2"><Bike className="w-4 h-4" /> Abastecimentos</h2><p className="text-[10px] text-slate-500 mt-1">Histórico técnico vinculado ao Extrato.</p></div><button type="button" onClick={() => { setRascunhoAbastecimento({ odometro: formatarQuilometragemCampo(kmAtual), litros: '', precoLitro: '', modo: 'criar', transacaoId: '', campoBase: '' }); setSeletorLancamentoAberto(false); setModalAbastecimento(true); }} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition-colors flex justify-center items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Registrar abastecimento</button></div>
                        {abastecimentos.length > 0 && <div className="flex gap-2 mb-3" role="group" aria-label="Período do histórico de abastecimentos">{[{ id: '30', nome: '30 dias' }, { id: '90', nome: '3 meses' }, { id: 'todo', nome: 'Todo histórico' }].map(periodo => <button key={periodo.id} type="button" onClick={() => setPeriodoAbastecimentos(periodo.id)} className={`rounded-md px-2.5 py-1.5 text-[10px] font-bold transition-colors ${periodoAbastecimentos === periodo.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600'}`}>{periodo.nome}</button>)}</div>}
                        {abastecimentos.length === 0 ? <p className="text-sm text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-6 text-center">Nenhum abastecimento técnico registrado.</p> : abastecimentosVisiveis.length === 0 ? <p className="text-sm text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-6 text-center">Nenhum abastecimento neste período.</p> : <div className="space-y-2 max-h-[330px] overflow-y-auto custom-scrollbar">{abastecimentosVisiveis.map(a => <div key={a.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700"><div className="flex justify-between gap-3"><strong className="text-sm text-slate-800 dark:text-slate-100">{formatarData(a.data_abastecimento)} · {Number(a.odometro).toLocaleString('pt-BR')} km</strong><div className="flex items-center gap-2"><span className="font-black text-rose-600">{formatarMoeda(a.valor_total)}</span><button type="button" onClick={() => solicitarExclusaoAbastecimento(a)} className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer" title="Excluir abastecimento"><Trash2 className="w-3.5 h-3.5" strokeWidth={2} /></button></div></div><p className="text-[11px] text-slate-500 mt-1">{Number(a.litros).toLocaleString('pt-BR')} L · {formatarMoeda(a.preco_litro)}/L · {a.tanque_cheio ? (a.km_por_litro ? `${a.km_por_litro} km/L` : 'tanque cheio') : 'abastecimento parcial'}</p>{a.observacao && <p className="text-[11px] text-slate-500 italic mt-1">{a.observacao}</p>}</div>)}</div>}
                    </div>
                )}

                {/* BLOCO: LANÇAMENTOS FINANCEIROS ATRELADOS (Para Próprios e Convidados) */}
                <div className={`bg-white dark:bg-slate-800 p-5 md:p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 transition-colors flex flex-col lg:h-[560px] ${veiculoSelecionado.tipo === 'convidado' ? 'lg:col-span-2' : 'lg:col-span-2 xl:col-span-2'}`}>
                    <div className="shrink-0 min-h-[84px]">
                        <div className="flex items-center justify-between gap-3 mb-1">
                            <h2 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest flex items-center gap-2"><Wallet className="w-4 h-4" strokeWidth={2} /> Custos Associados (Extrato)</h2>
                            <div className="flex items-center gap-1 shrink-0" aria-label="Navegação de mês dos custos associados">
                                <button type="button" onClick={() => mudarCompetenciaCustos(-1)} className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" aria-label="Mês anterior dos custos" title="Mês anterior"><ChevronLeft className="w-4 h-4" /></button>
                                <span className="min-w-[102px] text-center text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">{tituloCompetenciaCustos}</span>
                                <button type="button" onClick={() => mudarCompetenciaCustos(1)} className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" aria-label="Próximo mês dos custos" title="Próximo mês"><ChevronRight className="w-4 h-4" /></button>
                            </div>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">Despesas do Extrato vinculadas a este veículo no mês selecionado.</p>
                    </div>

                    {custosVeiculoNoMes.length === 0 ? (
                        <div className="text-center py-10 px-4 text-slate-400 dark:text-slate-500 text-sm border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl font-semibold bg-slate-50 dark:bg-slate-900/30">
                            <CreditCard className="w-9 h-9 opacity-50 mb-3 mx-auto text-slate-400 dark:text-slate-600" strokeWidth={1.5} />
                            <p>Nenhuma despesa deste veículo em {tituloCompetenciaCustos}.</p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2 font-normal">Use as setas para consultar os custos de outros meses.</p>
                        </div>
                    ) : (
                        <div className="flex-1 min-h-[240px] lg:min-h-0 overflow-y-auto custom-scrollbar pr-1 md:pr-2 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
                            {custosVeiculoNoMes.map(t => (
                                <div key={t.id} className="flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 transition-all hover:shadow-md hover:border-blue-300 dark:hover:border-blue-800">
                                    <div className="min-w-0 flex-1 pr-4">
                                        <p className="font-bold text-sm text-slate-800 dark:text-slate-200 truncate leading-tight">{t.descricao}</p>
                                        <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-1.5 uppercase tracking-wider flex items-center gap-1.5">
                                            <span className="inline-flex items-center gap-1"><Calendar className="w-3 h-3" strokeWidth={2.25} /> {formatarData(t.dataCompra)}</span>
                                            {t.km_moto && <span className="inline-flex items-center gap-1 bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300"><Bike className="w-2.5 h-2.5" strokeWidth={2.5} /> {Number(t.km_moto).toLocaleString('pt-BR')} km</span>}
                                        </p>
                                    </div>
                                    <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                                        <p className="font-black text-base text-rose-600 dark:text-rose-400">{formatarMoeda(t.valorParcela)}</p>
                                        <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow-sm ${t.status === 'pago' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50'}`}>{t.status}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}
