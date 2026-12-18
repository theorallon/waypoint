// @vitest-environment node
import { expect, test } from 'vitest';
import { dadosVazios } from './contratos';
import { criarExemplo } from './exemplo.test-utils';
import { prepararExportacao, semSincronizacao } from './mesclagem';
import { cifrarTransferencia, decifrarTransferencia } from './criptografia';

test('cifra de forma autenticada, aleatória e sem incluir dados em claro; senha errada e adulteração falham', async () => {
  const dados = dadosVazios();
  criarExemplo(dados);
  const arquivo = prepararExportacao(dados, semSincronizacao()).transferencia;
  const senha = 'frase fictícia de testes';
  const texto = await cifrarTransferencia(arquivo, senha);
  expect(texto).not.toContain('Missão fictícia');
  expect(texto).not.toContain(senha);
  expect(await decifrarTransferencia(texto, senha)).toEqual(arquivo);
  expect(await cifrarTransferencia(arquivo, senha)).not.toBe(texto);
  await expect(decifrarTransferencia(texto, 'senha incorreta')).rejects.toThrow(/Senha incorreta/);
  const objeto = JSON.parse(texto) as { cifra: string };
  objeto.cifra = (objeto.cifra[0] === 'A' ? 'B' : 'A') + objeto.cifra.slice(1);
  await expect(decifrarTransferencia(JSON.stringify(objeto), senha)).rejects.toThrow(
    /Senha incorreta/,
  );
  await expect(decifrarTransferencia('{"versao":99}', senha)).rejects.toThrow(/Senha incorreta/);
}, 10000);
