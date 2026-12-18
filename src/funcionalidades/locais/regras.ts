import { z } from 'zod';
import { iconeConhecido } from '../../nucleo/dados/catalogoIcones';
import {
  esquemaCategoriaLocal,
  esquemaCategoriaMissao,
  esquemaLocal,
  esquemaMissao,
  type CategoriaMissao,
  type Dados,
  type Local,
  type Missao,
} from '../../nucleo/dados/contratos';
import { ConflitoLocal, RegraLocal } from '../../nucleo/dados/repositorio';
import { categoriasIniciais, type Contexto } from '../missoes/regras';

export type ColecaoCategoria = 'categoriasMissoes' | 'categoriasLocais';
export type Categoria = CategoriaMissao;
import { categoriasLocaisIniciais } from './categoriasIniciais';
export function categoriasDe(dados: Dados, colecao: ColecaoCategoria, agora: string): Categoria[] {
  const existentes = Object.values(dados[colecao]);
  return existentes.length
    ? existentes
    : colecao === 'categoriasMissoes'
      ? categoriasIniciais(agora)
      : categoriasLocaisIniciais(agora);
}
function materializar(dados: Dados, colecao: ColecaoCategoria, ctx: Contexto) {
  if (!Object.keys(dados[colecao]).length) {
    for (const c of categoriasDe(dados, colecao, ctx.agora.toISOString())) dados[colecao][c.id] = c;
  }
}
const cor = z.string().regex(/^#[A-Fa-f0-9]{6}$/, 'Informe uma cor hexadecimal válida (#RRGGBB).');
const icone = z.string().refine((v): boolean => iconeConhecido(v), 'Escolha um ícone do catálogo.');
export const esquemaEntradaCategoria = z.object({
  nome: z.string().trim().min(1, 'Informe o nome.').max(80, 'Use até 80 caracteres.'),
  cor,
  icone,
});
export type EntradaCategoria = z.infer<typeof esquemaEntradaCategoria>;
const normalizar = (s: string) => s.normalize('NFKC').trim().toLocaleLowerCase('pt-BR');
export function nomeCategoriaEmUso(
  dados: Dados,
  colecao: ColecaoCategoria,
  nome: string,
  exceto?: string,
) {
  return categoriasDe(dados, colecao, '2000-01-01T00:00:00Z').some(
    (c) => c.id !== exceto && normalizar(c.nome) === normalizar(nome),
  );
}
function obterCategoria(dados: Dados, colecao: ColecaoCategoria, id: string, revisao: number) {
  const c = dados[colecao][id];
  if (!c || c.revisao !== revisao) throw new ConflitoLocal();
  return c;
}
function atualizar(registro: { revisao: number; atualizadaEm: string }, ctx: Contexto) {
  registro.revisao += 1;
  registro.atualizadaEm = ctx.agora.toISOString();
}
export function salvarCategoria(
  dados: Dados,
  colecao: ColecaoCategoria,
  entrada: EntradaCategoria,
  ctx: Contexto,
  anterior?: { id: string; revisao: number },
) {
  const v = esquemaEntradaCategoria.parse(entrada);
  materializar(dados, colecao, ctx);
  const c = anterior ? obterCategoria(dados, colecao, anterior.id, anterior.revisao) : undefined;
  if (nomeCategoriaEmUso(dados, colecao, v.nome, c?.id))
    throw new RegraLocal('Já existe uma categoria com esse nome neste grupo.');
  const id = c?.id ?? ctx.novoId(),
    agora = ctx.agora.toISOString();
  dados[colecao][id] = {
    ...v,
    cor: v.cor.toUpperCase(),
    id,
    criadaEm: c?.criadaEm ?? agora,
    atualizadaEm: agora,
    revisao: (c?.revisao ?? 0) + 1,
    arquivadoEm: c?.arquivadoEm,
  };
  return id;
}
export function alterarArquivoCategoria(
  dados: Dados,
  colecao: ColecaoCategoria,
  id: string,
  revisao: number,
  arquivar: boolean,
  ctx: Contexto,
) {
  materializar(dados, colecao, ctx);
  const c = obterCategoria(dados, colecao, id, revisao);
  if (arquivar === !!c.arquivadoEm) return;
  if (arquivar && Object.values(dados[colecao]).filter((x) => !x.arquivadoEm).length <= 1)
    throw new RegraLocal('Mantenha pelo menos uma categoria ativa neste grupo.');
  if (arquivar) c.arquivadoEm = ctx.agora.toISOString();
  else delete c.arquivadoEm;
  atualizar(c, ctx);
}

const coordenada = (limite: number, rotulo: string) =>
  z
    .string()
    .trim()
    .refine((v) => {
      if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(v)) return false;
      const n = Number(v.replace(',', '.'));
      return Number.isFinite(n) && n >= -limite && n <= limite;
    }, `Informe ${rotulo} entre -${limite} e ${limite}.`);
