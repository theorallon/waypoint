import { esquemaHistorico, esquemaLixeira, esquemaOcorrencia, type Dados } from './contratos';
import type { Envelope } from './envelope';
import type { ColecaoDados } from './contratos';

const DIA = 86_400_000;
export const HISTORICO_DIAS = 90;
export const LIXEIRA_DIAS = 30;
export function expirado(colecao: ColecaoDados, valor: unknown, agora: number): boolean {
  if (colecao === 'historico') {
    const r = esquemaHistorico.safeParse(valor);
    return r.success && Date.parse(r.data.data) <= agora - HISTORICO_DIAS * DIA;
  }
  if (colecao === 'lixeira') {
    const r = esquemaLixeira.safeParse(valor);
    return (
      r.success &&
      Math.min(Date.parse(r.data.expiraEm), Date.parse(r.data.excluidoEm) + LIXEIRA_DIAS * DIA) <=
        agora
    );
  }
  if (colecao === 'ocorrencias') {
    const r = esquemaOcorrencia.safeParse(valor);
    const fim = r.success ? (r.data.concluidaEm ?? r.data.encerramento?.data) : undefined;
    return !!fim && Date.parse(fim) <= agora - HISTORICO_DIAS * DIA;
  }
  return false;
}
function dadosExpirados(dados: Dados, agora: number) {
  return (['historico', 'lixeira', 'ocorrencias'] as const).some((c) =>
    Object.values(dados[c]).some((r) => expirado(c, r, agora)),
  );
}
export function precisaRetencao(envelope: Envelope, agora: number) {
  return (
    dadosExpirados(envelope.dados, agora) ||
    (envelope.sincronizacaoManual?.bases.some((p) => dadosExpirados(p.dados, agora)) ?? false) ||
    envelope.operacoesPendentes.some((op) =>
      op.mudancas.some(
        (m) => expirado(m.colecao, m.anterior, agora) || expirado(m.colecao, m.posterior, agora),
      ),
    )
  );
}
/** Remove somente lixeira expirada, eventos e ocorrências encerradas; preserva modelos e pendentes. */
export function limparRetencao(dados: Dados, agora: number) {
  let removidos = 0;
  for (const colecao of ['historico', 'lixeira', 'ocorrencias'] as const) {
    for (const [id, registro] of Object.entries(dados[colecao])) {
      if (!expirado(colecao, registro, agora)) continue;
      if (colecao === 'ocorrencias') {
        const o = dados.ocorrencias[id]!;
        const m = dados.missoes[o.missaoId];
        const regra = m?.recorrenciaId ? dados.recorrencias[m.recorrenciaId] : undefined;
        if (regra && (!regra.geradaAte || regra.geradaAte < o.dataProgramada)) {
          regra.geradaAte = o.dataProgramada;
          regra.revisao++;
          regra.atualizadaEm = new Date(agora).toISOString();
        }
      }
      delete dados[colecao][id];
      removidos++;
    }
  }
  return removidos;
}
