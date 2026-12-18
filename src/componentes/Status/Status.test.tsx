import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Status } from './Status';
afterEach(cleanup);

test('estado de erro tem texto explícito, além de ícone e cor', () => {
  render(<Status tom="erro" texto="Falha ao salvar" />);
  expect(screen.getByText('Falha ao salvar')).toBeDefined();
  expect(screen.queryByRole('img')).toBeNull();
});
