import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { DadosAplicacao } from '../../estado/DadosAplicacao';
import { criarRepositorio } from '../../nucleo/dados/repositorio';
import {
  armazenamentoFalso,
  travaFalsa,
  criarExemplo,
  ID_MISSAO,
} from '../../nucleo/dados/exemplo.test-utils';
import { dadosVazios } from '../../nucleo/dados/contratos';
import { criarBackup } from '../../nucleo/dados/backup';
import { PainelBackup } from './PainelBackup';
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);
test('restauração de backup exige arquivo válido e confirmação; recupera também armazenamento corrompido', async () => {
  const armazenamento = armazenamentoFalso();
  const repo = criarRepositorio({
    namespace: 'backup-ui',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  armazenamento.setItem(repo.chave, 'dado corrompido');
  const dados = dadosVazios();
  criarExemplo(dados);
  render(
    <DadosAplicacao repositorio={repo}>
      <PainelBackup />
    </DadosAplicacao>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Restaurar backup' }));
  const dlg = within(screen.getByRole('dialog'));
  const arquivo = new File(['teste'], 'backup.json');
  Object.defineProperty(arquivo, 'text', { value: async () => criarBackup(dados) });
  fireEvent.change(dlg.getByLabelText('Arquivo de backup JSON'), { target: { files: [arquivo] } });
  fireEvent.click(dlg.getByRole('button', { name: 'Analisar backup' }));
  const confirmar = await dlg.findByRole('button', { name: 'Confirmar restauração' });
  expect((confirmar as HTMLButtonElement).disabled).toBe(true);
  expect(armazenamento.getItem(repo.chave)).toBe('dado corrompido');
  fireEvent.click(dlg.getByRole('button', { name: /Entendo e autorizo/ }));
  fireEvent.click(confirmar);
  await waitFor(() =>
    expect(screen.getByRole('status').textContent).toContain('Backup restaurado'),
  );
  const r = repo.carregar();
  expect(r.ok && r.valor.dados.missoes[ID_MISSAO]?.titulo).toBe('Missão fictícia');
});
