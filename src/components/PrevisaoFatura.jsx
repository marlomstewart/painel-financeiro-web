const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function PrevisaoFatura({ contasFixasALancar, totalPrevisto, mostrarRateio = false }) {
    const ordenadas = [...contasFixasALancar].sort((a, b) => a.dataPrevista.localeCompare(b.dataPrevista));
    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2 text-sm">
            <p className="font-bold text-slate-800 dark:text-slate-100">Contas fixas a lançar</p>
            {ordenadas.length ? (
                <ul className="space-y-2">
                    {ordenadas.map(item => (
                        <li key={item.id} className="flex justify-between gap-3 text-slate-600 dark:text-slate-300">
                            <div className="min-w-0 break-words">
                                <p>{item.descricao}</p>
                                <time className="text-xs" dateTime={item.dataPrevista}>{item.dataPrevista.split('-').reverse().join('/')}</time>
                                {mostrarRateio && item.terceiros?.length > 0 && (
                                    <p className="text-xs text-amber-700 dark:text-amber-300">
                                        Terceiros: {item.terceiros.map(({ nome, valor }) => `${nome} (${moeda.format(valor)})`).join(', ')}
                                    </p>
                                )}
                            </div>
                            <strong className="shrink-0">{moeda.format(item.valorFatura)}</strong>
                        </li>
                    ))}
                </ul>
            ) : <p className="text-xs text-slate-500 dark:text-slate-400">Nenhuma cobrança prevista.</p>}
            <div className="flex justify-between gap-3 border-t border-slate-200 dark:border-slate-700 pt-2 text-purple-700 dark:text-purple-300">
                <span className="font-bold">Total previsto da fatura</span>
                <strong className="shrink-0">{moeda.format(totalPrevisto)}</strong>
            </div>
        </div>
    );
}
