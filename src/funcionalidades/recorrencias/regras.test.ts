import { test, expect } from 'vitest';
import { dadosVazios, esquemaDados, idOcorrencia, type Dados } from '../../nucleo/dados/contratos';
import { criarRepositorio } from '../../nucleo/dados/repositorio';
import { armazenamentoFalso, travaFalsa } from '../../nucleo/dados/exemplo.test-utils';
import {
  categoriasIniciais,
  entradaPara,
  salvarMissao,
  reconciliarPrazos,
  marcarItem,
  concluirManual,
  reabrirMissao,
  excluirMissao,
  restaurarMissao,
  selecionarMissoes,
  situacao,
  precisaReconciliar,
  type Contexto,
  type EntradaMissao,
} from '../missoes/regras';
import { buscarExibida, deslocarDia, missoesNoDia, proximaData, regraDaMissao } from './regras';

function ctx(dia: string): Contexto {
  const [a, m, d] = dia.split('-').map(Number);
  return { agora: new Date(a!, m! - 1, d!, 12), novoId: () => crypto.randomUUID() };
}
function entrada(c: Contexto, s: Partial<EntradaMissao> = {}): EntradaMissao {
  return {
    ...entradaPara(),
    titulo: 'Série de teste',
    categoriaId: categoriasIniciais(c.agora.toISOString())[0]!.id,
    modalidade: 'diaria',
    dataInicio: '2026-12-18',
    dataPrazo: '2026-12-27',
    ...s,
  };
}
const valido = (d: Dados) => expect(esquemaDados.safeParse(d).success).toBe(true);
const o = (d: Dados, id: string, dia: string) => d.ocorrencias[idOcorrencia(id, dia)]!;

