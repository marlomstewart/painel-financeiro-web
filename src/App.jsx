import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { RefreshCw, Cloud, CloudOff } from 'lucide-react'; // 🔥 Importação dos ícones adicionada
import { Modal } from './components/Modal';
import { Login } from './components/Login';
import { TrocaSenha } from './components/TrocaSenha';
import { Sidebar } from './components/Sidebar';
import { Tutorial } from './components/Tutorial';
import { recarregarPorChunkDesatualizado } from './utils/pwaUpdate';

// Telas roteadas por `telaAtiva` — carregadas sob demanda (code splitting), já que num único
// acesso o usuário normalmente só visita 2-3 dessas telas. Login/TrocaSenha/Modal/Sidebar/Tutorial
// ficam eager acima porque são necessários já na primeira renderização (ou sempre montados).
const telaLazy = (carregar, exportacao) => lazy(() => carregar()
  .then(modulo => ({ default: modulo[exportacao] }))
  .catch(erro => {
    if (recarregarPorChunkDesatualizado(erro)) return new Promise(() => {});
    throw erro;
  }));

const Admin = telaLazy(() => import('./components/Admin'), 'Admin');
const Dashboard = telaLazy(() => import('./components/Dashboard'), 'Dashboard');
const Lancamentos = telaLazy(() => import('./components/Lancamentos'), 'Lancamentos');
const Garagem = telaLazy(() => import('./components/Garagem'), 'Garagem');
const Cartoes = telaLazy(() => import('./components/Cartoes'), 'Cartoes');
const MetasCategorias = telaLazy(() => import('./components/MetasCategorias'), 'MetasCategorias');
const ContasFixas = telaLazy(() => import('./components/ContasFixas'), 'ContasFixas');
const RendasFixas = telaLazy(() => import('./components/RendasFixas'), 'RendasFixas');
const Configuracoes = telaLazy(() => import('./components/Configuracoes'), 'Configuracoes');
const Dividas = telaLazy(() => import('./components/Dividas'), 'Dividas');
const Investimentos = telaLazy(() => import('./components/Investimentos'), 'Investimentos');
const CalculadoraCompra = telaLazy(() => import('./components/CalculadoraCompra'), 'CalculadoraCompra');
const Cobrancas = telaLazy(() => import('./components/Cobrancas'), 'Cobrancas');
const Ajuda = telaLazy(() => import('./components/Ajuda'), 'Ajuda');

import { useAuth } from './hooks/useAuth';
import { useGaragem } from './hooks/useGaragem';
import { useCartoesFaturas } from './hooks/useCartoesFaturas';
import { useSetup } from './hooks/useSetup';
import { useTransacoes } from './hooks/useTransacoes';
import { useDashboard } from './hooks/useDashboard';
import { useOfflineSync } from './hooks/useOfflineSync';

import { useToast } from './hooks/useToast';
import { Toast } from './components/Toast';
import { Skeleton } from './components/Skeleton';
import { montarConsultaTransacoes } from './utils/janelaTransacoes';
import { lerTelaDaURL, lerDataVisDaURL, lerRotaDeRetorno, montarURL, montarURLLogin, rotaAtual } from './utils/urlEstado';

/**
 * @constant {string} API
 * @description URL base da API consumida pela aplicação. 
 */
const API = import.meta.env.VITE_API_URL;

/**
 * @function useModal
 * @description Hook Customizado que orquestra os estados e chamadas de janelas modais.
 */
function useModal() {
  const [config, setConfig] = useState(null);
  const close = useCallback(() => setConfig(null), []);
  const alert = useCallback((message, title, opts = {}) => new Promise(resolve => setConfig({ type: 'alert', title, message, onConfirm: () => { setConfig(null); resolve(); }, onClose: () => { setConfig(null); resolve(); }, ...opts })), []);
  const confirm = useCallback((message, title, opts = {}) => new Promise(resolve => setConfig({ type: 'confirm', title, message, onConfirm: () => { setConfig(null); resolve(true); }, onCancel: () => { setConfig(null); resolve(false); }, onClose: () => { setConfig(null); resolve(false); }, ...opts })), []);
  const prompt = useCallback((message, defaultValue = '', title, opts = {}) => new Promise(resolve => setConfig({ type: 'prompt', title, message, defaultValue, onConfirm: (val) => { setConfig(null); resolve(val); }, onCancel: () => { setConfig(null); resolve(null); }, onClose: () => { setConfig(null); resolve(null); }, ...opts })), []);
  const options = useCallback((message, opts_list, title, opts = {}) => new Promise(resolve => setConfig({ type: 'options', title, message, options: opts_list, onConfirm: (val) => { setConfig(null); resolve(val); }, onCancel: () => { setConfig(null); resolve(null); }, onClose: () => { setConfig(null); resolve(null); }, ...opts })), []);
  return { config, close, setConfig, alert, confirm, prompt, options };
}

