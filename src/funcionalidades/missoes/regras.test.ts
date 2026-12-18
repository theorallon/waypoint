import { expect, test } from 'vitest';
import { dadosVazios, esquemaDados, type Dados } from '../../nucleo/dados/contratos';
import { criarRepositorio } from '../../nucleo/dados/repositorio';
import { armazenamentoFalso, travaFalsa } from '../../nucleo/dados/exemplo.test-utils';
import {
  categoriasIniciais,
  concluirManual,
  dataLocal,
  entradaPara,
  esquemaEntrada,
  excluirMissao,
  marcarItem,
  podeExpirar,
  reabrirMissao,
  reconciliarPrazos,
  restaurarMissao,
  salvarMissao,
  selecionarMissoes,
  situacao,
  type Contexto,
  type EntradaMissao,
} from './regras';

function ctx(dia = 17): Contexto {
  return { agora: new Date(2026, 11, dia, 12), novoId: () => crypto.randomUUID() };
}
function entrada(c: Contexto, sobrescrita: Partial<EntradaMissao> = {}): EntradaMissao {
  return {
    ...entradaPara(),
    titulo: 'Exemplo fictício',
    categoriaId: categoriasIniciais(c.agora.toISOString())[0]!.id,
    ...sobrescrita,
  };
}
function criar(d: Dados, c: Contexto, v: Partial<EntradaMissao> = {}) {
  return salvarMissao(d, entrada(c, v), c);
}

