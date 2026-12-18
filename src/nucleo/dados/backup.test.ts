import { expect, test } from 'vitest';
import { dadosVazios } from './contratos';
import { criarExemplo, armazenamentoFalso, travaFalsa, ID_MISSAO } from './exemplo.test-utils';
import { criarBackup, lerBackup } from './backup';
import { criarRepositorio, type Resultado } from './repositorio';
function valor<T>(r: Resultado<T>): T {
  if (!r.ok) throw Error(r.codigo);
  return r.valor;
}
function ambiente() {
  const armazenamento = armazenamentoFalso();
  const repo = criarRepositorio({
    namespace: 'backup',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  return { repo, armazenamento };
}
test('backup JSON versionado restaura domínio sem fila, bases ou dados do mapa', () => {
  const dados = dadosVazios();
  criarExemplo(dados);
  dados.controles = { teclado: { confirmar: 'Enter' } };
  const texto = criarBackup(dados);
  expect(lerBackup(texto).dados).toEqual(dados);
  expect(texto).not.toContain('operacoesPendentes');
  expect(texto).not.toContain('sincronizacaoManual');
  expect(() => lerBackup(texto.replace('backup-local-v1', 'backup-local-v2'))).toThrow(
    /incompatível/,
  );
  expect(() => lerBackup('{')).toThrow(/JSON inválido/);
  const quebrado = JSON.parse(texto);
  quebrado.dados.categoriasMissoes = {};
  expect(() => lerBackup(JSON.stringify(quebrado))).toThrow(/incompatível/);
});
test('restauração explícita recupera JSON corrompido sem apagar antes e rejeita mudança concorrente', async () => {
  const { repo, armazenamento } = ambiente();
  armazenamento.setItem(repo.chave, 'JSON quebrado');
  expect(repo.carregar()).toMatchObject({ ok: false, codigo: 'corrompido' });
  const dados = dadosVazios();
  criarExemplo(dados);
  const token = valor(repo.versaoRestauracao());
  armazenamento.setItem(repo.chave, 'outro conteúdo inválido');
  expect(await repo.restaurar(token, dados)).toMatchObject({ ok: false, codigo: 'conflito' });
  const b = valor(await repo.restaurar(valor(repo.versaoRestauracao()), dados));
  expect(b.dados.missoes[ID_MISSAO]?.titulo).toBe('Missão fictícia');
  expect(b.sincronizacaoManual?.jaImportou).toBe(true);
  expect(b.operacoesPendentes).toHaveLength(1);
  expect(valor(repo.carregar())).toEqual(b);
});
test('quota durante restauração mantém versão anterior', async () => {
  const { repo, armazenamento } = ambiente();
  await repo.alterar(undefined, criarExemplo);
  const token = valor(repo.versaoRestauracao());
  armazenamento.bloquearEscrita();
  expect(await repo.restaurar(token, dadosVazios())).toMatchObject({ ok: false, codigo: 'quota' });
  expect(armazenamento.getItem(repo.chave)).toBe(token);
});

test('restauração não sobrescreve versão futura de armazenamento', async () => {
  const { repo, armazenamento } = ambiente();
  const bruto = JSON.stringify({ versaoEnvelope: 99, dados: {} });
  armazenamento.setItem(repo.chave, bruto);
  expect(await repo.restaurar(bruto, dadosVazios())).toMatchObject({ ok: false, codigo: 'versao' });
  expect(armazenamento.getItem(repo.chave)).toBe(bruto);
});
