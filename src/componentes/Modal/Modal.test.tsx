import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { Status } from '../Status/Status';
import { Modal } from './Modal';

// O jsdom não implementa showModal/close; o comportamento real é conferido no navegador.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

function Exemplo() {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button onClick={() => setAberto(true)}>Abrir</button>
      <Modal aberto={aberto} titulo="Aviso" aoFechar={() => setAberto(false)}>
        <Status tom="sucesso" texto="Pronto" />
      </Modal>
    </>
  );
}

test('abre com nome acessível, fecha e devolve o foco', () => {
  render(<Exemplo />);
  const abrir = screen.getByRole('button', { name: 'Abrir' });
  abrir.focus();
  fireEvent.click(abrir);
  expect(screen.getByRole('dialog', { name: 'Aviso' })).toBeDefined();
  expect(screen.getByText('Pronto')).toBeDefined();

  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.activeElement).toBe(abrir);
});

test('ignora evento close antigo se o diálogo foi reaberto, e trata cancelamento pelo Esc', () => {
  render(<Exemplo />);
  fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
  const dialogo = screen.getByRole('dialog', { name: 'Aviso' });
  fireEvent(dialogo, new Event('close'));
  expect(screen.getByRole('dialog', { name: 'Aviso' })).toBeDefined();
  fireEvent(dialogo, new Event('cancel', { cancelable: true }));
  expect(screen.queryByRole('dialog')).toBeNull();
});
