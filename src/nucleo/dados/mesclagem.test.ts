import { expect, test } from 'vitest';
import { dadosVazios } from './contratos';
import {
  criarExemplo,
  ID_MISSAO,
  ID_RECORRENCIA,
  INSTANTE,
  ID_CATEGORIA,
  armazenamentoFalso,
  travaFalsa,
} from './exemplo.test-utils';
import {
  mesclarDados,
  prepararExportacao,
  prepararImportacao,
  semSincronizacao,
  iguais,
} from './mesclagem';
import { criarRepositorio, type Resultado } from './repositorio';

function exemplo() {
  const d = dadosVazios();
  criarExemplo(d);
  return d;
}
function valor<T>(r: Resultado<T>): T {
  if (!r.ok) throw Error(r.codigo);
  return r.valor;
}

test('primeiro intercâmbio e retorno conciliam alterações em campos diferentes', () => {
  const a = exemplo();
  const exportado = prepararExportacao(a, semSincronizacao());
  const b = dadosVazios();
  const planoB = prepararImportacao(b, semSincronizacao(), exportado.transferencia);
  const recebidoB = mesclarDados(planoB.base, b, exportado.transferencia.atual.dados);
  expect(recebidoB.conflitos).toHaveLength(0);
  expect(recebidoB.dados).toEqual(a);
  const bEditado = recebidoB.dados!;
  bEditado.missoes[ID_MISSAO]!.prioridade = 'alta';
  a.missoes[ID_MISSAO]!.titulo = 'A editou';
  a.controles = { teclado: { confirmar: 'KeyE' } };
  const retorno = prepararExportacao(bEditado, planoB.meta);
  const planoA = prepararImportacao(a, exportado.meta, retorno.transferencia);
  const fim = mesclarDados(planoA.base, a, retorno.transferencia.atual.dados);
  expect(fim.conflitos).toHaveLength(0);
  expect(fim.dados!.missoes[ID_MISSAO]).toMatchObject({ titulo: 'A editou', prioridade: 'alta' });
  expect(fim.dados!.controles).toEqual(a.controles);
  const repetido = prepararImportacao(fim.dados!, planoA.meta, retorno.transferencia);
  expect(mesclarDados(repetido.base, fim.dados!, retorno.transferencia.atual.dados).dados).toEqual(
    fim.dados,
  );
});

test('edição incompatível exige decisão explícita e não usa relógio para desempatar', () => {
  const base = exemplo();
  const a = structuredClone(base),
    b = structuredClone(base);
  a.missoes[ID_MISSAO]!.titulo = 'Local';
  b.missoes[ID_MISSAO]!.titulo = 'Recebido';
  b.missoes[ID_MISSAO]!.atualizadaEm = '2027-01-01T00:00:00Z';
  const analise = mesclarDados(base, a, b);
  expect(analise.conflitos).toHaveLength(1);
  expect(analise.conflitos[0]!.caminho.at(-1)).toBe('titulo');
  const fim = mesclarDados(base, a, b, { [analise.conflitos[0]!.chave]: 'recebido' });
  expect(fim.conflitos).toHaveLength(0);
  expect(fim.dados!.missoes[ID_MISSAO]!.titulo).toBe('Recebido');
});

test('exclusão não reaparece quando uma versão conhecida antiga chega novamente', () => {
  const d = exemplo();
  const arquivo = prepararExportacao(d, semSincronizacao());
  const plano = prepararImportacao(dadosVazios(), semSincronizacao(), arquivo.transferencia);
  const local = structuredClone(d);
  delete local.missoes[ID_MISSAO];
  const outra = prepararImportacao(local, plano.meta, arquivo.transferencia);
  expect(mesclarDados(outra.base, local, arquivo.transferencia.atual.dados).dados!.missoes).toEqual(
    {},
  );
});

