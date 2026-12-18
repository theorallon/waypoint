import { z } from 'zod';

const id = z.uuid();
const instante = z.iso.datetime();
const data = z.iso.date();
const texto = z.string().trim().min(1);
const revisao = z.number().int().positive();
const base = { id, criadaEm: instante, atualizadaEm: instante, revisao };
const cor = z.string().regex(/^#[0-9a-fA-F]{6}$/);
// Catálogo Lucide definitivo será fechado na Fase 5. Aqui validamos o formato do identificador.
const icone = z
  .string()
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
  .max(80);
const categoria = z.strictObject({
  ...base,
  nome: texto,
  icone,
  cor,
  arquivadoEm: instante.optional(),
});
export const esquemaCategoriaMissao = categoria;
export const esquemaCategoriaLocal = categoria;
export const esquemaCoordenadas = z.strictObject({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export const esquemaLocal = z.strictObject({
  ...base,
  nome: texto,
  tipo: z.enum(['fixo', 'temporario']),
  categoriaId: id,
  coordenadas: esquemaCoordenadas,
  icone: icone.optional(),
  cor: cor.optional(),
  descricao: z.string().optional(),
  endereco: z.string().optional(),
  urlMaps: z.url({ protocol: /^https?$/ }).optional(),
  arquivadoEm: instante.optional(),
});
export const esquemaVinculo = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('nenhum') }),
  z.strictObject({ tipo: z.literal('local'), localId: id }),
  z.strictObject({ tipo: z.literal('categoriaLocal'), categoriaLocalId: id }),
]);
export const esquemaChecklist = z.record(
  id,
  z.strictObject({
    titulo: texto,
    concluido: z.boolean(),
    ordem: z.number().int().nonnegative(),
  }),
);
const conclusao = {
  status: z.enum(['pendente', 'concluida']),
  checklist: esquemaChecklist,
  concluidaEm: instante.optional(),
  encerramento: z
    .strictObject({ motivo: z.enum(['expirado', 'naoRealizado']), data: instante })
    .optional(),
} as const;
function conclusaoCoerente(v: {
  status: 'pendente' | 'concluida';
  concluidaEm?: string;
  encerramento?: unknown;
}) {
  return v.status === 'concluida' ? !!v.concluidaEm && !v.encerramento : !v.concluidaEm;
}
export const esquemaMissao = z
  .strictObject({
    ...base,
    ...conclusao,
    titulo: texto,
    descricao: z.string().optional(),
    categoriaId: id,
    vinculo: esquemaVinculo,
    prioridade: z.enum(['baixa', 'normal', 'alta']),
    dataInicio: data.optional(),
    dataPrazo: data.optional(),
    recorrenciaId: id.optional(),
    politicaAtraso: z.enum(['manterPendente', 'encerrarNaoRealizada']),
    politicaOcorrenciaPerdida: z.enum(['manterPendente', 'registrarESeguir']),
  })
  .refine(conclusaoCoerente, { message: 'Conclusão incoerente' })
  .refine((v) => !v.dataInicio || !v.dataPrazo || v.dataInicio <= v.dataPrazo, {
    message: 'Intervalo inválido',
  });

const regraBase = {
  ...base,
  missaoId: id,
  dataInicio: data,
  dataFim: data.optional(),
  vigenteDesde: data.optional(),
  geradaAte: data.optional(), // Cursor mínimo para impedir recriação após retenção.
};
export const esquemaRecorrencia = z
  .discriminatedUnion('tipo', [
    z.strictObject({ ...regraBase, tipo: z.literal('diaria') }),
    z.strictObject({
      ...regraBase,
      tipo: z.literal('semanal'),
      // Domingo=0, sábado=6; dias distintos. Datas inclusivas serão usadas na Fase 6.
      diasSemana: z
        .array(z.number().int().min(0).max(6))
        .min(1)
        .max(7)
        .refine((v) => new Set(v).size === v.length, 'Dias repetidos'),
    }),
  ])
  .refine((v) => !v.dataFim || v.dataInicio <= v.dataFim, 'Intervalo inválido');

export function idOcorrencia(missaoId: string, dataProgramada: string) {
  return `${missaoId}:${dataProgramada}`;
}
const formatoIdOcorrencia = z.string().refine((v) => {
  const [missao, dia, ...extra] = v.split(':');
  return extra.length === 0 && id.safeParse(missao).success && data.safeParse(dia).success;
}, 'ID de ocorrência inválido');
export const esquemaOcorrencia = z
  .strictObject({
    ...base,
    id: formatoIdOcorrencia,
    ...conclusao,
    missaoId: id,
    dataProgramada: data,
    dataPrazo: data.optional(),
    revisaoRegra: revisao,
  })
  .refine(conclusaoCoerente, 'Conclusão incoerente')
  .refine((v) => !v.dataPrazo || v.dataPrazo >= v.dataProgramada, 'Prazo da ocorrência inválido')
  .refine(
    (v) => v.id === idOcorrencia(v.missaoId, v.dataProgramada),
    'ID de ocorrência divergente',
  );

