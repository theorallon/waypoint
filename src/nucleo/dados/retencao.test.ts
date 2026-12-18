import { expect, test } from 'vitest';
import { dadosVazios, idOcorrencia, type Dados } from './contratos';
import {
  criarExemplo,
  ID_MISSAO,
  ID_RECORRENCIA,
  armazenamentoFalso,
  travaFalsa,
  INSTANTE,
} from './exemplo.test-utils';
import { criarRepositorio, type Resultado } from './repositorio';
import { prepararExportacao, prepararImportacao, semSincronizacao } from './mesclagem';
import { limparRetencao, precisaRetencao } from './retencao';
import { proximasDevidas } from '../../funcionalidades/recorrencias/regras';

const AGORA = '2027-04-01T12:00:00Z';
const ID_HIST = '00000000-0000-4000-8000-000000000010';
const ID_LIXEIRA = '00000000-0000-4000-8000-000000000011';
const ID_EXCLUIDA = '00000000-0000-4000-8000-000000000012';
function valor<T>(r: Resultado<T>): T {
  if (!r.ok) throw Error(r.codigo);
  return r.valor;
}
function dadosComExpiracao() {
  const d = dadosVazios();
  criarExemplo(d);
  d.historico[ID_HIST] = {
    id: ID_HIST,
    missaoId: ID_MISSAO,
    tipo: 'conclusao',
    data: INSTANTE,
    snapshot: { titulo: 'Conteúdo histórico antigo', categoria: 'Teste' },
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
  d.lixeira[ID_LIXEIRA] = {
    id: ID_LIXEIRA,
    colecao: 'missoes',
    registroId: ID_EXCLUIDA,
    conteudo: { ...d.missoes[ID_MISSAO]!, id: ID_EXCLUIDA, titulo: 'Conteúdo apagado' },
    excluidoEm: INSTANTE,
    expiraEm: '2027-01-16T12:00:00Z',
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
  return d;
}
test('retém registros até os limites exatos e conserva missões atuais', () => {
  const d = dadosComExpiracao();
  expect(limparRetencao(d, Date.parse('2027-01-16T11:59:59.999Z'))).toBe(0);
  expect(limparRetencao(d, Date.parse('2027-01-16T12:00:00Z'))).toBe(1);
  expect(d.historico[ID_HIST]).toBeDefined();
  expect(limparRetencao(d, Date.parse(AGORA))).toBe(1);
  expect(d.missoes[ID_MISSAO]).toBeDefined();
});
test('retorna cursor de séries e não recria ocorrência expirada nem remove pendente', () => {
  const d = dadosVazios();
  criarExemplo(d);
  d.missoes[ID_MISSAO]!.recorrenciaId = ID_RECORRENCIA;
  d.recorrencias[ID_RECORRENCIA] = {
    id: ID_RECORRENCIA,
    tipo: 'diaria',
    missaoId: ID_MISSAO,
    dataInicio: '2026-12-17',
    dataFim: '2026-12-18',
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
  for (const dia of ['2026-12-17', '2026-12-18']) {
    const id = idOcorrencia(ID_MISSAO, dia);
    d.ocorrencias[id] = {
      id,
      missaoId: ID_MISSAO,
      dataProgramada: dia,
      status: 'pendente',
      checklist: {},
      revisaoRegra: 1,
      criadaEm: INSTANTE,
      atualizadaEm: INSTANTE,
      revisao: 1,
    };
  }
  const fim = d.ocorrencias[idOcorrencia(ID_MISSAO, '2026-12-18')]!;
  fim.status = 'concluida';
  fim.concluidaEm = INSTANTE;
  expect(limparRetencao(d, Date.parse(AGORA))).toBe(1);
  expect(d.recorrencias[ID_RECORRENCIA]?.geradaAte).toBe('2026-12-18');
  expect(proximasDevidas(d, '2027-04-01')).toEqual([]);
  expect(d.ocorrencias[idOcorrencia(ID_MISSAO, '2026-12-17')]).toBeDefined();
});
test('purge remove cópias de conteúdo da fila e bases, bloqueia arquivo antigo e persiste ato atomicamente', async () => {
  let agora = INSTANTE;
  const armazenamento = armazenamentoFalso();
  const repo = criarRepositorio({
    namespace: 'retencao',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
    agora: () => agora,
  });
  const dados = dadosComExpiracao();
  const a = valor(
    await repo.alterar(undefined, (d) => {
      Object.assign(d, dados);
    }),
  );
  const exportado = prepararExportacao(a.dados, semSincronizacao());
  const b = valor(await repo.alterar(a.idVersao, () => undefined, exportado.meta));
  agora = AGORA;
  expect(precisaRetencao(b, Date.parse(agora))).toBe(true);
  const c = valor(await repo.alterar(b.idVersao, () => undefined));
  expect(c.dados.lixeira).toEqual({});
  expect(c.dados.historico).toEqual({});
  expect(c.sincronizacaoManual?.bases).toEqual([]);
  expect(c.operacoesPendentes).toHaveLength(1);
  const texto = armazenamento.getItem(repo.chave)!;
  expect(texto).not.toContain('Conteúdo histórico antigo');
  expect(texto).not.toContain('Conteúdo apagado');
  expect(precisaRetencao(c, Date.parse(agora))).toBe(false);
  expect(() =>
    prepararImportacao(c.dados, c.sincronizacaoManual!, exportado.transferencia),
  ).toThrow(/origem em comum/);
});
test('quota no purge mantém envelope anterior intacto', async () => {
  let agora = INSTANTE;
  const armazenamento = armazenamentoFalso();
  const repo = criarRepositorio({
    namespace: 'quota-retencao',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
    agora: () => agora,
  });
  const a = valor(
    await repo.alterar(undefined, (d: Dados) => {
      Object.assign(d, dadosComExpiracao());
    }),
  );
  const antes = armazenamento.getItem(repo.chave);
  agora = AGORA;
  armazenamento.bloquearEscrita();
  expect(await repo.alterar(a.idVersao, () => undefined)).toMatchObject({
    ok: false,
    codigo: 'quota',
  });
  expect(armazenamento.getItem(repo.chave)).toBe(antes);
});
