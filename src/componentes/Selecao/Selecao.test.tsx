import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Selecao } from './Selecao';

afterEach(cleanup);

const opcoes = [
  { valor: 'baixa', rotulo: 'Baixa' },
  { valor: 'alta', rotulo: 'Alta' },
  { valor: 'x', rotulo: 'Indisponível', desabilitada: true },
];
const campo = () => screen.getByRole<HTMLSelectElement>('combobox', { name: 'Prioridade' });

test('começa vazia, é inválida se obrigatória e aceita uma escolha', () => {
  const aoMudar = vi.fn();
  const ref = vi.fn();
  render(
    <Selecao
      rotulo="Prioridade"
      textoVazio="Escolha"
      opcoes={opcoes}
      onChange={aoMudar}
      ref={ref}
      required
    />,
  );
  expect(ref).toHaveBeenCalledWith(campo());
  expect(campo().value).toBe('');
  expect(campo().validity.valueMissing).toBe(true);

  fireEvent.change(campo(), { target: { value: 'alta' } });

  expect(campo().value).toBe('alta');
  expect(campo().validity.valid).toBe(true);
  expect(aoMudar).toHaveBeenCalledTimes(1);
});

test('expõe erro e opção desabilitada', () => {
  render(<Selecao rotulo="Prioridade" opcoes={opcoes} erro="Escolha outra." />);

  expect(campo().getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByRole<HTMLOptionElement>('option', { name: 'Indisponível' }).disabled).toBe(
    true,
  );
});

test('pode ser desabilitada', () => {
  render(<Selecao rotulo="Prioridade" opcoes={opcoes} disabled />);
  expect(campo().disabled).toBe(true);
});