test('exclusão contra edição é conflitante e integridade impede referências órfãs', () => {
  const base = exemplo();
  const a = structuredClone(base),
    b = structuredClone(base);
  delete a.missoes[ID_MISSAO];
  delete a.categoriasMissoes[ID_CATEGORIA];
  b.missoes[ID_MISSAO]!.titulo = 'Editada';
  const r = mesclarDados(base, a, b);
  expect(r.conflitos).toHaveLength(1);
  expect(mesclarDados(base, a, b, { [r.conflitos[0]!.chave]: 'recebido' }).dados).toBeNull();
});

test('arquivos sem ancestral comum após importação não são sobrescritos', () => {
  const a = exemplo();
  const x = prepararExportacao(a, semSincronizacao());
  const meta = prepararImportacao(dadosVazios(), semSincronizacao(), x.transferencia).meta;
  const independente = prepararExportacao(exemplo(), semSincronizacao());
  expect(() => prepararImportacao(a, meta, independente.transferencia)).toThrow(/origem em comum/);
});

test('exportações limitam bases e rejeitam arquivo antigo da mesma origem sem ancestral', () => {
  const a = exemplo();
  const inicial = prepararExportacao(a, semSincronizacao());
  let meta = inicial.meta;
  for (let i = 0; i < 5; i++) {
    a.missoes[ID_MISSAO]!.titulo = 'Teste ' + i;
    meta = prepararExportacao(a, meta).meta;
  }
  expect(meta.bases).toHaveLength(4);
  expect(() => prepararImportacao(a, meta, inicial.transferencia)).toThrow(/origem em comum/);
});

test('checkpoint e importação são transações locais; fila anterior é preservada', async () => {
  const armazenamento = armazenamentoFalso();
  const repo = criarRepositorio({
    namespace: 'sync-teste',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  const a = valor(await repo.alterar(undefined, criarExemplo));
  const preparado = prepararExportacao(a.dados, semSincronizacao());
  const b = valor(await repo.alterar(a.idVersao, () => undefined, preparado.meta));
  expect(b.operacoesPendentes).toEqual(a.operacoesPendentes);
  expect(b.sincronizacaoManual).toEqual(preparado.meta);
  expect(await repo.alterar(a.idVersao, () => undefined, preparado.meta)).toMatchObject({
    ok: false,
    codigo: 'conflito',
  });
  const antes = armazenamento.getItem(repo.chave);
  armazenamento.bloquearEscrita();
  expect(
    await repo.alterar(
      b.idVersao,
      (d) => {
        d.missoes[ID_MISSAO]!.titulo = 'Outro';
      },
      preparado.meta,
    ),
  ).toMatchObject({ ok: false, codigo: 'quota' });
  expect(armazenamento.getItem(repo.chave)).toBe(antes);
});

test('comparação ignora ordem das propriedades e preserva distinção entre remoção e null', () => {
  expect(iguais({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
  expect(iguais({ a: null }, {})).toBe(false);
});

test('cursores concorrentes de retenção convergem para a data mais avançada', () => {
  const base = exemplo();
  base.missoes[ID_MISSAO]!.recorrenciaId = ID_RECORRENCIA;
  base.missoes[ID_MISSAO]!.dataInicio = '2026-01-01';
  base.recorrencias[ID_RECORRENCIA] = {
    id: ID_RECORRENCIA,
    missaoId: ID_MISSAO,
    dataInicio: '2026-01-01',
    tipo: 'diaria',
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
    geradaAte: '2026-01-01',
  };
  const a = structuredClone(base),
    b = structuredClone(base);
  a.recorrencias[ID_RECORRENCIA]!.geradaAte = '2026-02-01';
  b.recorrencias[ID_RECORRENCIA]!.geradaAte = '2026-03-01';
  const r = mesclarDados(base, a, b);
  expect(r.conflitos).toHaveLength(0);
  expect(r.dados?.recorrencias[ID_RECORRENCIA]?.geradaAte).toBe('2026-03-01');
});
