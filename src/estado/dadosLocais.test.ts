import { expect, test } from 'vitest';
import { criarEstadoDados } from './dadosLocais';
import { criarRepositorio } from '../nucleo/dados/repositorio';
import {
  armazenamentoFalso,
  criarExemplo,
  ID_MISSAO,
  travaFalsa,
} from '../nucleo/dados/exemplo.test-utils';

test('estado só reflete gravações confirmadas e conserva snapshot depois de quota', async () => {
  const armazenamento = armazenamentoFalso();
  const repo = criarRepositorio({
    namespace: 'estado',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  const estado = criarEstadoDados(repo);
  estado.getState().recarregar();
  expect(await estado.getState().alterar(criarExemplo)).toMatchObject({ ok: true });
  const antes = estado.getState().envelope;
  armazenamento.bloquearEscrita();
  expect(
    await estado.getState().alterar((d) => {
      d.missoes[ID_MISSAO]!.titulo = 'Novo';
    }),
  ).toMatchObject({ ok: false, codigo: 'quota' });
  expect(estado.getState().envelope).toEqual(antes);
  expect(estado.getState().falha?.codigo).toBe('quota');
});

test('recarga que encontra corrupção mantém última versão válida em memória e bloqueia gravações', async () => {
  const armazenamento = armazenamentoFalso();
  const repo = criarRepositorio({
    namespace: 'estado',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  const estado = criarEstadoDados(repo);
  estado.getState().recarregar();
  await estado.getState().alterar(criarExemplo);
  const antes = estado.getState().envelope;
  armazenamento.setItem(repo.chave, 'texto corrompido');
  estado.getState().recarregar();
  expect(estado.getState().envelope).toEqual(antes);
  expect(await estado.getState().alterar(criarExemplo)).toMatchObject({
    ok: false,
    codigo: 'corrompido',
  });
});
