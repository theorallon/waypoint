import { expect, test } from 'vitest';
import { dadosVazios, esquemaDados, idOcorrencia, type Dados } from './contratos';
import {
  criarExemplo,
  ID_CATEGORIA,
  ID_MISSAO,
  ID_LOCAL,
  ID_CATEGORIA_LOCAL,
  ID_RECORRENCIA,
  INSTANTE,
} from './exemplo.test-utils';

function exemplo(): Dados {
  const dados = dadosVazios();
  criarExemplo(dados);
  return dados;
}

test('esquema versão 1 vazio e missão válida sem local', () => {
  expect(esquemaDados.safeParse(dadosVazios()).success).toBe(true);
  expect(esquemaDados.safeParse(exemplo()).success).toBe(true);
});

test('rejeita datas inexistentes, intervalo invertido, prioridade e estado inválidos', () => {
  const dados = exemplo();
  const missao = dados.missoes[ID_MISSAO]!;
  for (const campos of [
    { dataInicio: '2026-02-30' },
    { dataInicio: '2026-12-20', dataPrazo: '2026-12-17' },
    { prioridade: 'urgente' },
    { status: 'andamento' },
    { status: 'concluida' },
    { concluidaEm: INSTANTE },
    { titulo: ' ' },
  ]) {
    expect(
      esquemaDados.safeParse({ ...dados, missoes: { [ID_MISSAO]: { ...missao, ...campos } } })
        .success,
    ).toBe(false);
  }
});

test('rejeita categoria inválida, ID de chave divergente e vínculo órfão', () => {
  const dados = exemplo();
  const missao = dados.missoes[ID_MISSAO]!;
  expect(esquemaDados.safeParse({ ...dados, categoriasMissoes: {} }).success).toBe(false);
  expect(esquemaDados.safeParse({ ...dados, missoes: { [ID_CATEGORIA]: missao } }).success).toBe(
    false,
  );
  missao.vinculo = { tipo: 'local', localId: ID_LOCAL };
  expect(esquemaDados.safeParse(dados).success).toBe(false);
  missao.vinculo = { tipo: 'categoriaLocal', categoriaLocalId: ID_CATEGORIA_LOCAL };
  expect(esquemaDados.safeParse(dados).success).toBe(false);
});

test('valida coordenadas, categoria de local e casa ativa', () => {
  const dados = exemplo();
  const categoria = dados.categoriasMissoes[ID_CATEGORIA]!;
  dados.categoriasLocais[ID_CATEGORIA_LOCAL] = { ...categoria, id: ID_CATEGORIA_LOCAL };
  dados.locais[ID_LOCAL] = {
    id: ID_LOCAL,
    nome: 'Casa fictícia',
    tipo: 'fixo',
    categoriaId: ID_CATEGORIA_LOCAL,
    coordenadas: { latitude: 0, longitude: 0 },
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
  dados.configuracoes.casaId = ID_LOCAL;
  dados.missoes[ID_MISSAO]!.vinculo = { tipo: 'local', localId: ID_LOCAL };
  expect(esquemaDados.safeParse(dados).success).toBe(true);
  dados.locais[ID_LOCAL]!.coordenadas.latitude = 91;
  expect(esquemaDados.safeParse(dados).success).toBe(false);
  dados.locais[ID_LOCAL]!.coordenadas.latitude = 0;
  dados.locais[ID_LOCAL]!.arquivadoEm = INSTANTE;
  expect(esquemaDados.safeParse(dados).success).toBe(false);
});

test('recorrência precisa apontar à missão e ocorrência tem ID determinístico', () => {
  const dados = exemplo();
  dados.missoes[ID_MISSAO]!.recorrenciaId = ID_RECORRENCIA;
  expect(esquemaDados.safeParse(dados).success).toBe(false);
  dados.recorrencias[ID_RECORRENCIA] = {
    id: ID_RECORRENCIA,
    missaoId: ID_MISSAO,
    tipo: 'semanal',
    diasSemana: [0, 2],
    dataInicio: '2026-12-17',
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
  const chave = idOcorrencia(ID_MISSAO, '2026-12-20');
  dados.ocorrencias[chave] = {
    id: chave,
    missaoId: ID_MISSAO,
    dataProgramada: '2026-12-20',
    status: 'pendente',
    checklist: {},
    revisaoRegra: 1,
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
  expect(esquemaDados.safeParse(dados).success).toBe(true);
  dados.ocorrencias[chave]!.revisaoRegra = 2;
  expect(esquemaDados.safeParse(dados).success).toBe(false);
  dados.ocorrencias[chave]!.revisaoRegra = 1;
  dados.ocorrencias[chave]!.dataProgramada = '2026-12-21';
  expect(esquemaDados.safeParse(dados).success).toBe(false);
});

test('histórico conserva snapshot sem exigir que a missão ainda exista; lixeira valida conteúdo', () => {
  const dados = exemplo();
  const missao = dados.missoes[ID_MISSAO]!;
  delete dados.missoes[ID_MISSAO];
  dados.historico[ID_LOCAL] = {
    id: ID_LOCAL,
    missaoId: ID_MISSAO,
    tipo: 'conclusao',
    data: INSTANTE,
    snapshot: { titulo: 'Exemplo anterior', categoria: 'Teste' },
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
  dados.lixeira[ID_RECORRENCIA] = {
    id: ID_RECORRENCIA,
    colecao: 'missoes',
    registroId: ID_MISSAO,
    conteudo: missao,
    excluidoEm: INSTANTE,
    expiraEm: '2027-01-16T12:00:00Z',
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
  expect(esquemaDados.safeParse(dados).success).toBe(true);
  dados.lixeira[ID_RECORRENCIA]!.conteudo = { segredo: 'inválido' };
  expect(esquemaDados.safeParse(dados).success).toBe(false);
});
