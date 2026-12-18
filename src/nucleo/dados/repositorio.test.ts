import { expect, test } from 'vitest';
import { criarRepositorio, type Resultado } from './repositorio';
import {
  armazenamentoFalso,
  criarExemplo,
  ID_CATEGORIA,
  ID_MISSAO,
  travaFalsa,
} from './exemplo.test-utils';

function ambiente() {
  const armazenamento = armazenamentoFalso();
  const trava = travaFalsa();
  const abrir = (namespace = 'teste') =>
    criarRepositorio({
      namespace,
      obterArmazenamento: () => armazenamento,
      comExclusaoMutua: trava,
    });
  return { armazenamento, abrir, repo: abrir() };
}
function valor<T>(r: Resultado<T>): T {
  if (!r.ok) throw Error(r.codigo);
  return r.valor;
}

test('inicialização não grava dados; salva domínio e operação juntos e lê em uma nova instância', async () => {
  const { armazenamento, repo, abrir } = ambiente();
  expect(valor(repo.carregar()).revisaoLocal).toBe(0);
  expect(armazenamento.dados.size).toBe(0);
  const escrito = valor(await repo.alterar(undefined, criarExemplo));
  const recarregado = valor(abrir().carregar());
  expect(recarregado.dados).toEqual(escrito.dados);
  expect(recarregado.dados.missoes[ID_MISSAO]?.titulo).toBe('Missão fictícia');
  expect(recarregado.operacoesPendentes).toHaveLength(1);
  expect(recarregado.operacoesPendentes[0]?.mudancas).toHaveLength(2);
  expect(armazenamento.dados.size).toBe(1);
});

test('usa namespaces isolados e não cria operações para mutações vazias', async () => {
  const { repo, abrir } = ambiente();
  const a = valor(await repo.alterar(undefined, criarExemplo));
  const b = valor(await repo.alterar(a.idVersao, () => {}));
  expect(b).toEqual(a);
  expect(valor(abrir('outro').carregar()).dados.missoes).toEqual({});
});

test('falha de quota mantém byte a byte a versão anterior, incluindo a fila', async () => {
  const { repo, armazenamento } = ambiente();
  const a = valor(await repo.alterar(undefined, criarExemplo));
  const antes = armazenamento.getItem(repo.chave);
  armazenamento.bloquearEscrita();
  const r = await repo.alterar(a.idVersao, (d) => {
    d.missoes[ID_MISSAO]!.titulo = 'Outro';
  });
  expect(r).toMatchObject({ ok: false, codigo: 'quota' });
  expect(armazenamento.getItem(repo.chave)).toBe(antes);
  expect(valor(repo.carregar())).toEqual(a);
});

test('JSON corrompido e esquema futuro bloqueiam escrita sem apagar o original', async () => {
  const { repo, armazenamento } = ambiente();
  for (const [bruto, codigo] of [
    ['{inválido', 'corrompido'],
    [JSON.stringify({ versaoEnvelope: 2, dados: {} }), 'versao'],
    [JSON.stringify({ versaoEnvelope: 1, dados: { versaoEsquema: 2 } }), 'versao'],
  ] as const) {
    armazenamento.setItem(repo.chave, bruto);
    expect(repo.carregar()).toMatchObject({ ok: false, codigo });
    expect(await repo.alterar(undefined, criarExemplo)).toMatchObject({ ok: false, codigo });
    expect(armazenamento.getItem(repo.chave)).toBe(bruto);
  }
});

test('dados com categoria removida não são gravados e exceção do mutador não contamina o estado', async () => {
  const { repo } = ambiente();
  const atual = valor(await repo.alterar(undefined, criarExemplo));
  expect(
    await repo.alterar(atual.idVersao, (d) => {
      delete d.categoriasMissoes[ID_CATEGORIA];
    }),
  ).toMatchObject({ ok: false, codigo: 'validacao' });
  expect(
    await repo.alterar(atual.idVersao, (d) => {
      d.missoes[ID_MISSAO]!.titulo = 'Alterado';
      throw Error('Falha');
    }),
  ).toMatchObject({ ok: false, codigo: 'validacao' });
  expect(valor(repo.carregar())).toEqual(atual);
});

