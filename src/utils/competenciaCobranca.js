import { extrairCartaoId } from './cartaoUtils';

export const competenciaISO = (ano, mes) => `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}`;

export function participantesDaCobranca(t) {
    if (Array.isArray(t.participantes) && t.participantes.length) return t.participantes;
    if (!t.isThirdParty || !t.thirdPartyName) return [];
    return [{
        legado: true, nome: t.thirdPartyName, telefone: t.thirdPartyPhone,
        valorParcela: t.thirdPartyValue ?? t.valorParcela, recebido: Boolean(t.terceiro_recebido)
    }];
}

export function referenciaDaCobranca(t, participante) {
    const chave = participante.legado ? 'legado' : `participante:${participante.id}`;
    const importacao = t.importacao_pendencias;
    return importacao?.cobrancas?.[chave] ?? {
        competencia: importacao?.origem ?? competenciaISO(t.anoReferencia, t.mesReferencia)
    };
}

export function podeImportarPendencia(t, destino) {
    if (t._pendingSync || t.status === 'transferido') return false;
    const atual = t.importacao_pendencias?.destino ?? competenciaISO(t.anoReferencia, t.mesReferencia);
    if (atual >= destino) return false;
    const participantes = participantesDaCobranca(t);
    const temAgenda = extrairCartaoId(t.formaPagamento) || t.grupo_id?.startsWith('divida_') || t.nomeContaFixa;
    return (t.status === 'pendente' && (!participantes.length || !temAgenda))
        || participantes.some(p => !p.recebido && Number(p.valorParcela) > 0);
}
