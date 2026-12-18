import { categoriasLocaisIniciais } from '../locais/categoriasIniciais';
import { addDays, format } from 'date-fns';
import { z } from 'zod';
import { ConflitoLocal, RegraLocal } from '../../nucleo/dados/repositorio';
import {
  esquemaMissao,
  esquemaRecorrencia,
  esquemaOcorrencia,
  type Recorrencia,
  type CategoriaMissao,
  type Dados,
  type Missao,
} from '../../nucleo/dados/contratos';

import {
  atualizarOcorrencia,
  deslocarDia,
  ehOcorrencia,
  ehSerie,
  materializarDevidas,
  projetarLista,
  projetarOcorrencia,
  proximasDevidas,
  regraDaMissao,
} from '../recorrencias/regras';

export const dataLocal = (data = new Date()) => format(data, 'yyyy-MM-dd');
export const dataDeslocada = (dias: number, data = new Date()) => dataLocal(addDays(data, dias));
export function formatarData(data: string) {
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}
export type Contexto = { agora: Date; novoId: () => string };
export const contextoAtual = (): Contexto => ({
  agora: new Date(),
  novoId: () => crypto.randomUUID(),
});

const categoriaInicial = [
  ['Casa', 'house', '#63E5D7'],
  ['Compras', 'shopping-cart', '#FF83CF'],
  ['Estudos', 'book-open', '#7ED6FF'],
  ['Trabalho', 'briefcase', '#C3A0FF'],
  ['Música', 'music', '#B1B1FF'],
  ['Pessoal', 'user-round', '#FF99D8'],
  ['Outros', 'list-checks', '#CDBCE6'],
] as const;
export function categoriasIniciais(agora: string): CategoriaMissao[] {
  return categoriaInicial.map(([nome, icone, cor], i) => ({
    id: `a0000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    nome,
    icone,
    cor,
    criadaEm: agora,
    atualizadaEm: agora,
    revisao: 1,
  }));
}
export function categoriasDisponiveis(dados: Dados, agora: string) {
  const existentes = Object.values(dados.categoriasMissoes);
  return existentes.length ? existentes.filter((c) => !c.arquivadoEm) : categoriasIniciais(agora);
}
const dataOpcional = z.union([z.literal(''), z.iso.date()]);
const entradaVinculo = z.string().refine((v) => {
  if (v === 'nenhum') return true;
  const [tipo, id, ...extra] = v.split(':');
  return (
    !extra.length &&
    (tipo === 'local' || tipo === 'categoriaLocal') &&
    z.uuid().safeParse(id).success
  );
}, 'Escolha uma localização válida.');
export const esquemaEntrada = z
  .object({
    titulo: z.string().trim().min(1, 'Informe o título.').max(150, 'Use até 150 caracteres.'),
    descricao: z.string().trim().max(3000, 'Use até 3000 caracteres.'),
    categoriaId: z.uuid('Escolha uma categoria.'),
    prioridade: z.enum(['baixa', 'normal', 'alta']),
    vinculo: entradaVinculo,
    dataInicio: dataOpcional,
    dataPrazo: dataOpcional,
    modalidade: z.enum(['unica', 'periodo', 'diaria', 'semanal']),
    diasSemana: z.array(z.number().int().min(0).max(6)).max(7),
    politicaOcorrenciaPerdida: z.enum(['manterPendente', 'registrarESeguir']),
    politicaAtraso: z.enum(['manterPendente', 'encerrarNaoRealizada']),
    itens: z
      .array(
        z.object({
          registroId: z.uuid().optional(),
          titulo: z.string().trim().min(1, 'Informe o item.').max(200, 'Use até 200 caracteres.'),
        }),
      )
      .max(100, 'Use até 100 itens por missão.'),
  })
  .superRefine((v, ctx) => {
    if (v.dataInicio && v.dataPrazo && v.dataInicio > v.dataPrazo) {
      ctx.addIssue({
        code: 'custom',
        path: ['dataPrazo'],
        message: 'O prazo deve ser igual ou posterior ao início.',
      });
    }
    if (v.modalidade !== 'unica' && !v.dataInicio)
      ctx.addIssue({ code: 'custom', path: ['dataInicio'], message: 'Informe a data de início.' });
    if (v.modalidade === 'periodo' && !v.dataPrazo)
      ctx.addIssue({ code: 'custom', path: ['dataPrazo'], message: 'Informe o fim do período.' });
    if (
      v.modalidade === 'semanal' &&
      (!v.diasSemana.length || new Set(v.diasSemana).size !== v.diasSemana.length)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['diasSemana'],
        message: 'Escolha pelo menos um dia da semana, sem repetir.',
      });
    const ids = v.itens.flatMap((i) => (i.registroId ? [i.registroId] : []));
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: 'custom', path: ['itens'], message: 'Itens duplicados.' });
  });
export type EntradaMissao = z.infer<typeof esquemaEntrada>;
export const itensOrdenados = (m: Missao) =>
  Object.entries(m.checklist).sort((a, b) => a[1].ordem - b[1].ordem);
export function entradaPara(m?: Missao, r?: Recorrencia): EntradaMissao {
  return {
    titulo: m?.titulo ?? '',
    descricao: m?.descricao ?? '',
    categoriaId: m?.categoriaId ?? '',
    prioridade: m?.prioridade ?? 'normal',
    vinculo:
      m?.vinculo.tipo === 'local'
        ? `local:${m.vinculo.localId}`
        : m?.vinculo.tipo === 'categoriaLocal'
          ? `categoriaLocal:${m.vinculo.categoriaLocalId}`
          : 'nenhum',
    dataInicio: r?.dataInicio ?? m?.dataInicio ?? '',
    dataPrazo: r ? (r.dataFim ?? '') : (m?.dataPrazo ?? ''),
    modalidade: r?.tipo ?? (m?.dataInicio && m?.dataPrazo ? 'periodo' : 'unica'),
    diasSemana: r?.tipo === 'semanal' ? r.diasSemana : [],
    politicaOcorrenciaPerdida: m?.politicaOcorrenciaPerdida ?? 'registrarESeguir',
    politicaAtraso: m?.politicaAtraso ?? 'manterPendente',
    itens: m
      ? itensOrdenados(m).map(([registroId, item]) => ({ registroId, titulo: item.titulo }))
      : [],
  };
}
export const nomePrioridade = { baixa: 'Baixa', normal: 'Normal', alta: 'Alta' };
export function nomeVinculo(dados: Dados, m: Missao) {
  const v = m.vinculo;
  return v.tipo === 'local'
    ? (dados.locais[v.localId]?.nome ?? 'Local indisponível')
    : v.tipo === 'categoriaLocal'
      ? (dados.categoriasLocais[v.categoriaLocalId]?.nome ?? 'Categoria de local indisponível')
      : 'Sem localização';
}
export function situacao(m: Missao, hoje: string) {
  if (m.status === 'concluida') return 'Concluída';
  if (m.encerramento) return 'Não realizada';
  if (m.dataInicio && m.dataInicio > hoje) return 'Agendada';
  if (m.dataPrazo && m.dataPrazo < hoje) return 'Atrasada';
  return 'Pendente';
}
export function podeExpirar(m: Missao, hoje: string) {
  return (
    !ehSerie(m) && m.politicaAtraso === 'encerrarNaoRealizada' && situacao(m, hoje) === 'Atrasada'
  );
}
function obterModelo(dados: Dados, id: string, revisao: number) {
  const m = dados.missoes[id];
  if (!m || m.revisao !== revisao) throw new ConflitoLocal();
  return m;
}
function obter(dados: Dados, id: string, revisao: number) {
  const o = dados.ocorrencias[id];
  const m = o ? projetarOcorrencia(dados, o) : dados.missoes[id];
  if (!m || m.revisao !== revisao) throw new ConflitoLocal();
  if (ehSerie(m)) throw new RegraLocal('Selecione uma ocorrência da série.');
  return m;
}
function evento(dados: Dados, m: Missao, tipo: Dados['historico'][string]['tipo'], ctx: Contexto) {
  const id = ctx.novoId(),
    agora = ctx.agora.toISOString();
  dados.historico[id] = {
    id,
    missaoId: dados.ocorrencias[m.id]?.missaoId ?? m.id,
    ocorrenciaId: ehOcorrencia(m) ? m.id : undefined,
    tipo,
    data: agora,
    criadaEm: agora,
    atualizadaEm: agora,
    revisao: 1,
    snapshot: {
      titulo: m.titulo,
      categoria: dados.categoriasMissoes[m.categoriaId]?.nome ?? 'Categoria indisponível',
      local: m.vinculo.tipo === 'nenhum' ? undefined : nomeVinculo(dados, m),
    },
  };
}
function atualizar(m: Missao, ctx: Contexto, dados?: Dados) {
  m.revisao += 1;
  m.atualizadaEm = ctx.agora.toISOString();
  if (dados && ehOcorrencia(m)) atualizarOcorrencia(dados, m);
}
function concluir(dados: Dados, m: Missao, ctx: Contexto) {
  if (m.status === 'concluida') return;
  m.status = 'concluida';
  m.concluidaEm = ctx.agora.toISOString();
  delete m.encerramento;
  evento(dados, m, 'conclusao', ctx);
}
function reabrir(dados: Dados, m: Missao, ctx: Contexto) {
  if (m.status === 'pendente' && !m.encerramento) return;
  m.status = 'pendente';
  delete m.concluidaEm;
  delete m.encerramento;
  evento(dados, m, 'reabertura', ctx);
}
function reconciliarChecklist(dados: Dados, m: Missao, ctx: Contexto) {
  if (m.encerramento) return;
  const itens = Object.values(m.checklist);
  if (itens.length && itens.every((i) => i.concluido)) concluir(dados, m, ctx);
  else if (itens.length && m.status === 'concluida') reabrir(dados, m, ctx);
}
function expirar(dados: Dados, m: Missao, ctx: Contexto) {
  if (!podeExpirar(m, dataLocal(ctx.agora))) return;
  m.encerramento = { motivo: 'naoRealizado', data: ctx.agora.toISOString() };
  evento(dados, m, 'naoRealizada', ctx);
  atualizar(m, ctx, dados);
}
export function precisaReconciliar(dados: Dados, hoje: string) {
  return (
    proximasDevidas(dados, hoje, 1).length > 0 ||
    Object.values(dados.missoes).some((m) => podeExpirar(m, hoje)) ||
    Object.values(dados.ocorrencias).some((o) => {
      const m = projetarOcorrencia(dados, o);
      return !!m && podeExpirar(m, hoje);
    })
  );
}
export function reconciliarPrazos(dados: Dados, ctx: Contexto) {
  materializarDevidas(dados, dataLocal(ctx.agora), ctx);
  for (const m of Object.values(dados.missoes)) expirar(dados, m, ctx);
  for (const o of Object.values(dados.ocorrencias)) {
    const m = projetarOcorrencia(dados, o);
    if (m) expirar(dados, m, ctx);
  }
}
export function salvarMissao(
  dados: Dados,
  entrada: EntradaMissao,
  ctx: Contexto,
  anterior?: { id: string; revisao: number },
) {
  const v = esquemaEntrada.parse(entrada);
  const agora = ctx.agora.toISOString();
  const m = anterior ? obterModelo(dados, anterior.id, anterior.revisao) : undefined;
  const repetida = v.modalidade === 'diaria' || v.modalidade === 'semanal';
  const regraAnterior = m && regraDaMissao(dados, m);
  const hoje = dataLocal(ctx.agora);
  if (m && !!regraAnterior !== repetida)
    throw new RegraLocal(
      'Para mudar entre missão única e série, crie uma nova missão. A anterior será preservada.',
    );
  if (repetida && !regraAnterior && v.dataInicio < deslocarDia(hoje, -90))
    throw new RegraLocal('O início de uma nova série pode retroagir no máximo 90 dias.');
  if (regraAnterior) {
    if (proximasDevidas(dados, hoje, 1).length)
      throw new RegraLocal('Aguarde a atualização das ocorrências e tente novamente.');
  }
  if (!Object.keys(dados.categoriasMissoes).length) {
    for (const categoria of categoriasIniciais(agora))
      dados.categoriasMissoes[categoria.id] = categoria;
  }
  const categoria = dados.categoriasMissoes[v.categoriaId];
  if (!categoria || (categoria.arquivadoEm && m?.categoriaId !== categoria.id))
    throw new Error('Categoria inválida');
  let vinculo: Missao['vinculo'] = { tipo: 'nenhum' };
  if (v.vinculo !== 'nenhum') {
    const [tipo, id] = v.vinculo.split(':');
    if (!id) throw new Error('Vínculo inválido');
    if (tipo === 'local') {
      const local = dados.locais[id];
      if (
        !local ||
        (local.arquivadoEm && !(m?.vinculo.tipo === 'local' && m.vinculo.localId === id))
      )
        throw new Error('Local inválido');
      vinculo = { tipo: 'local', localId: id };
    } else {
      if (!Object.keys(dados.categoriasLocais).length) {
        for (const c of categoriasLocaisIniciais(agora)) dados.categoriasLocais[c.id] = c;
      }
      const cat = dados.categoriasLocais[id];
      if (
        !cat ||
        (cat.arquivadoEm &&
          !(m?.vinculo.tipo === 'categoriaLocal' && m.vinculo.categoriaLocalId === id))
      )
        throw new Error('Categoria de local inválida');
      vinculo = { tipo: 'categoriaLocal', categoriaLocalId: id };
    }
  }
  const id = m?.id ?? ctx.novoId();
  const checklist: Missao['checklist'] = {};
  for (const [ordem, item] of v.itens.entries()) {
    const antigo = item.registroId ? m?.checklist[item.registroId] : undefined;
    if (item.registroId && !antigo) throw new Error('Item inválido');
    checklist[item.registroId ?? ctx.novoId()] = {
      titulo: item.titulo,
      concluido: repetida ? false : (antigo?.concluido ?? false),
      ordem,
    };
  }
  const nova: Missao = {
    id,
    titulo: v.titulo,
    descricao: v.descricao || undefined,
    categoriaId: v.categoriaId,
    prioridade: v.prioridade,
    vinculo,
    dataInicio: v.dataInicio || undefined,
    dataPrazo: v.dataPrazo || undefined,
    checklist,
    politicaAtraso: v.politicaAtraso,
    politicaOcorrenciaPerdida: v.politicaOcorrenciaPerdida,
    status: m?.status ?? 'pendente',
    concluidaEm: m?.concluidaEm,
    encerramento: m?.encerramento,
    criadaEm: m?.criadaEm ?? agora,
    atualizadaEm: agora,
    revisao: (m?.revisao ?? 0) + 1,
  };
  if (repetida) {
    const rid = regraAnterior?.id ?? ctx.novoId();
    const dias = [...v.diasSemana].sort((a, b) => a - b);
    const mudouAgenda =
      !!regraAnterior &&
      (regraAnterior.tipo !== v.modalidade ||
        regraAnterior.dataInicio !== v.dataInicio ||
        (regraAnterior.dataFim ?? '') !== v.dataPrazo ||
        (regraAnterior.tipo === 'semanal' &&
          v.modalidade === 'semanal' &&
          JSON.stringify([...regraAnterior.diasSemana].sort((a, b) => a - b)) !==
            JSON.stringify(dias)));
    const base = {
      id: rid,
      missaoId: id,
      dataInicio: v.dataInicio,
      dataFim: v.dataPrazo || undefined,
      vigenteDesde: mudouAgenda ? deslocarDia(hoje, 1) : regraAnterior?.vigenteDesde,
      geradaAte: regraAnterior?.geradaAte,
      criadaEm: regraAnterior?.criadaEm ?? agora,
      atualizadaEm: agora,
      revisao: (regraAnterior?.revisao ?? 0) + 1,
    };
    dados.recorrencias[rid] =
      v.modalidade === 'semanal'
        ? { ...base, tipo: 'semanal', diasSemana: dias }
        : { ...base, tipo: 'diaria' };
    nova.recorrenciaId = rid;
    nova.status = 'pendente';
    delete nova.concluidaEm;
    delete nova.encerramento;
    dados.missoes[id] = nova;
    reconciliarPrazos(dados, ctx);
    return id;
  }
  dados.missoes[id] = nova;
  // Itens mantidos preservam sua marcação. Remover o último item de uma missão concluída
  // preserva conclusão; adicionar item pendente reabre a missão.
  reconciliarChecklist(dados, nova, ctx);
  expirar(dados, nova, ctx);
  return id;
}
export function marcarItem(
  dados: Dados,
  id: string,
  revisao: number,
  itemId: string,
  marcado: boolean,
  ctx: Contexto,
) {
  const m = obter(dados, id, revisao);
  if (
    m.encerramento ||
    situacao(m, dataLocal(ctx.agora)) === 'Agendada' ||
    podeExpirar(m, dataLocal(ctx.agora))
  )
    throw new Error('Missão indisponível');
  const item = m.checklist[itemId];
  if (!item) throw new Error('Item inexistente');
  if (item.concluido === marcado) return;
  if (
    m.status === 'concluida' &&
    !marcado &&
    m.politicaAtraso === 'encerrarNaoRealizada' &&
    m.dataPrazo &&
    m.dataPrazo < dataLocal(ctx.agora)
  )
    throw new Error('Altere o prazo ou política primeiro');
  item.concluido = marcado;
  reconciliarChecklist(dados, m, ctx);
  atualizar(m, ctx, dados);
}
export function concluirManual(dados: Dados, id: string, revisao: number, ctx: Contexto) {
  const m = obter(dados, id, revisao);
  if (
    Object.keys(m.checklist).length ||
    m.encerramento ||
    situacao(m, dataLocal(ctx.agora)) === 'Agendada' ||
    podeExpirar(m, dataLocal(ctx.agora))
  )
    throw new Error('Conclusão não permitida');
  if (m.status === 'concluida') return;
  concluir(dados, m, ctx);
  atualizar(m, ctx, dados);
}
export function reabrirMissao(dados: Dados, id: string, revisao: number, ctx: Contexto) {
  const m = obter(dados, id, revisao);
  if (m.status === 'pendente' && !m.encerramento) return;
  const hoje = dataLocal(ctx.agora);
  if (m.politicaAtraso === 'encerrarNaoRealizada' && m.dataPrazo && m.dataPrazo < hoje)
    throw new Error('Altere o prazo ou política primeiro');
  if (m.status === 'concluida' && Object.keys(m.checklist).length)
    throw new Error('Desmarque um item para reabrir');
  reabrir(dados, m, ctx);
  reconciliarChecklist(dados, m, ctx);
  atualizar(m, ctx, dados);
}
export function excluirMissao(dados: Dados, id: string, revisao: number, ctx: Contexto) {
  const m = obterModelo(dados, id, revisao);
  const regra = regraDaMissao(dados, m);
  const agora = ctx.agora.toISOString();
  function lixeira(
    colecao: 'missoes' | 'recorrencias' | 'ocorrencias',
    registro: Missao | Recorrencia | Dados['ocorrencias'][string],
  ) {
    const lid = ctx.novoId();
    dados.lixeira[lid] = {
      id: lid,
      colecao,
      registroId: registro.id,
      conteudo: structuredClone(registro),
      excluidoEm: agora,
      expiraEm: new Date(ctx.agora.getTime() + 30 * 86400000).toISOString(),
      criadaEm: agora,
      atualizadaEm: agora,
      revisao: 1,
    };
  }
  lixeira('missoes', m);
  for (const o of Object.values(dados.ocorrencias))
    if (o.missaoId === id) {
      lixeira('ocorrencias', o);
      delete dados.ocorrencias[o.id];
    }
  if (regra) {
    lixeira('recorrencias', regra);
    delete dados.recorrencias[regra.id];
  }
  delete dados.missoes[id];
}
export function restaurarMissao(dados: Dados, lixeiraId: string, ctx: Contexto) {
  const l = dados.lixeira[lixeiraId];
  if (
    !l ||
    l.colecao !== 'missoes' ||
    Date.parse(l.expiraEm) <= ctx.agora.getTime() ||
    dados.missoes[l.registroId]
  )
    throw new RegraLocal('Restauração não permitida.');
  const m = esquemaMissao.parse(l.conteudo);
  if (!dados.categoriasMissoes[m.categoriaId]) throw new RegraLocal('Categoria indisponível.');
  if (m.vinculo.tipo === 'local' && !dados.locais[m.vinculo.localId])
    throw new RegraLocal('O local vinculado não está disponível.');
  if (m.vinculo.tipo === 'categoriaLocal' && !dados.categoriasLocais[m.vinculo.categoriaLocalId])
    throw new RegraLocal('A categoria de local não está disponível.');
  const grupo = Object.values(dados.lixeira).filter(
    (x) => x.excluidoEm === l.excluidoEm && x.expiraEm === l.expiraEm,
  );
  if (m.recorrenciaId) {
    const lr = grupo.find((x) => x.colecao === 'recorrencias' && x.registroId === m.recorrenciaId);
    if (!lr || dados.recorrencias[m.recorrenciaId])
      throw new RegraLocal('A regra da série não está disponível.');
    const r = esquemaRecorrencia.parse(lr.conteudo);
    if (r.missaoId !== m.id) throw new RegraLocal('Regra incompatível.');
    // Não cobrar dias em que a série esteve na lixeira.
    const amanha = deslocarDia(dataLocal(ctx.agora), 1);
    r.vigenteDesde = r.vigenteDesde && r.vigenteDesde > amanha ? r.vigenteDesde : amanha;
    r.revisao++;
    r.atualizadaEm = ctx.agora.toISOString();
    dados.recorrencias[r.id] = r;
    delete dados.lixeira[lr.id];
    for (const lo of grupo.filter((x) => x.colecao === 'ocorrencias')) {
      const o = esquemaOcorrencia.parse(lo.conteudo);
      if (o.missaoId !== m.id) continue;
      if (dados.ocorrencias[o.id]) throw new RegraLocal('Ocorrência já existente.');
      o.revisao++;
      o.atualizadaEm = ctx.agora.toISOString();
      dados.ocorrencias[o.id] = o;
      delete dados.lixeira[lo.id];
    }
  }
  dados.missoes[m.id] = m;
  atualizar(m, ctx);
  delete dados.lixeira[lixeiraId];
  reconciliarPrazos(dados, ctx);
}
export function correspondeLocal(dados: Dados, m: Missao, filtro: string) {
  if (!filtro || entradaPara(m).vinculo === filtro) return true;
  const [tipo, id] = filtro.split(':');
  if (!id) return false;
  if (tipo === 'local' && m.vinculo.tipo === 'categoriaLocal') {
    const l = dados.locais[id];
    return !!l && !l.arquivadoEm && l.categoriaId === m.vinculo.categoriaLocalId;
  }
  if (tipo === 'categoriaLocal' && m.vinculo.tipo === 'local')
    return dados.locais[m.vinculo.localId]?.categoriaId === id;
  return false;
}
export const FILTROS = [
  'Todas',
  'Pendentes',
  'Hoje',
  'Próximas',
  'Atrasadas',
  'Concluídas',
  'Encerradas',
  'Séries',
] as const;
export type Filtro = (typeof FILTROS)[number];
export function selecionarMissoes(
  dados: Dados,
  hoje: string,
  filtro: Filtro,
  categoria = '',
  prioridade = '',
  local = '',
) {
  return (
    filtro === 'Séries' ? Object.values(dados.missoes).filter(ehSerie) : projetarLista(dados, hoje)
  )
    .filter((m) => {
      const s = situacao(m, hoje);
      if (
        (categoria && m.categoriaId !== categoria) ||
        (prioridade && m.prioridade !== prioridade) ||
        !correspondeLocal(dados, m, local)
      )
        return false;
      switch (filtro) {
        case 'Séries':
          return true;
        case 'Todas':
          return !m.encerramento;
        case 'Pendentes':
          return m.status === 'pendente' && !m.encerramento;
        case 'Hoje':
          return (
            (s === 'Pendente' || s === 'Atrasada') &&
            (m.dataInicio === hoje ||
              m.dataPrazo === hoje ||
              (!!m.dataInicio && !!m.dataPrazo && m.dataInicio <= hoje && hoje <= m.dataPrazo) ||
              (!m.dataPrazo && (!m.dataInicio || m.dataInicio <= hoje)))
          );
        case 'Próximas':
          return s === 'Agendada' || (s === 'Pendente' && !!m.dataPrazo && m.dataPrazo > hoje);
        case 'Atrasadas':
          return s === 'Atrasada';
        case 'Concluídas':
          return s === 'Concluída';
        case 'Encerradas':
          return s === 'Não realizada';
      }
    })
    .sort((a, b) => {
      const rank = (m: Missao) =>
        situacao(m, hoje) === 'Atrasada'
          ? 0
          : m.status === 'pendente' &&
              !m.encerramento &&
              (m.dataPrazo === hoje || m.dataInicio === hoje)
            ? 1
            : m.status === 'pendente' && !m.encerramento
              ? 2
              : 3;
      const pr = { alta: 0, normal: 1, baixa: 2 };
      return (
        rank(a) - rank(b) ||
        pr[a.prioridade] - pr[b.prioridade] ||
        (a.dataPrazo ?? '9999').localeCompare(b.dataPrazo ?? '9999') ||
        a.id.localeCompare(b.id)
      );
    });
}
