import { describe, expect, test } from 'vitest';
import { dadosVazios, esquemaDados, type Dados } from '../../nucleo/dados/contratos';
import { ConflitoLocal, RegraLocal } from '../../nucleo/dados/repositorio';
import {
  categoriasIniciais,
  entradaPara,
  salvarMissao,
  marcarItem,
  concluirManual,
  excluirMissao,
  selecionarMissoes,
  type Contexto,
} from '../missoes/regras';
import {
  categoriasDe,
  salvarCategoria,
  alterarArquivoCategoria,
  excluirCategoria,
  esquemaEntradaLocal,
  entradaLocal,
  salvarLocal,
  definirCasa,
  arquivarLocal,
  assinaturaPendentes,
  referenciasLocal,
  referenciasCategoria,
  excluirLocal,
  restaurarRegistro,
  reativarLocal,
} from './regras';

const ctx: Contexto = { agora: new Date(2026, 11, 17, 12), novoId: () => crypto.randomUUID() };
const hoje = '2026-12-17';
const catLocal = (d: Dados) =>
  categoriasDe(d, 'categoriasLocais', ctx.agora.toISOString()).find((c) => c.nome === 'Mercado')!
    .id;
const criarLocal = (d: Dados, nome = 'Mercado fictício', tipo: 'fixo' | 'temporario' = 'fixo') =>
  salvarLocal(
    d,
    {
      ...entradaLocal(),
      nome,
      tipo,
      categoriaId: catLocal(d),
      latitude: '-27,0',
      longitude: '-49.0',
    },
    ctx,
  );
const criarMissao = (d: Dados, vinculo: string, titulo = 'Compra fictícia', checklist = false) =>
  salvarMissao(
    d,
    {
      ...entradaPara(),
      categoriaId: categoriasDe(d, 'categoriasMissoes', ctx.agora.toISOString())[0]!.id,
      titulo,
      vinculo,
      itens: checklist ? [{ titulo: 'Caderno' }] : [],
    },
    ctx,
  );
const valida = (d: Dados) => expect(esquemaDados.safeParse(d).success).toBe(true);

