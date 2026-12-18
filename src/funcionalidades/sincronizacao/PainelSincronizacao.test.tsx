import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { DadosAplicacao } from '../../estado/DadosAplicacao';
import { criarRepositorio } from '../../nucleo/dados/repositorio';
import {
  armazenamentoFalso,
  criarExemplo,
  ID_MISSAO,
  travaFalsa,
} from '../../nucleo/dados/exemplo.test-utils';
import { dadosVazios } from '../../nucleo/dados/contratos';
import { prepararExportacao, semSincronizacao } from '../../nucleo/dados/mesclagem';
import { decifrarTransferencia } from '../../nucleo/dados/criptografia';
import { PainelSincronizacao } from './PainelSincronizacao';

vi.mock('../../nucleo/dados/criptografia', () => ({
  MAX_ARQUIVO: 5 * 1024 * 1024,
  decifrarTransferencia: vi.fn(),
  cifrarTransferencia: vi.fn(),
}));
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test('importa somente depois de senha, prévia e confirmação explícita', async () => {
  const original = globalThis.crypto;
  vi.stubGlobal('crypto', { randomUUID: original.randomUUID.bind(original), subtle: {} });
  const armazenamento = armazenamentoFalso();
  const repo = criarRepositorio({
    namespace: 'teste-transferencia',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  const dados = dadosVazios();
  criarExemplo(dados);
  const transferencia = prepararExportacao(dados, semSincronizacao()).transferencia;
  vi.mocked(decifrarTransferencia)
    .mockRejectedValueOnce(new Error('Senha incorreta'))
    .mockResolvedValueOnce(transferencia);
  render(
    <DadosAplicacao repositorio={repo}>
      <PainelSincronizacao />
    </DadosAplicacao>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Importar e mesclar' }));
  const dlg = within(screen.getByRole('dialog'));
  const arquivo = new File(['teste'], 'teste.waypoint');
  Object.defineProperty(arquivo, 'text', { value: async () => 'teste' });
  fireEvent.change(dlg.getByLabelText('Arquivo .waypoint'), { target: { files: [arquivo] } });
  fireEvent.change(dlg.getByLabelText('Senha do arquivo'), { target: { value: 'senha fictícia' } });
  fireEvent.click(dlg.getByRole('button', { name: 'Analisar arquivo' }));
  await dlg.findByRole('alert');
  expect(armazenamento.getItem(repo.chave)).toBeNull();
  fireEvent.click(dlg.getByRole('button', { name: 'Analisar arquivo' }));
  await dlg.findByText(/0 conflito/);
  expect(armazenamento.getItem(repo.chave)).toBeNull();
  fireEvent.click(dlg.getByRole('button', { name: 'Confirmar mesclagem' }));
  await waitFor(() =>
    expect(screen.getByRole('status').textContent).toContain('Arquivo conciliado'),
  );
  const resultado = repo.carregar();
  expect(resultado.ok && resultado.valor.dados.missoes[ID_MISSAO]?.titulo).toBe('Missão fictícia');
});
