import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Aplicativo } from './Aplicativo';

afterEach(cleanup);

test('mostra a tela base e avisa que nada é salvo ainda', () => {
  render(<Aplicativo />);

  expect(
    screen.getByRole('heading', { level: 1, name: 'Fase 2: identidade visual' }),
  ).toBeDefined();
  expect(screen.getByText(/Nenhum dado é salvo/)).toBeDefined();
});
