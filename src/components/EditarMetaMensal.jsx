import { useId, useState } from 'react';

export function EditarMetaMensal({ categoria, competencia, periodo, salvarMetaMensal, onSuccess }) {
    const campoId = useId();
    const [valor, setValor] = useState(() => Number(categoria.meta).toFixed(2).replace('.', ','));
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');
    const valorPadrao = Number(categoria.metaPadrao || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    async function aplicarMeta(meta) {
        setSalvando(true);
        setErro('');
        try {
            await salvarMetaMensal(categoria.id, competencia, meta);
            onSuccess();
        } catch (erroAoSalvar) {
            setErro(erroAoSalvar.message || 'Não foi possível salvar a meta.');
            setSalvando(false);
        }
    }

    function enviar(evento) {
        evento.preventDefault();
        const texto = valor.trim();
        const comMilhares = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(texto);
        const normalizado = comMilhares ? texto.replaceAll('.', '') : texto;
        if (!/^\d{1,10}([,.]\d{1,2})?$/.test(normalizado)) {
            setErro('Digite um valor em reais com até duas casas decimais.');
            return;
        }
        aplicarMeta(Number(normalizado.replace(',', '.')));
    }

    return (
        <details className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800/70 dark:bg-blue-950/30">
            <summary className="cursor-pointer rounded text-sm font-bold text-blue-800 focus-visible:outline-2 dark:text-blue-300">
                Editar meta deste mês
            </summary>
            <form onSubmit={enviar} className="mt-3 space-y-3" aria-busy={salvando}>
                <p className="text-xs">Vale apenas para {periodo}. A meta padrão continua em {valorPadrao}.</p>
                <label htmlFor={campoId} className="block text-sm font-semibold">Valor da meta (R$)</label>
                <input id={campoId} type="text" inputMode="decimal" required value={valor} disabled={salvando}
                    onChange={evento => setValor(evento.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" />
                {erro && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{erro}</p>}
                <div className="flex flex-col gap-2 sm:flex-row">
                    <button type="submit" disabled={salvando}
                        className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
                        {salvando ? 'Salvando…' : 'Salvar neste mês'}
                    </button>
                    {categoria.metaMensal !== undefined && (
                        <button type="button" disabled={salvando} onClick={() => aplicarMeta(null)}
                            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold dark:border-slate-700 disabled:opacity-60">
                            Voltar ao valor padrão
                        </button>
                    )}
                </div>
            </form>
        </details>
    );
}