export function linkMapsValido(valor: string) {
  if (!valor) return true;
  try {
    const u = new URL(valor);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    if (
      u.hostname === 'maps.app.goo.gl' ||
      u.hostname === 'maps.google.com' ||
      u.hostname === 'maps.google.com.br'
    )
      return true;
    if (u.hostname === 'goo.gl') return /^\/maps(?:\/|$)/.test(u.pathname);
    return (
      ['google.com', 'www.google.com', 'google.com.br', 'www.google.com.br'].includes(u.hostname) &&
      /^\/maps(?:\/|$)/.test(u.pathname)
    );
  } catch {
    return false;
  }
}
export const esquemaEntradaLocal = z.object({
  nome: z.string().trim().min(1, 'Informe o nome.').max(100, 'Use até 100 caracteres.'),
  tipo: z.enum(['fixo', 'temporario']),
  categoriaId: z.uuid('Escolha uma categoria de local.'),
  latitude: coordenada(90, 'latitude'),
  longitude: coordenada(180, 'longitude'),
  descricao: z.string().trim().max(3000, 'Use até 3000 caracteres.'),
  endereco: z.string().trim().max(300, 'Use até 300 caracteres.'),
  urlMaps: z
    .string()
    .trim()
    .max(2000, 'Link muito longo.')
    .refine(linkMapsValido, 'Informe um link HTTPS do Google Maps.'),
  icone: z.union([z.literal(''), icone]),
  cor: z.union([z.literal(''), cor]),
});
export type EntradaLocal = z.infer<typeof esquemaEntradaLocal>;
export function entradaLocal(l?: Local): EntradaLocal {
  return {
    nome: l?.nome ?? '',
    tipo: l?.tipo ?? 'fixo',
    categoriaId: l?.categoriaId ?? '',
    latitude: l ? String(l.coordenadas.latitude) : '',
    longitude: l ? String(l.coordenadas.longitude) : '',
    descricao: l?.descricao ?? '',
    endereco: l?.endereco ?? '',
    urlMaps: l?.urlMaps ?? '',
    icone: l?.icone ?? '',
    cor: l?.cor ?? '',
  };
}
function obterLocal(dados: Dados, id: string, revisao: number) {
  const l = dados.locais[id];
  if (!l || l.revisao !== revisao) throw new ConflitoLocal();
  return l;
}
export function salvarLocal(
  dados: Dados,
  entrada: EntradaLocal,
  ctx: Contexto,
  anterior?: { id: string; revisao: number },
) {
  const v = esquemaEntradaLocal.parse(entrada);
  materializar(dados, 'categoriasLocais', ctx);
  const l = anterior ? obterLocal(dados, anterior.id, anterior.revisao) : undefined;
  const c = dados.categoriasLocais[v.categoriaId];
  if (!c || (c.arquivadoEm && l?.categoriaId !== c.id))
    throw new RegraLocal('Escolha uma categoria de local ativa.');
  if (l && dados.configuracoes.casaId === l.id && v.tipo !== 'fixo')
    throw new RegraLocal('Casa precisa ser um local fixo. Altere a definição de Casa primeiro.');
  const id = l?.id ?? ctx.novoId(),
    agora = ctx.agora.toISOString();
  dados.locais[id] = {
    id,
    nome: v.nome,
    tipo: v.tipo,
    categoriaId: v.categoriaId,
    coordenadas: {
      latitude: Number(v.latitude.replace(',', '.')),
      longitude: Number(v.longitude.replace(',', '.')),
    },
    descricao: v.descricao || undefined,
    endereco: v.endereco || undefined,
    urlMaps: v.urlMaps || undefined,
    icone: v.icone || undefined,
    cor: v.cor.toUpperCase() || undefined,
    arquivadoEm: l?.arquivadoEm,
    criadaEm: l?.criadaEm ?? agora,
    atualizadaEm: agora,
    revisao: (l?.revisao ?? 0) + 1,
  };
  return id;
}
export function definirCasa(
  dados: Dados,
  id: string | undefined,
  revisao: number | undefined,
  casaEsperada: string | undefined,
) {
  if (dados.configuracoes.casaId !== casaEsperada) throw new ConflitoLocal();
  if (id === undefined) {
    delete dados.configuracoes.casaId;
    return;
  }
  if (revisao === undefined) throw new ConflitoLocal();
  const l = obterLocal(dados, id, revisao);
  if (l.tipo !== 'fixo' || l.arquivadoEm)
    throw new RegraLocal('Casa precisa ser um local fixo ativo.');
  dados.configuracoes.casaId = id;
}
export const pendentesEspecificas = (dados: Dados, id: string) =>
  Object.values(dados.missoes).filter(
    (m) =>
      m.status === 'pendente' &&
      !m.encerramento &&
      m.vinculo.tipo === 'local' &&
      m.vinculo.localId === id,
  );
