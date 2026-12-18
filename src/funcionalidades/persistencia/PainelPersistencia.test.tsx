import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { criarRepositorio } from '../../nucleo/dados/repositorio';
import { armazenamentoFalso, travaFalsa } from '../../nucleo/dados/exemplo.test-utils';
import { PainelPersistencia } from './PainelPersistencia';
afterEach(cleanup);

test('demonstração cria missão e recupera contagem após remontar, sem misturar dados reais', async () => {
  const armazenamento = armazenamentoFalso();
  const opcoes = { obterArmazenamento: () => armazenamento, comExclusaoMutua: travaFalsa() };
  const demo = criarRepositorio({ namespace: 'demo', ...opcoes });
  const real = criarRepositorio({ namespace: 'local', ...opcoes });
  const { unmount } = render(<PainelPersistencia repositorio={demo} />);
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar exemplo' }));
  await waitFor(() =>
    expect(
      screen.getByText('Dados de demonstração carregados do armazenamento local'),
    ).toBeDefined(),
  );
  unmount();
  render(<PainelPersistencia repositorio={criarRepositorio({ namespace: 'demo', ...opcoes })} />);
  expect(screen.getByText('Dados de demonstração carregados do armazenamento local')).toBeDefined();
  const dados = real.carregar();
  expect(dados.ok && Object.keys(dados.valor.dados.missoes)).toEqual([]);
});

test('demonstração avisa sobre corrupção e mantém botão de escrita desabilitado', () => {
  const armazenamento = armazenamentoFalso();
  const repo = criarRepositorio({
    namespace: 'demo',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  armazenamento.setItem(repo.chave, 'inválido');
  render(<PainelPersistencia repositorio={repo} />);
  expect(screen.getByRole('alert').textContent).toContain('Dados locais inválidos');
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Adicionar exemplo' }).disabled,
  ).toBe(true);
});
