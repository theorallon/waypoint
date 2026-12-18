import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Painel } from './Painel';

afterEach(cleanup);

test('é uma região nomeada pelo título, sem botão quando fixo', () => {
  render(<Painel titulo="Exemplo">Conteúdo</Painel>);

  expect(screen.getByRole('region', { name: 'Exemplo' })).toBeDefined();
  expect(screen.getByRole('heading', { level: 2, name: 'Exemplo' })).toBeDefined();
  expect(screen.queryByRole('button')).toBeNull();
});

test('recolhe e expande o conteúdo', () => {
  render(
    <Painel titulo="Exemplo" recolhivel>
      Conteúdo
    </Painel>,
  );
  const conteudo = screen.getByText('Conteúdo');

  fireEvent.click(screen.getByRole('button', { name: 'Recolher Exemplo' }));
  expect(conteudo.hidden).toBe(true);

  const expandir = screen.getByRole('button', { name: 'Expandir Exemplo' });
  expect(expandir.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(expandir);
  expect(conteudo.hidden).toBe(false);
});

test('pode iniciar recolhido', () => {
  render(
    <Painel titulo="Exemplo" recolhivel inicialmenteAberto={false}>
      Conteúdo
    </Painel>,
  );

  expect(screen.getByText('Conteúdo').hidden).toBe(true);
});