export const assinaturaPendentes = (dados: Dados, id: string) =>
  pendentesEspecificas(dados, id)
    .map((m) => m.id + ':' + m.revisao)
    .sort()
    .join('|');
function destinoAtivo(dados: Dados, destino: string, origem: string): Missao['vinculo'] {
  if (destino === 'nenhum') return { tipo: 'nenhum' };
  const [tipo, id, ...extra] = destino.split(':');
  if (!id || extra.length) throw new RegraLocal('Escolha um destino válido.');
  if (tipo === 'local' && id !== origem && dados.locais[id] && !dados.locais[id].arquivadoEm)
    return { tipo: 'local', localId: id };
  if (
    tipo === 'categoriaLocal' &&
    dados.categoriasLocais[id] &&
    !dados.categoriasLocais[id].arquivadoEm
  )
    return { tipo: 'categoriaLocal', categoriaLocalId: id };
  throw new RegraLocal('O destino não está disponível.');
}
export function arquivarLocal(
  dados: Dados,
  id: string,
  revisao: number,
  assinatura: string,
  destino: string,
  ctx: Contexto,
  casaEsperada?: string,
) {
  const l = obterLocal(dados, id, revisao);
  if (l.arquivadoEm) return;
  if (assinatura !== assinaturaPendentes(dados, id) || dados.configuracoes.casaId !== casaEsperada)
    throw new ConflitoLocal();
  const pendentes = pendentesEspecificas(dados, id);
  if (pendentes.length) {
    const vinculo = destinoAtivo(dados, destino, id);
    for (const m of pendentes) {
      m.vinculo = structuredClone(vinculo);
      atualizar(m, ctx);
    }
  }
  l.arquivadoEm = ctx.agora.toISOString();
  atualizar(l, ctx);
  if (dados.configuracoes.casaId === id) delete dados.configuracoes.casaId;
}
export function reativarLocal(dados: Dados, id: string, revisao: number, ctx: Contexto) {
  const l = obterLocal(dados, id, revisao);
  if (!l.arquivadoEm) return;
  delete l.arquivadoEm;
  atualizar(l, ctx);
}
function missoesRestauraveis(dados: Dados, agora: number) {
  return Object.values(dados.lixeira)
    .filter((l) => l.colecao === 'missoes' && Date.parse(l.expiraEm) > agora)
    .flatMap((l) => {
      const r = esquemaMissao.safeParse(l.conteudo);
      return r.success ? [r.data] : [];
    });
}
function locaisRestauraveis(dados: Dados, agora: number) {
  return Object.values(dados.lixeira)
    .filter((l) => l.colecao === 'locais' && Date.parse(l.expiraEm) > agora)
    .flatMap((l) => {
      const r = esquemaLocal.safeParse(l.conteudo);
      return r.success ? [r.data] : [];
    });
}
export function referenciasCategoria(
  dados: Dados,
  colecao: ColecaoCategoria,
  id: string,
  agora: number,
) {
  const missoes = [...Object.values(dados.missoes), ...missoesRestauraveis(dados, agora)];
  if (colecao === 'categoriasMissoes') return missoes.filter((m) => m.categoriaId === id).length;
  return (
    missoes.filter((m) => m.vinculo.tipo === 'categoriaLocal' && m.vinculo.categoriaLocalId === id)
      .length +
    [...Object.values(dados.locais), ...locaisRestauraveis(dados, agora)].filter(
      (l) => l.categoriaId === id,
    ).length
  );
}
export function referenciasLocal(dados: Dados, id: string, agora: number) {
  return [...Object.values(dados.missoes), ...missoesRestauraveis(dados, agora)].filter(
    (m) => m.vinculo.tipo === 'local' && m.vinculo.localId === id,
  ).length;
}
function moverLixeira(
  dados: Dados,
  colecao: 'locais' | ColecaoCategoria,
  registro: Local | Categoria,
  ctx: Contexto,
) {
  const id = ctx.novoId(),
    agora = ctx.agora.toISOString();
  dados.lixeira[id] = {
    id,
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
export function excluirCategoria(
  dados: Dados,
  colecao: ColecaoCategoria,
  id: string,
  revisao: number,
  ctx: Contexto,
) {
  materializar(dados, colecao, ctx);
  const c = obterCategoria(dados, colecao, id, revisao);
  if (referenciasCategoria(dados, colecao, id, ctx.agora.getTime()))
    throw new RegraLocal(
      'Esta categoria está em uso. Reclassifique os registros ou arquive a categoria.',
    );
  if (!c.arquivadoEm && Object.values(dados[colecao]).filter((c) => !c.arquivadoEm).length <= 1)
    throw new RegraLocal('Mantenha pelo menos uma categoria ativa neste grupo.');
  moverLixeira(dados, colecao, c, ctx);
  delete dados[colecao][id];
}
export function excluirLocal(dados: Dados, id: string, revisao: number, ctx: Contexto) {
  const l = obterLocal(dados, id, revisao);
  if (dados.configuracoes.casaId === id)
    throw new RegraLocal('Retire a definição de Casa primeiro.');
  if (referenciasLocal(dados, id, ctx.agora.getTime()))
    throw new RegraLocal(
      'Este local está vinculado a missões. Arquive-o ou altere os vínculos antes de excluir.',
    );
  moverLixeira(dados, 'locais', l, ctx);
  delete dados.locais[id];
}
export function restaurarRegistro(dados: Dados, id: string, ctx: Contexto) {
  const l = dados.lixeira[id];
  if (!l || Date.parse(l.expiraEm) <= ctx.agora.getTime())
    throw new RegraLocal('O prazo de restauração terminou.');
  if (l.colecao === 'locais') {
    const registro = esquemaLocal.parse(l.conteudo);
    if (dados.locais[registro.id] || !dados.categoriasLocais[registro.categoriaId])
      throw new RegraLocal('O ID ou categoria do local não está disponível.');
    atualizar(registro, ctx);
    dados.locais[registro.id] = registro;
  } else if (l.colecao === 'categoriasMissoes' || l.colecao === 'categoriasLocais') {
    const esquema =
      l.colecao === 'categoriasMissoes' ? esquemaCategoriaMissao : esquemaCategoriaLocal;
    const registro = esquema.parse(l.conteudo);
    if (dados[l.colecao][registro.id] || nomeCategoriaEmUso(dados, l.colecao, registro.nome))
      throw new RegraLocal(
        'Já existe uma categoria com esse ID ou nome. Renomeie a existente para restaurar.',
      );
    atualizar(registro, ctx);
    dados[l.colecao][registro.id] = registro;
  } else throw new RegraLocal('Registro não pertence a locais ou categorias.');
  delete dados.lixeira[id];
}