test('cria missão sem local e semeia categorias reais uma vez, com validação de referência', () => {
  const d = dadosVazios(),
    c = ctx();
  const id = criar(d, c);
  const segunda = criar(d, c, { titulo: 'Outra' });
  expect(id).not.toBe(segunda);
  expect(Object.keys(d.categoriasMissoes)).toHaveLength(7);
  expect(d.missoes[id]).toMatchObject({
    status: 'pendente',
    prioridade: 'normal',
    vinculo: { tipo: 'nenhum' },
  });
  expect(esquemaDados.safeParse(d).success).toBe(true);
  expect(() => criar(d, c, { categoriaId: crypto.randomUUID() })).toThrow();
});
test('valida campos obrigatórios, datas reais e intervalo', () => {
  const c = ctx();
  expect(esquemaEntrada.safeParse(entrada(c, { titulo: ' ' })).success).toBe(false);
  expect(esquemaEntrada.safeParse(entrada(c, { categoriaId: '' })).success).toBe(false);
  expect(esquemaEntrada.safeParse(entrada(c, { dataInicio: '2026-02-30' })).success).toBe(false);
  expect(
    esquemaEntrada.safeParse(entrada(c, { dataInicio: '2026-12-20', dataPrazo: '2026-12-19' }))
      .success,
  ).toBe(false);
});
test('checklist parcial não conclui; último item conclui uma vez; desmarcar reabre', () => {
  const d = dadosVazios(),
    c = ctx(),
    id = criar(d, c, { itens: [{ titulo: 'A' }, { titulo: 'B' }] });
  const m = d.missoes[id]!,
    [a, b] = Object.keys(m.checklist);
  marcarItem(d, id, m.revisao, a!, true, c);
  expect(m.status).toBe('pendente');
  marcarItem(d, id, m.revisao, b!, true, c);
  expect(m.status).toBe('concluida');
  expect(Object.values(d.historico).map((h) => h.tipo)).toEqual(['conclusao']);
  marcarItem(d, id, m.revisao, b!, true, c);
  expect(Object.values(d.historico)).toHaveLength(1);
  marcarItem(d, id, m.revisao, a!, false, c);
  expect(m.status).toBe('pendente');
  expect(m.concluidaEm).toBeUndefined();
  expect(Object.values(d.historico).map((h) => h.tipo)).toEqual(['conclusao', 'reabertura']);
  expect(esquemaDados.safeParse(d).success).toBe(true);
});
test('sem checklist exige conclusão manual e permite reabertura, não conclui lista vazia', () => {
  const d = dadosVazios(),
    c = ctx(),
    id = criar(d, c);
  const m = d.missoes[id]!;
  expect(m.status).toBe('pendente');
  concluirManual(d, id, m.revisao, c);
  concluirManual(d, id, m.revisao, c);
  expect(m.status).toBe('concluida');
  expect(Object.values(d.historico)).toHaveLength(1);
  reabrirMissao(d, id, m.revisao, c);
  expect(m.status).toBe('pendente');
});
test('editar preserva IDs e marcações, adicionar item pendente reabre', () => {
  const d = dadosVazios(),
    c = ctx(),
    id = criar(d, c, { itens: [{ titulo: 'A' }] });
  const m = d.missoes[id]!,
    item = Object.keys(m.checklist)[0]!;
  marcarItem(d, id, m.revisao, item, true, c);
  const v = entradaPara(m);
  v.itens.push({ titulo: 'B' });
  salvarMissao(d, v, c, { id, revisao: m.revisao });
  const nova = d.missoes[id]!;
  expect(nova.status).toBe('pendente');
  expect(nova.checklist[item]?.concluido).toBe(true);
  expect(Object.values(nova.checklist)).toHaveLength(2);
  expect(() => salvarMissao(d, v, c, { id, revisao: m.revisao })).toThrow();
});
test('remover o último item preserva conclusão anterior; pendente vazia não é concluída', () => {
  const d = dadosVazios(),
    c = ctx(),
    id = criar(d, c, { itens: [{ titulo: 'A' }] });
  const m = d.missoes[id]!;
  marcarItem(d, id, m.revisao, Object.keys(m.checklist)[0]!, true, c);
  salvarMissao(d, { ...entradaPara(m), itens: [] }, c, m);
  expect(d.missoes[id]?.status).toBe('concluida');
  const outro = criar(d, c, { itens: [{ titulo: 'A' }] });
  const p = d.missoes[outro]!;
  salvarMissao(d, { ...entradaPara(p), itens: [] }, c, p);
  expect(d.missoes[outro]?.status).toBe('pendente');
});
test('prazo vale até o fim do dia, mantém atrasada ou encerra uma vez segundo política', () => {
  const d = dadosVazios(),
    c = ctx(),
    dia = dataLocal(c.agora);
  const a = criar(d, c, { dataPrazo: dia });
  const b = criar(d, c, { dataPrazo: dia, politicaAtraso: 'encerrarNaoRealizada' });
  const futura = criar(d, c, { dataInicio: '2026-12-20', dataPrazo: '2026-12-21' });
  expect(situacao(d.missoes[b]!, dia)).toBe('Pendente');
  expect(situacao(d.missoes[futura]!, dia)).toBe('Agendada');
  expect(() => concluirManual(d, futura, 1, c)).toThrow();
  const amanha = ctx(18);
  expect(podeExpirar(d.missoes[b]!, dataLocal(amanha.agora))).toBe(true);
  reconciliarPrazos(d, amanha);
  reconciliarPrazos(d, amanha);
  expect(situacao(d.missoes[a]!, dataLocal(amanha.agora))).toBe('Atrasada');
  expect(d.missoes[b]).toMatchObject({
    status: 'pendente',
    encerramento: { motivo: 'naoRealizado' },
  });
  expect(Object.values(d.historico).map((h) => h.tipo)).toEqual(['naoRealizada']);
  expect(() => reabrirMissao(d, b, d.missoes[b]!.revisao, amanha)).toThrow();
  const m = d.missoes[b]!;
  salvarMissao(d, { ...entradaPara(m), dataPrazo: '' }, amanha, m);
  reabrirMissao(d, b, d.missoes[b]!.revisao, amanha);
  expect(d.missoes[b]?.encerramento).toBeUndefined();
});
test('filtros e ordenação priorizam atrasadas e prioridade alta, encerrada separadamente', () => {
  const d = dadosVazios(),
    c = ctx();
  const baixa = criar(d, c, { prioridade: 'baixa' }),
    alta = criar(d, c, { prioridade: 'alta' });
  const atrasada = criar(d, c, { dataPrazo: '2026-12-16' });
  const encerrada = criar(d, c, {
    dataPrazo: '2026-12-16',
    politicaAtraso: 'encerrarNaoRealizada',
  });
  expect(selecionarMissoes(d, dataLocal(c.agora), 'Todas').map((m) => m.id)).toEqual([
    atrasada,
    alta,
    baixa,
  ]);
  expect(selecionarMissoes(d, dataLocal(c.agora), 'Encerradas').map((m) => m.id)).toEqual([
    encerrada,
  ]);
  expect(
    selecionarMissoes(d, dataLocal(c.agora), 'Pendentes', '', 'alta').map((m) => m.id),
  ).toEqual([alta]);
});
test('exclusão preserva histórico; restaura ID e estado, proíbe restauração após 30 dias', () => {
  const d = dadosVazios(),
    c = ctx(),
    id = criar(d, c);
  concluirManual(d, id, d.missoes[id]!.revisao, c);
  excluirMissao(d, id, d.missoes[id]!.revisao, c);
  expect(d.missoes[id]).toBeUndefined();
  expect(Object.values(d.historico)).toHaveLength(1);
  const l = Object.values(d.lixeira)[0]!;
  expect(Date.parse(l.expiraEm) - Date.parse(l.excluidoEm)).toBe(30 * 86400000);
  restaurarMissao(d, l.id, ctx(18));
  expect(d.missoes[id]?.status).toBe('concluida');
  expect(Object.keys(d.lixeira)).toHaveLength(0);
  excluirMissao(d, id, d.missoes[id]!.revisao, c);
  expect(() =>
    restaurarMissao(d, Object.keys(d.lixeira)[0]!, { ...c, agora: new Date(2027, 1, 1) }),
  ).toThrow();
  expect(esquemaDados.safeParse(d).success).toBe(true);
});
test('transação inválida ou conflito de formulário mantém o JSON e a fila', async () => {
  const armazenamento = armazenamentoFalso();
  const r = criarRepositorio({
    namespace: 'test-missoes',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  const c = ctx();
  let id = '';
  const primeira = await r.alterar(undefined, (d) => {
    id = criar(d, c);
  });
  if (!primeira.ok) throw Error(primeira.codigo);
  const segunda = await r.alterar(primeira.valor.idVersao, (d) => {
    concluirManual(d, id, 1, c);
  });
  if (!segunda.ok) throw Error(segunda.codigo);
  const bruto = armazenamento.getItem(r.chave);
  const conflito = await r.alterar(segunda.valor.idVersao, (d) => {
    salvarMissao(d, entrada(c), c, { id, revisao: 1 });
  });
  expect(conflito).toMatchObject({ ok: false, codigo: 'conflito' });
  expect(armazenamento.getItem(r.chave)).toBe(bruto);
});

test('um vínculo específico ou por categoria referencia locais reais; vínculo inexistente é rejeitado', () => {
  const d = dadosVazios(),
    c = ctx();
  const categoria = crypto.randomUUID(),
    local = crypto.randomUUID(),
    agora = c.agora.toISOString();
  d.categoriasLocais[categoria] = {
    id: categoria,
    nome: 'Mercado fictício',
    icone: 'shopping-cart',
    cor: '#63E5D7',
    criadaEm: agora,
    atualizadaEm: agora,
    revisao: 1,
  };
  d.locais[local] = {
    id: local,
    nome: 'Ponto fictício',
    tipo: 'fixo',
    categoriaId: categoria,
    coordenadas: { latitude: 0, longitude: 0 },
    criadaEm: agora,
    atualizadaEm: agora,
    revisao: 1,
  };
  const a = criar(d, c, { vinculo: 'local:' + local });
  const b = criar(d, c, { vinculo: 'categoriaLocal:' + categoria });
  expect(d.missoes[a]?.vinculo).toEqual({ tipo: 'local', localId: local });
  expect(d.missoes[b]?.vinculo).toEqual({ tipo: 'categoriaLocal', categoriaLocalId: categoria });
  expect(esquemaDados.safeParse(d).success).toBe(true);
  expect(() => criar(d, c, { vinculo: 'local:' + crypto.randomUUID() })).toThrow();
});
