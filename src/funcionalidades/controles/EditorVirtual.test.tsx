import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { useState } from 'react';
import { EditorVirtual, editarTrecho } from './EditorVirtual';
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);
test('edita no cursor respeitando limite', () => {
  expect(editarTrecho('ac', 1, 'b', 3)).toEqual({ texto: 'abc', cursor: 2 });
  expect(editarTrecho('abc', 1, 'z', 3)).toEqual({ texto: 'abc', cursor: 1 });
});
function Exemplo() {
  const [valor, setValor] = useState('Olá');
  const [campo, setCampo] = useState<HTMLInputElement>();
  return (
    <>
      <label>
        Nome
        <input value={valor} onChange={(e) => setValor(e.target.value)} />
      </label>
      <button onClick={() => setCampo(document.querySelector<HTMLInputElement>('input')!)}>
        Abrir
      </button>
      <output>{valor}</output>
      {campo && <EditorVirtual campo={campo} aoFechar={() => setCampo(undefined)} />}
    </>
  );
}
test('teclado altera input controlado por React somente ao aplicar e suporta acentos', () => {
  render(<Exemplo />);
  fireEvent.click(screen.getByText('Abrir'));
  const d = within(screen.getByRole('dialog'));
  fireEvent.click(d.getByText('Limpar'));
  fireEvent.click(d.getByRole('button', { name: 'Digitar c' }));
  fireEvent.click(d.getByText('ÁÉÇ'));
  fireEvent.click(d.getByRole('button', { name: 'Digitar á' }));
  expect(screen.getByLabelText<HTMLInputElement>('Nome').value).toBe('Olá');
  fireEvent.click(d.getByText('Aplicar valor'));
  expect(screen.getByLabelText<HTMLInputElement>('Nome').value).toBe('cá');
});
test('cancelar mantém o texto anterior', () => {
  render(<Exemplo />);
  fireEvent.click(screen.getByText('Abrir'));
  const d = within(screen.getByRole('dialog'));
  fireEvent.click(d.getByText('Limpar'));
  fireEvent.click(d.getByText('Cancelar'));
  expect(screen.getByLabelText<HTMLInputElement>('Nome').value).toBe('Olá');
});
test('seleção virtual atualiza select controlado e respeita opções desabilitadas', () => {
  function Selecionar() {
    const [v, setV] = useState('a'),
      [campo, setCampo] = useState<HTMLSelectElement>();
    return (
      <>
        <label>
          Categoria
          <select value={v} onChange={(e) => setV(e.target.value)}>
            <option value="a">Categoria A</option>
            <option disabled value="b">
              Categoria B
            </option>
            <option value="c">Categoria C</option>
          </select>
        </label>
        <button onClick={() => setCampo(document.querySelector('select')!)}>Abrir</button>
        {campo && <EditorVirtual campo={campo} aoFechar={() => setCampo(undefined)} />}
      </>
    );
  }
  render(<Selecionar />);
  fireEvent.click(screen.getByText('Abrir'));
  const d = within(screen.getByRole('dialog'));
  expect(d.getByRole<HTMLButtonElement>('button', { name: 'Categoria B' }).disabled).toBe(true);
  fireEvent.click(d.getByRole('button', { name: 'Categoria C' }));
  expect(screen.getByLabelText<HTMLSelectElement>('Categoria').value).toBe('c');
});
test('data inválida não é aplicada; hoje e limpar também funcionam', () => {
  function Data() {
    const [v, setV] = useState('2026-01-01'),
      [campo, setCampo] = useState<HTMLInputElement>();
    return (
      <>
        <label>
          Prazo
          <input type="date" value={v} onChange={(e) => setV(e.target.value)} />
        </label>
        <button onClick={() => setCampo(document.querySelector<HTMLInputElement>('input')!)}>
          Abrir
        </button>
        {campo && <EditorVirtual campo={campo} aoFechar={() => setCampo(undefined)} />}
      </>
    );
  }
  render(<Data />);
  fireEvent.click(screen.getByText('Abrir'));
  const d = within(screen.getByRole('dialog'));
  fireEvent.click(d.getByText('Limpar'));
  fireEvent.click(d.getByRole('button', { name: 'Digitar 1' }));
  fireEvent.click(d.getByText('Aplicar valor'));
  expect(d.getByRole('alert').textContent).toContain('data válida');
  expect(screen.getByLabelText<HTMLInputElement>('Prazo').value).toBe('2026-01-01');
  fireEvent.click(d.getByText('Hoje'));
  fireEvent.click(d.getByText('Aplicar valor'));
  expect(screen.getByLabelText<HTMLInputElement>('Prazo').value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
