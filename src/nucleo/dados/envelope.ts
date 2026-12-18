import { z } from 'zod';
import { esquemaSincronizacaoManual } from './mesclagem';
import {
  colecoesDados,
  colecoesRegistros,
  dadosVazios,
  esquemaConfiguracoes,
  esquemaControles,
  esquemaDados,
  esquemasRegistros,
  type Dados,
} from './contratos';

export const esquemaNamespace = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const esquemas = {
  ...esquemasRegistros,
  configuracoes: esquemaConfiguracoes,
  controles: esquemaControles,
};
const esquemaMudanca = z
  .strictObject({
    colecao: z.enum(colecoesDados),
    registroId: z.string().min(1),
    anterior: z.unknown().optional(),
    posterior: z.unknown().optional(),
  })
  .superRefine((m, ctx) => {
    const problema = () => ctx.addIssue({ code: 'custom', message: 'Mudança inválida' });
    if (m.anterior === undefined && m.posterior === undefined) problema();
    for (const valor of [m.anterior, m.posterior]) {
      if (valor === undefined) continue;
      const r = esquemas[m.colecao].safeParse(valor);
      if (!r.success) {
        problema();
        continue;
      }
      if ('id' in r.data) {
        if (r.data.id !== m.registroId) problema();
      } else if (m.registroId !== m.colecao) problema();
    }
  });
const esquemaOperacao = z
  .strictObject({
    opId: z.uuid(),
    criadaEm: z.iso.datetime(),
    revisaoBaseLocal: z.number().int().nonnegative(),
    mudancas: z.array(esquemaMudanca).min(1),
  })
  .refine(
    (o) =>
      new Set(o.mudancas.map((m) => m.colecao + ':' + m.registroId)).size === o.mudancas.length,
    'Mudança repetida',
  );
export const esquemaEnvelope = z
  .strictObject({
    versaoEnvelope: z.literal(1),
    namespace: esquemaNamespace,
    revisaoLocal: z.number().int().nonnegative(),
    idVersao: z.uuid().optional(),
    dados: esquemaDados,
    operacoesPendentes: z.array(esquemaOperacao),
    sincronizacaoManual: esquemaSincronizacaoManual.optional(),
  })
  .superRefine((e, ctx) => {
    if ((e.revisaoLocal === 0) !== (e.idVersao === undefined)) {
      ctx.addIssue({ code: 'custom', message: 'Versão local incoerente' });
    }
    let ultima = -1;
    const ids = new Set<string>();
    for (const o of e.operacoesPendentes) {
      if (ids.has(o.opId) || o.revisaoBaseLocal <= ultima || o.revisaoBaseLocal >= e.revisaoLocal) {
        ctx.addIssue({ code: 'custom', message: 'Fila incoerente' });
      }
      ids.add(o.opId);
      ultima = o.revisaoBaseLocal;
    }
  });
export type Envelope = z.infer<typeof esquemaEnvelope>;
export type Mudanca = z.infer<typeof esquemaMudanca>;

export function envelopeVazio(namespace: string): Envelope {
  return {
    versaoEnvelope: 1,
    namespace,
    revisaoLocal: 0,
    dados: dadosVazios(),
    operacoesPendentes: [],
  };
}

export function gerarMudancas(antes: Dados, depois: Dados): Mudanca[] {
  const mudancas: Mudanca[] = [];
  for (const colecao of colecoesRegistros) {
    const anterior = antes[colecao] as Record<string, unknown>;
    const posterior = depois[colecao] as Record<string, unknown>;
    for (const registroId of new Set([...Object.keys(anterior), ...Object.keys(posterior)])) {
      const a = anterior[registroId];
      const p = posterior[registroId];
      if (JSON.stringify(a) !== JSON.stringify(p))
        mudancas.push({ colecao, registroId, anterior: a, posterior: p });
    }
  }
  for (const colecao of ['configuracoes', 'controles'] as const) {
    if (JSON.stringify(antes[colecao]) !== JSON.stringify(depois[colecao])) {
      mudancas.push({
        colecao,
        registroId: colecao,
        anterior: antes[colecao],
        posterior: depois[colecao],
      });
    }
  }
  return mudancas;
}