test('dez dias inclusivos: gera somente ocorrências devidas e não duplica após reabrir', () => {
  const d = dadosVazios(),
    c = ctx('2026-12-18');
  const id = salvarMissao(d, entrada(c), c);
  expect(Object.keys(d.ocorrencias)).toEqual([idOcorrencia(id, '2026-12-18')]);
  const antes = JSON.stringify(d);
  reconciliarPrazos(d, c);
  expect(JSON.stringify(d)).toBe(antes);
  reconciliarPrazos(d, ctx('2026-12-28'));
  expect(Object.keys(d.ocorrencias)).toHaveLength(10);
  expect(Object.values(d.ocorrencias).every((o) => o.encerramento?.motivo === 'naoRealizado')).toBe(
    true,
  );
  expect(Object.values(d.historico)).toHaveLength(10);
  reconciliarPrazos(d, ctx('2026-12-29'));
  expect(Object.values(d.historico)).toHaveLength(10);
  valido(d);
});
test('checklists independentes e histórico identifica a ocorrência sem concluir a série', () => {
  const d = dadosVazios(),
    c = ctx('2026-12-18');
  const id = salvarMissao(
    d,
    entrada(c, {
      itens: [{ titulo: 'A' }, { titulo: 'B' }],
      politicaOcorrenciaPerdida: 'manterPendente',
    }),
    c,
  );
  const primeira = o(d, id, '2026-12-18');
  const [a, b] = Object.keys(primeira.checklist);
  marcarItem(d, primeira.id, primeira.revisao, a!, true, c);
  marcarItem(d, primeira.id, primeira.revisao, b!, true, c);
  expect(primeira.status).toBe('concluida');
  expect(d.missoes[id]?.status).toBe('pendente');
  const amanha = ctx('2026-12-19');
  reconciliarPrazos(d, amanha);
  const segunda = o(d, id, '2026-12-19');
  expect(segunda.status).toBe('pendente');
  expect(Object.values(segunda.checklist).every((i) => !i.concluido)).toBe(true);
  expect(Object.values(d.historico)[0]).toMatchObject({
    missaoId: id,
    ocorrenciaId: primeira.id,
    tipo: 'conclusao',
  });
  marcarItem(d, primeira.id, primeira.revisao, a!, false, amanha);
  expect(primeira.status).toBe('pendente');
  expect(segunda.checklist[a!]?.concluido).toBe(false);
  valido(d);
});
test('repetição semanal respeita domingo, dias específicos, fim e virada do ano', () => {
  const d = dadosVazios(),
    c = ctx('2026-12-27'); // domingo
  const id = salvarMissao(
    d,
    entrada(c, {
      modalidade: 'semanal',
      diasSemana: [0, 5],
      dataInicio: '2026-12-27',
      dataPrazo: '2027-01-03',
      politicaOcorrenciaPerdida: 'manterPendente',
    }),
    c,
  );
  const r = regraDaMissao(d, d.missoes[id]!)!;
  expect(proximaData(r, '2026-12-28')).toBe('2027-01-01');
  expect(proximaData(r, '2027-01-04')).toBeUndefined();
  expect(missoesNoDia(d, '2027-01-01', '2026-12-27')[0]?.id).toBe(idOcorrencia(id, '2027-01-01'));
  expect(missoesNoDia(d, '2026-12-28', '2026-12-27')).toEqual([]);
  reconciliarPrazos(d, ctx('2027-01-04'));
  expect(Object.values(d.ocorrencias).map((o) => o.dataProgramada)).toEqual([
    '2026-12-27',
    '2027-01-01',
    '2027-01-03',
  ]);
  expect(selecionarMissoes(d, '2027-01-04', 'Atrasadas')).toHaveLength(3);
  valido(d);
});
test('fim opcional, projeção futura sem gravação e bloqueio de conclusão antecipada', () => {
  const d = dadosVazios(),
    c = ctx('2026-12-18');
  const id = salvarMissao(d, entrada(c, { dataInicio: '2027-01-01', dataPrazo: '' }), c);
  expect(d.ocorrencias).toEqual({});
  const futura = missoesNoDia(d, '2028-02-29', '2026-12-18')[0]!;
  expect(futura.id).toBe(idOcorrencia(id, '2028-02-29'));
  expect(situacao(futura, '2026-12-18')).toBe('Agendada');
  expect(buscarExibida(d, futura.id, '2026-12-18')?.id).toBe(futura.id);
  expect(() => concluirManual(d, futura.id, futura.revisao, c)).toThrow();
  expect(Object.keys(d.ocorrencias)).toHaveLength(0);
  expect(selecionarMissoes(d, '2026-12-18', 'Próximas').map((m) => m.dataInicio)).toEqual([
    '2027-01-01',
  ]);
  expect(deslocarDia('2028-02-28', 1)).toBe('2028-02-29');
  expect(deslocarDia('2028-02-29', 1)).toBe('2028-03-01');
  valido(d);
});
test('período único mantém ID e estado em todos os dias e filtro Hoje', () => {
  const d = dadosVazios(),
    c = ctx('2026-12-18');
  const id = salvarMissao(d, entrada(c, { modalidade: 'periodo' }), c);
  for (const dia of ['2026-12-18', '2026-12-21', '2026-12-27'])
    expect(missoesNoDia(d, dia, '2026-12-18')[0]?.id).toBe(id);
  expect(missoesNoDia(d, '2026-12-28', '2026-12-18')).toEqual([]);
  expect(selecionarMissoes(d, '2026-12-22', 'Hoje')[0]?.id).toBe(id);
  concluirManual(d, id, d.missoes[id]!.revisao, c);
  expect(missoesNoDia(d, '2026-12-27', '2026-12-18')[0]?.status).toBe('concluida');
  expect(Object.keys(d.ocorrencias)).toHaveLength(0);
  valido(d);
});
test('perdas pendentes continuam disponíveis, política registrar encerra e pode ser alterada para reativar', () => {
  const d = dadosVazios(),
    c = ctx('2026-12-18'),
    id = salvarMissao(d, entrada(c), c);
  const amanha = ctx('2026-12-19');
  reconciliarPrazos(d, amanha);
  const primeira = o(d, id, '2026-12-18');
  expect(primeira.encerramento).toBeDefined();
  expect(() => reabrirMissao(d, primeira.id, primeira.revisao, amanha)).toThrow();
  const m = d.missoes[id]!,
    r = regraDaMissao(d, m);
  salvarMissao(d, { ...entradaPara(m, r), politicaOcorrenciaPerdida: 'manterPendente' }, amanha, m);
  reabrirMissao(d, primeira.id, primeira.revisao, amanha);
  expect(primeira.encerramento).toBeUndefined();
  concluirManual(d, primeira.id, primeira.revisao, amanha);
  expect(primeira.status).toBe('concluida');
  valido(d);
});
test('edição de série preserva ocorrência de hoje e as anteriores; agenda nova só a partir de amanhã', () => {
  const d = dadosVazios(),
    c = ctx('2026-12-18'),
    id = salvarMissao(d, entrada(c, { itens: [{ titulo: 'Antigo' }] }), c);
  const primeira = o(d, id, '2026-12-18');
  marcarItem(d, primeira.id, primeira.revisao, Object.keys(primeira.checklist)[0]!, true, c);
  const copia = structuredClone(primeira);
  const m = d.missoes[id]!,
    r = regraDaMissao(d, m);
  salvarMissao(
    d,
    { ...entradaPara(m, r), modalidade: 'semanal', diasSemana: [6], itens: [{ titulo: 'Novo' }] },
    c,
    m,
  );
  expect(d.ocorrencias[primeira.id]).toEqual(copia);
  expect(regraDaMissao(d, d.missoes[id]!)?.vigenteDesde).toBe('2026-12-19');
  reconciliarPrazos(d, ctx('2026-12-20'));
  expect(Object.values(o(d, id, '2026-12-19').checklist)[0]?.titulo).toBe('Novo');
  expect(Object.keys(d.ocorrencias)).toHaveLength(2);
  valido(d);
});
test('exclusão da série e restauração agrupadas preservam histórico e IDs, sem cobrar dias na lixeira', () => {
  const d = dadosVazios(),
    c = ctx('2026-12-18'),
    id = salvarMissao(d, entrada(c), c);
  const primeira = o(d, id, '2026-12-18');
  concluirManual(d, primeira.id, primeira.revisao, c);
  excluirMissao(d, id, d.missoes[id]!.revisao, c);
  expect(Object.keys(d.ocorrencias)).toHaveLength(0);
  expect(Object.keys(d.recorrencias)).toHaveLength(0);
  expect(Object.keys(d.missoes)).toHaveLength(0);
  expect(Object.values(d.lixeira)).toHaveLength(3);
  expect(Object.values(d.historico)).toHaveLength(1);
  valido(d);
  const l = Object.values(d.lixeira).find((l) => l.colecao === 'missoes')!;
  restaurarMissao(d, l.id, ctx('2026-12-21'));
  expect(Object.values(d.lixeira)).toHaveLength(0);
  expect(o(d, id, '2026-12-18').status).toBe('concluida');
  reconciliarPrazos(d, ctx('2026-12-22'));
  expect(Object.keys(d.ocorrencias)).toEqual([primeira.id, idOcorrencia(id, '2026-12-22')]);
  valido(d);
});
test('reconciliação em lotes: captura 70 dias sem salvar infinitos nem perder pendentes', () => {
  const d = dadosVazios(),
    c = ctx('2026-12-18');
  salvarMissao(d, entrada(c, { dataPrazo: '', politicaOcorrenciaPerdida: 'manterPendente' }), c);
  const fim = deslocarDia('2026-12-18', 69),
    depois = ctx(fim);
  let lotes = 0;
  while (precisaReconciliar(d, fim) && lotes < 5) {
    reconciliarPrazos(d, depois);
    lotes++;
  }
  expect(lotes).toBe(3);
  expect(Object.keys(d.ocorrencias)).toHaveLength(70);
  expect(precisaReconciliar(d, fim)).toBe(false);
  valido(d);
});
test('persistência local e restauração após nova instância: não cria duplicatas', async () => {
  const armazenamento = armazenamentoFalso();
  const opcoes = {
    namespace: 'teste-repeticao',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  };
  const r = criarRepositorio(opcoes),
    c = ctx('2026-12-18');
  const criado = await r.alterar(undefined, (d) => {
    salvarMissao(d, entrada(c), c);
  });
  expect(criado.ok).toBe(true);
  if (!criado.ok) return;
  const outro = criarRepositorio(opcoes);
  const resultado = await outro.alterar(criado.valor.idVersao, (d) => {
    reconciliarPrazos(d, ctx('2026-12-20'));
  });
  expect(resultado.ok && Object.keys(resultado.valor.dados.ocorrencias).length).toBe(3);
  if (!resultado.ok) return;
  const repetido = await outro.alterar(resultado.valor.idVersao, (d) => {
    reconciliarPrazos(d, ctx('2026-12-20'));
  });
  expect(repetido.ok && repetido.valor.idVersao).toBe(resultado.valor.idVersao);
});