/**
 * @function App
 * @description Raiz da aplicação React. Gerencia o roteamento interno e renderização condicional.
 */
function App() {
  const modal = useModal();
  const { toasts, showToast } = useToast();
  const [carregouAPI, setCarregouAPI] = useState(false);

  const [telaAtiva, setTelaAtivaState] = useState(() => lerTelaDaURL('dashboard'));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mostrarTutorial, setMostrarTutorial] = useState(false);
  const [dataVis, setDataVis] = useState(() => lerDataVisDaURL({ mes: new Date().getMonth() + 1, ano: new Date().getFullYear() }));
  const [transacoes, setTransacoes] = useState([]);
  const [saldoCaixaCanonico, setSaldoCaixaCanonico] = useState(null);

  // Navegação com deep linking
  const setTelaAtiva = useCallback((novaTela) => {
    setTelaAtivaState(atual => {
      if (atual === novaTela) return atual;
      window.history.pushState({ tela: novaTela, dataVis }, '', montarURL(novaTela));
      return novaTela;
    });
  }, [dataVis]);

  const auth = useAuth({ API, modal, setCarregouAPI, showToast });
  const setup = useSetup({ API, getHeaders: auth.getHeaders, modal, transacoes, setTransacoes, showToast });
  const garagem = useGaragem({ API, getHeaders: auth.getHeaders, modal, temGaragem: auth.temGaragem, token: auth.token, dataVis, transacoes });
  const transacoesMes = transacoes.filter(t => t.mesReferencia === dataVis.mes && t.anoReferencia === dataVis.ano);
  const cartoesFaturas = useCartoesFaturas({ setTransacoes, transacoesMes, cartoes: setup.cartoes, contasFixas: setup.contasFixas, dataVis, API, getHeaders: auth.getHeaders, modal, showToast });
  const transacoesManager = useTransacoes({ API, getHeaders: auth.getHeaders, modal, token: auth.token, temGaragem: auth.temGaragem, transacoes, setTransacoes, categorias: setup.categorias, cartoes: setup.cartoes, garagem, showToast, saldoConciliado: auth.saldoConciliado });
  const offlineSync = useOfflineSync({ API, getHeaders: auth.getHeaders, token: auth.token, setTransacoes, showToast });
  const sincronizarFila = () => {
    if (offlineSync.semDono > 0) showToast('Há lançamentos antigos sem conta identificada guardados neste aparelho. Eles não serão enviados. Procure suporte antes de refazer.', 'error');
    offlineSync.sincronizarAgora({ forcarFalhas: true });
  };
  const fazerLogout = () => {
    setTransacoes([]);
    auth.fazerLogout();
  };
  const dashboardManager = useDashboard({ transacoes, setTransacoes, transacoesMes, categorias: setup.categorias, dataVis, setDataVis, modal, API, getHeaders: auth.getHeaders, temGaragem: auth.temGaragem, garagem, cartoes: setup.cartoes, showToast, rendasFixas: setup.rendasFixas, contasFixas: setup.contasFixas, dividas: setup.dividas, saldoConciliado: auth.saldoConciliado, saldoCaixaCanonico, salvarMetaMensal: setup.salvarMetaMensal });

  useEffect(() => {
    if (!auth.token || window.location.pathname === '/login') return;
    window.history.replaceState({ tela: telaAtiva, dataVis }, '', montarURL(telaAtiva));
  }, [auth.token, telaAtiva, dataVis.mes, dataVis.ano]);

  // A guarda fica no nível da SPA para que um acesso direto, uma recarga e a expiração
  // detectada durante o carregamento obedeçam ao mesmo contrato de retorno pós-login.
  useEffect(() => {
    const estaNoLogin = window.location.pathname === '/login';

    if (!auth.token) {
      if (!estaNoLogin && window.location.pathname !== '/') {
        window.history.replaceState(null, '', montarURLLogin(rotaAtual()));
      } else if (window.location.pathname === '/') {
        window.history.replaceState(null, '', montarURLLogin());
      }
      return;
    }

    if (estaNoLogin || window.location.pathname === '/') {
      const retorno = lerRotaDeRetorno();
      if (retorno) {
        window.history.replaceState(null, '', retorno);
        setTelaAtivaState(lerTelaDaURL('dashboard'));
        setDataVis(lerDataVisDaURL({ mes: new Date().getMonth() + 1, ano: new Date().getFullYear() }));
      } else {
        window.history.replaceState({ tela: 'dashboard', dataVis }, '', montarURL('dashboard'));
        setTelaAtivaState('dashboard');
      }
      return;
    }

    const urlCanonica = montarURL(telaAtiva);
    if (rotaAtual() !== urlCanonica) window.history.replaceState({ tela: telaAtiva, dataVis }, '', urlCanonica);
  }, [auth.token, telaAtiva, dataVis]);

  useEffect(() => {
    const aoNavegar = () => {
      setTelaAtivaState(lerTelaDaURL('dashboard'));
      setDataVis(window.history.state?.dataVis || lerDataVisDaURL({ mes: new Date().getMonth() + 1, ano: new Date().getFullYear() }));
    };
    window.addEventListener('popstate', aoNavegar);
    return () => window.removeEventListener('popstate', aoNavegar);
  }, []);

  useEffect(() => {
    if (telaAtiva === 'admin' && !auth.isAdmin) setTelaAtiva('dashboard');
    if (telaAtiva === 'garagem' && !auth.temGaragem) setTelaAtiva('dashboard');
  }, [telaAtiva, auth.isAdmin, auth.temGaragem, setTelaAtiva]);

  useEffect(() => {
    const applyTheme = () => {
      const tema = localStorage.getItem('theme') || 'sistema';
      const root = window.document.documentElement;
      if (tema === 'sistema') {
        if (window.matchMedia('(prefers-color-scheme: dark)').matches) root.classList.add('dark');
        else root.classList.remove('dark');
      } else if (tema === 'escuro') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };
    applyTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (!localStorage.getItem('theme') || localStorage.getItem('theme') === 'sistema') applyTheme();
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!auth.token) return;
    let sessaoAtiva = true;
    const headers = auth.getHeaders();
    const carregar = async () => {
      try {
        const [resT, resC, resCat, resR, resF, resRF, resDiv] = await Promise.all([
          fetch(`${API}/transacoes?${montarConsultaTransacoes(auth.saldoConciliado)}`, { headers }), fetch(`${API}/cartoes`, { headers }), fetch(`${API}/categorias`, { headers }), fetch(`${API}/metas-renda`, { headers }), fetch(`${API}/contas-fixas`, { headers }), fetch(`${API}/rendas-fixas`, { headers }), fetch(`${API}/dividas`, { headers })
        ]);
        if (!sessaoAtiva) return;
        if (!resT.ok) { fazerLogout(); return; }
        const [dadosT, dadosC, dadosCat, dadosR, dadosF, dadosRF, dadosDiv] = await Promise.all([resT.json(), resC.json(), resCat.json(), resR.json(), resF.json(), resRF.json(), resDiv.json()]);
        if (!sessaoAtiva) return;
        setTransacoes(dadosT); setup.setCartoes(dadosC); setup.setCategorias(dadosCat); setup.setMetasRenda(dadosR); setup.setContasFixas(dadosF); setup.setRendasFixas(dadosRF); setup.setDividas(dadosDiv);
        setCarregouAPI(true); await garagem.carregarDadosGaragem();
      } catch (err) { console.error("Erro ao sincronizar:", err); }
    };
    carregar();
    return () => { sessaoAtiva = false; };
  }, [auth.token, auth.saldoConciliado]);

  useEffect(() => {
    if (!auth.token) { setSaldoCaixaCanonico(null); return; }
    const ate = `${dataVis.ano}-${String(dataVis.mes).padStart(2, '0')}-${String(new Date(dataVis.ano, dataVis.mes, 0).getDate()).padStart(2, '0')}`;
    let ativo = true;
    // Nunca reutilizar outro mês nem certificar saldo parcial enquanto a API não confirmar.
    setSaldoCaixaCanonico({ ate, valor: null, reconciliado: false, motivo: 'aguardando_api' });
    fetch(`${API}/transacoes/caixa?ate=${ate}`, { headers: auth.getHeaders() })
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (ativo) setSaldoCaixaCanonico(data?.caixa ? { ate, ...data.caixa }
        : { ate, valor: null, reconciliado: false, motivo: 'api_indisponivel' }); })
      .catch(() => { if (ativo) setSaldoCaixaCanonico({ ate, valor: null, reconciliado: false, motivo: 'api_indisponivel' }); });
    return () => { ativo = false; };
  }, [API, auth.token, auth.saldoConciliado, auth.getHeaders, dataVis, transacoes]);

  useEffect(() => {
    if (carregouAPI && !auth.tutorialDispensado) setMostrarTutorial(true);
  }, [carregouAPI, auth.tutorialDispensado]);

  if (!auth.token && !auth.precisaTrocarSenha) return <><Login fazerLogin={auth.fazerLogin} usuarioLogin={auth.usuarioLogin} setUsuarioLogin={auth.setUsuarioLogin} senhaLogin={auth.senhaLogin} setSenhaLogin={auth.setSenhaLogin} erroLogin={auth.erroLogin} modalConfig={modal.config} modalClose={modal.close} ModalComponent={Modal} /><Toast toasts={toasts} /></>;
  if (auth.precisaTrocarSenha) return <><TrocaSenha enviarNovaSenha={auth.enviarNovaSenha} novaSenha={auth.novaSenha} setNovaSenha={auth.setNovaSenha} confirmarSenha={auth.confirmarSenha} setConfirmarSenha={auth.setConfirmarSenha} erroTrocaSenha={auth.erroTrocaSenha} fazerLogout={fazerLogout} /><Toast toasts={toasts} /></>;

  if (auth.token && !carregouAPI) return <><Skeleton /><Toast toasts={toasts} /></>;

  const renderizarConteudoAtivo = () => {
    if (telaAtiva === 'admin') return <Admin ModalComponent={Modal} modalConfig={modal.config} modalClose={modal.close} setTelaAtiva={setTelaAtiva} criarUsuario={auth.criarUsuario} carregarUsuarios={auth.carregarUsuarios} usuarios={auth.usuarios} toggleAdmin={auth.toggleAdmin} resetarSenha={auth.resetarSenha} deletarUsuario={auth.deletarUsuario} toggleGaragem={auth.toggleGaragem} toggleComprovante={auth.toggleComprovante} />;

    if (telaAtiva === 'cobrancas') return <Cobrancas transacoes={transacoes} dividas={setup.dividas} cartoes={setup.cartoes} dataVis={dataVis} marcarRecebidoTerceiro={transacoesManager.marcarRecebidoTerceiro} modal={modal} showToast={showToast} chavePix={auth.chavePix} />;

    if (telaAtiva === 'cartoes') return <Cartoes transacoes={transacoes} cartoes={setup.cartoes} addCartao={setup.addCartao} editarSetup={setup.editarSetup} removerSetup={setup.removerSetup} modal={modal} showToast={showToast} />;

    if (telaAtiva === 'metas_categorias') return <MetasCategorias categorias={setup.categorias} addCategoria={setup.addCategoria} metasRenda={setup.metasRenda} addMetaRenda={setup.addMetaRenda} editarSetup={setup.editarSetup} removerSetup={setup.removerSetup} modal={modal} temGaragem={auth.temGaragem} showToast={showToast} />;

    if (telaAtiva === 'dividas') return <Dividas dividas={setup.dividas} transacoes={transacoes} cartoes={setup.cartoes} addDivida={setup.addDivida} editarSetup={setup.editarSetup} removerSetup={setup.removerSetup} modal={modal} showToast={showToast} />;
    if (telaAtiva === 'contas_fixas') return <ContasFixas contasFixas={setup.contasFixas} cartoes={setup.cartoes} addContaFixa={setup.addContaFixa} editarSetup={setup.editarSetup} removerSetup={setup.removerSetup} modal={modal} showToast={showToast} />;
    if (telaAtiva === 'rendas_fixas') return <RendasFixas rendasFixas={setup.rendasFixas} addRendaFixa={setup.addRendaFixa} editarSetup={setup.editarSetup} removerSetup={setup.removerSetup} modal={modal} showToast={showToast} />;

    if (telaAtiva === 'configuracoes') return <Configuracoes API={API} getHeaders={auth.getHeaders} nomeUsuario={auth.nomeUsuario} nomeCompleto={auth.nomeCompleto} atualizarPerfil={auth.atualizarPerfil} atualizarSaldoConciliado={auth.atualizarSaldoConciliado} saldoConciliado={auth.saldoConciliado} alterarSenha={auth.alterarSenha} exportarCSV={setup.exportarCSV} gerarMesManual={setup.gerarMesManual} gerandoMes={setup.gerandoMes} removerSetup={setup.removerSetup} telegramChatId={auth.telegramChatId} atualizarTelegram={auth.atualizarTelegram} chavePix={auth.chavePix} showToast={showToast} modal={modal} />;

    if (telaAtiva === 'ajuda') return <Ajuda temGaragem={auth.temGaragem} isAdmin={auth.isAdmin} abrirTutorial={() => setMostrarTutorial(true)} />;

    if (telaAtiva === 'garagem' && auth.temGaragem) return <Garagem ModalComponent={Modal} modalConfig={modal.config} modalClose={modal.close} setTelaAtiva={setTelaAtiva} getHeaders={auth.getHeaders} transacoes={transacoes} setTransacoes={setTransacoes} cartoes={setup.cartoes} garagem={garagem} dataVis={dataVis} />;

    if (['novo_lancamento', 'extrato', 'lancamentos'].includes(telaAtiva)) {
      return <Lancamentos
        modo={telaAtiva} categorias={dashboardManager.categoriasDinamicas} cartoes={setup.cartoes} addTransacao={transacoesManager.addTransacao}
        filtroStatus={dashboardManager.filtroStatus} setFiltroStatus={dashboardManager.setFiltroStatus} buscaTexto={dashboardManager.buscaTexto}
        setBuscaTexto={dashboardManager.setBuscaTexto} mostrarFiltrosAvancados={dashboardManager.mostrarFiltrosAvancados}
        setMostrarFiltrosAvancados={dashboardManager.setMostrarFiltrosAvancados} filtrosAvancados={dashboardManager.filtrosAvancados}
        setFiltrosAvancados={dashboardManager.setFiltrosAvancados} mudarOrdenacao={dashboardManager.mudarOrdenacao} ordenacao={dashboardManager.ordenacao}
        dadosTabela={dashboardManager.dadosTabela} alternarStatusTransacao={transacoesManager.alternarStatusTransacao} editarValor={transacoesManager.editarValor}
        deletarTransacao={transacoesManager.deletarTransacao} executarAcaoEmMassa={transacoesManager.executarAcaoEmMassa} anteciparParcelasCredito={transacoesManager.anteciparParcelasCredito} modal={modal} showToast={showToast}
        nomeUsuario={auth.nomeUsuario} temGaragem={auth.temGaragem} temComprovante={auth.temComprovante} anexarComprovante={transacoesManager.anexarComprovante} verComprovante={transacoesManager.verComprovante}
        dataVis={dataVis} mesAnterior={dashboardManager.mesAnterior} mesProximo={dashboardManager.mesProximo} garagem={garagem} transacoes={transacoes}
      />;
    }

    if (telaAtiva === 'investimentos') {
      return <Investimentos API={API} getHeaders={auth.getHeaders} modal={modal} showToast={showToast} />;
    }

    if (telaAtiva === 'calculadora_compra') {
      return <CalculadoraCompra API={API} getHeaders={auth.getHeaders} modal={modal} />;
    }

    return <Dashboard
      nomeUsuario={auth.nomeUsuario} temGaragem={auth.temGaragem} transacoesGlobais={transacoes} transacoesMes={transacoesMes} cartoes={setup.cartoes} dividas={setup.dividas} garagem={garagem}
      dataVis={dataVis} mesAnterior={dashboardManager.mesAnterior} mesProximo={dashboardManager.mesProximo} totRendaPaga={dashboardManager.totRendaPaga}
      totGastoReal={dashboardManager.totGastoReal} totInvestido={dashboardManager.totInvestido} totFaturaCreditoAberto={dashboardManager.totFaturaCreditoAberto}
      saldoAtual={dashboardManager.saldoAtual} previstoFimMes={dashboardManager.previstoFimMes} somarSaldoAnterior={dashboardManager.somarSaldoAnterior}
      setSomarSaldoAnterior={dashboardManager.setSomarSaldoAnterior} categorias={dashboardManager.categoriasDinamicas} gCat={dashboardManager.gCat}
      abrirDetalhesCategoria={dashboardManager.abrirDetalhesCategoria} pendenciasPassadas={dashboardManager.pendenciasPassadas} abrirModalPendencias={dashboardManager.abrirModalPendencias}
      abrirResumoCard={dashboardManager.abrirResumoCard} verFaturasPorCartao={cartoesFaturas.verFaturasPorCartao}
      fluxoProjetado={dashboardManager.fluxoProjetado} abrirDetalheMesProjetado={dashboardManager.abrirDetalheMesProjetado}
      caixaNaoReconciliado={dashboardManager.caixaNaoReconciliado}
      isMesFuturo={dashboardManager.isMesFuturo} previaCompetenciaFutura={dashboardManager.previaCompetenciaFutura}
    />;
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 dark:bg-[#0b1120] overflow-hidden">
      <Sidebar telaAtiva={telaAtiva} setTelaAtiva={setTelaAtiva} isAdmin={auth.isAdmin} temGaragem={auth.temGaragem} fazerLogout={fazerLogout} nomeUsuario={auth.nomeUsuario} isMobileMenuOpen={isMobileMenuOpen} setIsMobileMenuOpen={setIsMobileMenuOpen} pendentesSync={offlineSync.pendentes.length} falhasSync={offlineSync.falhasPermanentes} semDonoSync={offlineSync.semDono} sincronizarAgora={sincronizarFila} isSyncing={offlineSync.isSyncing} />

      <main className="flex-1 h-full overflow-y-auto relative custom-scrollbar flex flex-col">
        {/* BARRA SUPERIOR MOBILE */}
        <div className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center shadow-md z-30 sticky top-0">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-black tracking-tight flex items-center gap-2"><span className="text-blue-500">⚡</span> Financeiro</h1>

            {/* 🔥 ÍCONE DE NUVEM NO MOBILE */}
            <button
              type="button"
              onClick={sincronizarFila}
              className="group flex items-center justify-center transition-all focus:outline-none shrink-0 mt-0.5"
              title={offlineSync.semDono > 0 ? `${offlineSync.semDono} lançamento(s) antigo(s) sem identificação de conta estão guardados neste aparelho e bloqueados para envio. Procure suporte antes de refazer.` : offlineSync.isSyncing ? "Sincronizando..." : offlineSync.falhasPermanentes > 0 ? "Há itens que precisam de correção. Clique para tentar novamente." : offlineSync.pendentes.length > 0 ? "Aguardando rede" : "Tudo salvo"}
            >
              {offlineSync.isSyncing ? (
                <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" strokeWidth={2.5} />
              ) : offlineSync.pendentes.length > 0 || offlineSync.semDono > 0 ? (
                <div className="relative">
                  <CloudOff className="w-4 h-4 text-amber-500" strokeWidth={2.5} />
                  <span className="absolute -top-1 -right-1.5 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500 border border-slate-900 text-[8px] font-black text-white items-center justify-center">{offlineSync.pendentes.length + offlineSync.semDono}</span>
                  </span>
                </div>
              ) : (
                <Cloud className="w-4 h-4 text-emerald-500/30" strokeWidth={2.5} />
              )}
            </button>
          </div>

          <button onClick={() => setIsMobileMenuOpen(true)} className="text-2xl cursor-pointer hover:text-blue-400 transition-colors p-1" aria-label="Abrir Menu">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-7 h-7"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>
          </button>
        </div>
        <Suspense fallback={<Skeleton />}>
          {renderizarConteudoAtivo()}
        </Suspense>
      </main>
      <Modal config={modal.config} onClose={modal.close} />
      <Tutorial visivel={mostrarTutorial} onClose={() => setMostrarTutorial(false)} temGaragem={auth.temGaragem} isAdmin={auth.isAdmin} temComprovante={auth.temComprovante} dispensarTutorial={auth.dispensarTutorial} />
      <Toast toasts={toasts} />
    </div>
  );
}

export default App;
