import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CampoTexto } from './CampoTexto';

afterEach(cleanup);

const campo = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Título' });

test('associa rótulo e ajuda e marca o campo para navegação e teclado virtual', () => {
  render(<CampoTexto rotulo="Título" ajuda="Nome curto" />);
  const ajuda = screen.getByText('Nome curto');

  expect(campo().getAttribute('aria-describedby')).toBe(ajuda.id);
  expect(campo().hasAttribute('aria-invalid')).toBe(false);
  expect(campo().dataset.tecladoVirtual).toBe('text');
  expect(campo().hasAttribute('data-navegavel')).toBe(true);
});

test('indica obrigatório e erro, preservando descrições externas', () => {
  render(
    <CampoTexto
      id="t"
      rotulo="Título"
      erro="Informe o título."
      aria-describedby="extra"
      required
    />,
  );

  expect(campo().required).toBe(true);
  expect(screen.getByText('(obrigatório)')).toBeDefined();
  expect(campo().getAttribute('aria-invalid')).toBe('true');
  expect(campo().getAttribute('aria-describedby')).toBe('extra t-erro');
  expect(screen.getByText(/Erro: Informe o título\./).id).toBe('t-erro');
});

test('respeita o estado desabilitado', () => {
  render(<CampoTexto rotulo="Título" disabled />);
  expect(campo().disabled).toBe(true);
});

test('aceita o contrato de register do React Hook Form', () => {
  const registro = { name: 'titulo', onChange: vi.fn(), onBlur: vi.fn(), ref: vi.fn() };
  render(<CampoTexto rotulo="Título" {...registro} />);

  fireEvent.change(campo(), { target: { value: 'Compras' } });
  fireEvent.blur(campo());

  expect(registro.ref).toHaveBeenCalledWith(campo());
  expect(campo().name).toBe('titulo');
  expect(registro.onChange).toHaveBeenCalledTimes(1);
  expect(registro.onBlur).toHaveBeenCalledTimes(1);
});