describe('categorias e locais', () => {
  test('separa categorias por finalidade, preserva IDs iniciais e valida duplicação por grupo', () => {
    const d = dadosVazios();
    const entrada = { nome: 'Nova categoria', icone: 'music', cor: '#ff83cf' };
    const a = salvarCategoria(d, 'categoriasMissoes', entrada, ctx);
    const b = salvarCategoria(d, 'categoriasLocais', entrada, ctx);
    expect(a).not.toBe(b);
    expect(d.categoriasMissoes[a]?.cor).toBe('#FF83CF');
    expect(() =>
      salvarCategoria(d, 'categoriasLocais', { ...entrada, nome: ' NOVA CATEGORIA ' }, ctx),
    ).toThrow(RegraLocal);
    const inicial = categoriasIniciais(ctx.agora.toISOString())[0]!;
    expect(d.categoriasMissoes[inicial.id]?.nome).toBe('Casa');
    valida(d);
  });
  test('valida coordenadas e link autorizado sem executar requisições', () => {
    const d = dadosVazios();
    const entrada = {
      ...entradaLocal(),
      nome: 'Fictício',
      categoriaId: catLocal(d),
      latitude: '90',
      longitude: '-180',
      urlMaps: 'https://maps.app.goo.gl/exemplo',
    };
    expect(esquemaEntradaLocal.safeParse(entrada).success).toBe(true);
    for (const v of [
      { latitude: '90.01' },
      { longitude: '-181' },
      { latitude: '' },
      { longitude: '1e3' },
      { urlMaps: 'https://google.com.evil.test/maps' },
      { urlMaps: 'javascript:alert(1)' },
      { urlMaps: 'http://www.google.com/maps' },
      { cor: 'red' },
      { icone: 'nao-existe' },
    ])
      expect(esquemaEntradaLocal.safeParse({ ...entrada, ...v }).success).toBe(false);
    const id = criarLocal(d);
    expect(d.locais[id]?.coordenadas).toEqual({ latitude: -27, longitude: -49 });
    expect(d.locais[id]?.icone).toBeUndefined();
    valida(d);
  });
  test('troca Casa sem reescrever local antigo e rejeita temporário', () => {
    const d = dadosVazios(),
      a = criarLocal(d, 'Casa antiga'),
      b = criarLocal(d, 'Casa nova'),
      t = criarLocal(d, 'Temporário', 'temporario');
    definirCasa(d, a, 1, undefined);
    const original = structuredClone(d.locais[a]);
    definirCasa(d, b, 1, a);
    expect(d.configuracoes.casaId).toBe(b);
    expect(d.locais[a]).toEqual(original);
    expect(() => definirCasa(d, t, 1, b)).toThrow(RegraLocal);
    expect(() => definirCasa(d, a, 1, undefined)).toThrow(ConflitoLocal);
    expect(() =>
      salvarLocal(d, { ...entradaLocal(d.locais[b]), tipo: 'temporario' }, ctx, d.locais[b]),
    ).toThrow(RegraLocal);
    valida(d);
  });
  test('categoria de local pode ser usada sem local cadastrado; checklist único em todos os locais', () => {
    const d = dadosVazios(),
      cat = catLocal(d);
    const m = criarMissao(d, 'categoriaLocal:' + cat, 'Lista', true);
    const a = criarLocal(d, 'Mercado A'),
      b = criarLocal(d, 'Mercado B');
    for (const l of [a, b])
      expect(selecionarMissoes(d, hoje, 'Todas', '', '', 'local:' + l).map((x) => x.id)).toEqual([
        m,
      ]);
    marcarItem(d, m, 1, Object.keys(d.missoes[m]!.checklist)[0]!, true, ctx);
    expect(selecionarMissoes(d, hoje, 'Concluídas', '', '', 'local:' + b)[0]?.id).toBe(m);
    expect(Object.keys(d.missoes)).toHaveLength(1);
    valida(d);
  });
  test('arquivamento exige destino explícito, preserva histórico e missões da categoria', () => {
    const d = dadosVazios(),
      a = criarLocal(d, 'A'),
      b = criarLocal(d, 'B');
    definirCasa(d, a, 1, undefined);
    const p = criarMissao(d, 'local:' + a),
      c = criarMissao(d, 'local:' + a, 'Feita'),
      cat = criarMissao(d, 'categoriaLocal:' + catLocal(d), 'Compartilhada');
    concluirManual(d, c, 1, ctx);
    const historico = structuredClone(d.historico);
    expect(() => arquivarLocal(d, a, 1, '', 'nenhum', ctx, a)).toThrow(ConflitoLocal);
    expect(() => arquivarLocal(d, a, 1, assinaturaPendentes(d, a), 'local:' + a, ctx, a)).toThrow(
      RegraLocal,
    );
    arquivarLocal(d, a, 1, assinaturaPendentes(d, a), 'local:' + b, ctx, a);
    expect(d.missoes[p]?.vinculo).toEqual({ tipo: 'local', localId: b });
    expect(d.missoes[c]?.vinculo).toEqual({ tipo: 'local', localId: a });
    expect(d.missoes[cat]?.vinculo).toEqual({
      tipo: 'categoriaLocal',
      categoriaLocalId: catLocal(d),
    });
    expect(d.historico).toEqual(historico);
    expect(d.configuracoes.casaId).toBeUndefined();
    expect(d.locais[a]?.arquivadoEm).toBeTruthy();
    expect(selecionarMissoes(d, hoje, 'Todas', '', '', 'local:' + a).map((m) => m.id)).toEqual([c]);
    reativarLocal(d, a, 2, ctx);
    expect(d.locais[a]?.arquivadoEm).toBeUndefined();
    valida(d);
  });
  test('bloqueia exclusão de referências ativas e restauráveis', () => {
    const d = dadosVazios(),
      a = criarLocal(d);
    const m = criarMissao(d, 'local:' + a);
    expect(referenciasLocal(d, a, ctx.agora.getTime())).toBe(1);
    excluirMissao(d, m, 1, ctx);
    expect(() => excluirLocal(d, a, 1, ctx)).toThrow(RegraLocal);
    expect(referenciasCategoria(d, 'categoriasLocais', catLocal(d), ctx.agora.getTime())).toBe(1);
    expect(() => excluirCategoria(d, 'categoriasLocais', catLocal(d), 1, ctx)).toThrow(RegraLocal);
    valida(d);
  });
  test('exclui e restaura local e categoria preservando ID; restauração vencida não altera dados', () => {
    const d = dadosVazios(),
      a = criarLocal(d);
    excluirLocal(d, a, 1, ctx);
    const lixo = Object.keys(d.lixeira)[0]!;
    expect(d.locais[a]).toBeUndefined();
    expect(() => restaurarRegistro(d, lixo, { ...ctx, agora: new Date(2027, 1, 1) })).toThrow(
      RegraLocal,
    );
    restaurarRegistro(d, lixo, ctx);
    expect(d.locais[a]?.revisao).toBe(2);
    const c = salvarCategoria(
      d,
      'categoriasLocais',
      { nome: 'Teste', icone: 'house', cor: '#FFFFFF' },
      ctx,
    );
    excluirCategoria(d, 'categoriasLocais', c, 1, ctx);
    restaurarRegistro(d, Object.keys(d.lixeira)[0]!, ctx);
    expect(d.categoriasLocais[c]?.revisao).toBe(2);
    valida(d);
  });
  test('arquiva categoria preservando vínculos e protege a última ativa', () => {
    const d = dadosVazios(),
      a = criarLocal(d),
      cat = catLocal(d);
    const m = criarMissao(d, 'categoriaLocal:' + cat);
    alterarArquivoCategoria(d, 'categoriasLocais', cat, 1, true, ctx);
    expect(d.locais[a]?.categoriaId).toBe(cat);
    expect(d.missoes[m]?.vinculo).toEqual({ tipo: 'categoriaLocal', categoriaLocalId: cat });
    expect(() => criarLocal(d, 'Novo')).toThrow(RegraLocal);
    const outras = Object.values(d.categoriasLocais).filter((c) => !c.arquivadoEm);
    for (const c of outras.slice(0, -1))
      alterarArquivoCategoria(d, 'categoriasLocais', c.id, c.revisao, true, ctx);
    const ultima = outras.at(-1)!;
    expect(() =>
      alterarArquivoCategoria(d, 'categoriasLocais', ultima.id, ultima.revisao, true, ctx),
    ).toThrow(RegraLocal);
    valida(d);
  });
});