test('duas abas concorrentes: somente uma grava sobre a mesma versão; outra pode recarregar e retentar', async () => {
  const { repo: a, abrir } = ambiente();
  const b = abrir();
  const inicial = valor(await a.alterar(undefined, criarExemplo));
  const rs = await Promise.all([
    a.alterar(inicial.idVersao, (d) => {
      d.missoes[ID_MISSAO]!.titulo = 'A';
    }),
    b.alterar(inicial.idVersao, (d) => {
      d.missoes[ID_MISSAO]!.prioridade = 'alta';
    }),
  ]);
  expect(rs.filter((r) => r.ok)).toHaveLength(1);
  expect(rs.filter((r) => !r.ok)).toEqual([expect.objectContaining({ codigo: 'conflito' })]);
  const maisRecente = valor(b.carregar());
  const retentativa = valor(
    await b.alterar(maisRecente.idVersao, (d) => {
      d.missoes[ID_MISSAO]!.prioridade = 'alta';
    }),
  );
  expect(retentativa.dados.missoes[ID_MISSAO]).toMatchObject({ titulo: 'A', prioridade: 'alta' });
  expect(retentativa.operacoesPendentes).toHaveLength(3);
});

test('sem coordenação não grava; sem acesso ao LocalStorage informa falha', async () => {
  const semLock = criarRepositorio({
    namespace: 'teste',
    obterArmazenamento: () => armazenamentoFalso(),
    comExclusaoMutua: async () => {
      throw Error('sem lock');
    },
  });
  expect(await semLock.alterar(undefined, criarExemplo)).toMatchObject({
    ok: false,
    codigo: 'coordenacao',
  });
  const semAcesso = criarRepositorio({
    namespace: 'teste',
    obterArmazenamento: () => {
      throw Error('sem acesso');
    },
  });
  expect(semAcesso.carregar()).toMatchObject({ ok: false, codigo: 'armazenamento' });
});

test('fila adulterada e namespace incompatível são rejeitados', async () => {
  const { repo, armazenamento } = ambiente();
  const a = valor(await repo.alterar(undefined, criarExemplo));
  const operacao = a.operacoesPendentes[0]!;
  armazenamento.setItem(
    repo.chave,
    JSON.stringify({ ...a, operacoesPendentes: [operacao, operacao] }),
  );
  expect(repo.carregar()).toMatchObject({ ok: false, codigo: 'corrompido' });
  armazenamento.setItem(repo.chave, JSON.stringify({ ...a, namespace: 'outro' }));
  expect(repo.carregar()).toMatchObject({ ok: false, codigo: 'corrompido' });
});

test('evento storage da chave afeta observadores, outras chaves são ignoradas', () => {
  const { repo } = ambiente();
  let chamadas = 0;
  const parar = repo.observar(() => chamadas++);
  window.dispatchEvent(new StorageEvent('storage', { key: 'outra-chave' }));
  window.dispatchEvent(new StorageEvent('storage', { key: repo.chave }));
  parar();
  window.dispatchEvent(new StorageEvent('storage', { key: repo.chave }));
  expect(chamadas).toBe(1);
});

test('persiste no LocalStorage do ambiente jsdom sem dependência de rede', async () => {
  const trava = travaFalsa();
  const opcoes = { namespace: 'teste-jsdom', comExclusaoMutua: trava };
  const repo = criarRepositorio(opcoes);
  try {
    localStorage.removeItem(repo.chave);
    const a = valor(await repo.alterar(undefined, criarExemplo));
    expect(localStorage.getItem(repo.chave)).not.toBeNull();
    expect(valor(criarRepositorio(opcoes).carregar())).toEqual(a);
  } finally {
    localStorage.removeItem(repo.chave);
  }
});
