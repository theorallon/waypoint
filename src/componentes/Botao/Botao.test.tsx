import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { Botao } from './Botao';

afterEach(cleanup);

const botao = () => screen.getByRole('button', { name: 'Ação' });

test('é do tipo "button", navegável e não anuncia seleção por padrão', () => {
  render(<Botao>Ação</Botao>);

  expect(botao().getAttribute('type')).toBe('button');
  expect(botao().hasAttribute('data-navegavel')).toBe(true);
  expect(botao().hasAttribute('aria-pressed')).toBe(false);
});

test('informa o estado de seleção', () => {
  const { rerender } = render(<Botao selecionado={false}>Ação</Botao>);
  expect(botao().getAttribute('aria-pressed')).toBe('false');

  rerender(<Botao selecionado>Ação</Botao>);
  expect(botao().getAttribute('aria-pressed')).toBe('true');
});

test('aciona quando habilitado e ignora quando desabilitado', () => {
  const aoClicar = vi.fn();
  const { rerender } = render(<Botao onClick={aoClicar}>Ação</Botao>);
  fireEvent.click(botao());

  rerender(
    <Botao onClick={aoClicar} disabled>
      Ação
    </Botao>,
  );
  fireEvent.click(botao());

  expect(aoClicar).toHaveBeenCalledTimes(1);
});

test('expõe o elemento por ref para controle de foco', () => {
  const ref = createRef<HTMLButtonElement>();
  render(<Botao ref={ref}>Ação</Botao>);
  ref.current?.focus();

  expect(document.activeElement).toBe(botao());
});