export const esquemaHistorico = z.strictObject({
  ...base,
  tipo: z.enum(['conclusao', 'naoRealizada', 'reabertura']),
  missaoId: id,
  ocorrenciaId: formatoIdOcorrencia.optional(),
  data: instante,
  // Snapshot independente: referências históricas podem não existir mais.
  snapshot: z.strictObject({ titulo: texto, categoria: texto, local: texto.optional() }),
});
const entidades = {
  missoes: esquemaMissao,
  locais: esquemaLocal,
  categoriasMissoes: esquemaCategoriaMissao,
  categoriasLocais: esquemaCategoriaLocal,
  recorrencias: esquemaRecorrencia,
  ocorrencias: esquemaOcorrencia,
  historico: esquemaHistorico,
};
const nomesEntidades = [
  'missoes',
  'locais',
  'categoriasMissoes',
  'categoriasLocais',
  'recorrencias',
  'ocorrencias',
  'historico',
] as const;
const lixeiraBase = z.strictObject({
  ...base,
  colecao: z.enum(nomesEntidades),
  registroId: z.string(),
  conteudo: z.unknown(),
  excluidoEm: instante,
  expiraEm: instante,
});
export const esquemaLixeira = lixeiraBase.superRefine((v, ctx) => {
  const r = entidades[v.colecao].safeParse(v.conteudo);
  if (!r.success || r.data.id !== v.registroId) {
    ctx.addIssue({ code: 'custom', path: ['conteudo'], message: 'Registro da lixeira inválido' });
  }
  if (v.expiraEm < v.excluidoEm) {
    ctx.addIssue({ code: 'custom', path: ['expiraEm'], message: 'Expiração inválida' });
  }
});
export const esquemaConfiguracoes = z.strictObject({
  casaId: id.optional(),
  fusoHorario: texto.optional(),
});
// O catálogo de comandos e a política de remapeamento serão fechados na Fase 9.
export const esquemaControles = z.strictObject({
  teclado: z.record(texto, texto).optional(),
  controle: z.record(texto, texto).optional(),
});
export const esquemasRegistros = { ...entidades, lixeira: esquemaLixeira };
export const colecoesRegistros = [...nomesEntidades, 'lixeira'] as const;
export const colecoesDados = [...colecoesRegistros, 'configuracoes', 'controles'] as const;
export type ColecaoDados = (typeof colecoesDados)[number];

const esquemaDadosBase = z.strictObject({
  versaoEsquema: z.literal(1),
  missoes: z.record(id, esquemaMissao),
  locais: z.record(id, esquemaLocal),
  categoriasMissoes: z.record(id, esquemaCategoriaMissao),
  categoriasLocais: z.record(id, esquemaCategoriaLocal),
  recorrencias: z.record(id, esquemaRecorrencia),
  ocorrencias: z.record(formatoIdOcorrencia, esquemaOcorrencia),
  historico: z.record(id, esquemaHistorico),
  lixeira: z.record(id, esquemaLixeira),
  configuracoes: esquemaConfiguracoes,
  controles: esquemaControles,
});
export const esquemaDados = esquemaDadosBase.superRefine((v, ctx) => {
  const erro = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: 'custom', path, message });
  const existe = (mapa: object, chave: string) => Object.hasOwn(mapa, chave);
  for (const c of colecoesRegistros) {
    for (const [chave, registro] of Object.entries(v[c])) {
      if (chave !== registro.id) erro([c, chave], 'ID divergente da chave');
    }
  }
  for (const m of Object.values(v.missoes)) {
    if (!existe(v.categoriasMissoes, m.categoriaId))
      erro(['missoes', m.id, 'categoriaId'], 'Categoria de missão inexistente');
    if (m.vinculo.tipo === 'local' && !existe(v.locais, m.vinculo.localId))
      erro(['missoes', m.id, 'vinculo'], 'Local inexistente');
    if (
      m.vinculo.tipo === 'categoriaLocal' &&
      !existe(v.categoriasLocais, m.vinculo.categoriaLocalId)
    )
      erro(['missoes', m.id, 'vinculo'], 'Categoria de local inexistente');
    if (m.recorrenciaId && v.recorrencias[m.recorrenciaId]?.missaoId !== m.id)
      erro(['missoes', m.id, 'recorrenciaId'], 'Recorrência incompatível');
  }
  for (const l of Object.values(v.locais)) {
    if (!existe(v.categoriasLocais, l.categoriaId))
      erro(['locais', l.id, 'categoriaId'], 'Categoria de local inexistente');
  }
  for (const r of Object.values(v.recorrencias)) {
    if (v.missoes[r.missaoId]?.recorrenciaId !== r.id)
      erro(['recorrencias', r.id, 'missaoId'], 'Missão da recorrência incompatível');
  }
  for (const o of Object.values(v.ocorrencias)) {
    const m = v.missoes[o.missaoId];
    const r = m?.recorrenciaId ? v.recorrencias[m.recorrenciaId] : undefined;
    if (!m || !r || r.missaoId !== m.id)
      erro(['ocorrencias', o.id, 'missaoId'], 'Série da ocorrência inexistente');
    else if (o.revisaoRegra > r.revisao)
      erro(['ocorrencias', o.id, 'revisaoRegra'], 'Revisão de regra inexistente');
  }
  if (v.configuracoes.casaId) {
    const casa = v.locais[v.configuracoes.casaId];
    if (!casa || casa.tipo !== 'fixo' || casa.arquivadoEm)
      erro(['configuracoes', 'casaId'], 'Casa precisa ser um local fixo ativo');
  }
});
export type Dados = z.infer<typeof esquemaDados>;
export type Missao = z.infer<typeof esquemaMissao>;
export type Recorrencia = z.infer<typeof esquemaRecorrencia>;
export type Ocorrencia = z.infer<typeof esquemaOcorrencia>;
export type Local = z.infer<typeof esquemaLocal>;
export type CategoriaMissao = z.infer<typeof esquemaCategoriaMissao>;

export function dadosVazios(): Dados {
  return {
    versaoEsquema: 1,
    missoes: {},
    locais: {},
    categoriasMissoes: {},
    categoriasLocais: {},
    recorrencias: {},
    ocorrencias: {},
    historico: {},
    lixeira: {},
    configuracoes: {},
    controles: {},
  };
}
