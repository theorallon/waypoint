import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, test } from 'vitest';
import { Aplicativo } from './Aplicativo';

afterEach(cleanup);

const abrir = (rota = '/') =>
  render(
    <MemoryRouter initialEntries={[rota]}>
      <Aplicativo />
    </MemoryRouter>,
  );
const clicar = (papel: 'link' | 'button', nome: string | RegExp) =>
  fireEvent.click(screen.getByRole(papel, { name: nome }));
const titulo = () => screen.getByRole('heading', { level: 1 }).textContent;

test('navega pelas cinco telas e marca a aba atual', () => {
  abrir();
  expect(titulo()).toContain('Mapa ilustrativo');

  for (const [aba, esperado] of [
    ['Missões', 'Missões'],
    ['Calendário', 'Dezembro'],
    ['Locais', 'Locais'],
    ['Ajustes', 'Ajustes'],
    ['Mapa', 'Mapa ilustrativo'],
  ] as const) {
    clicar('link', aba);
    expect(titulo()).toContain(esperado);
    expect(screen.getByRole('link', { name: aba }).getAttribute('aria-current')).toBe('page');
  }
});

test('rota desconhecida volta ao mapa', () => {
  abrir('/nao-existe');
  expect(titulo()).toContain('Mapa ilustrativo');
});

test('mapa abre e fecha os detalhes; controles ficam indisponíveis', () => {
  abrir();
  expect(screen.getByRole<HTMLButtonElement>('button', { name: /Aproximar/ }).disabled).toBe(true);

  const origem = screen.getByRole('button', { name: /Fazer compras/ });
  origem.focus();
  clicar('button', /Fazer compras/);
  expect(screen.getByRole('region', { name: 'Fazer compras' })).toBeDefined();
  clicar('button', /Fechar detalhes/);
  expect(screen.queryByRole('region', { name: 'Fazer compras' })).toBeNull();
  expect(document.activeElement).toBe(origem);
});

test('filtra missões e seleciona dia do calendário', () => {
  abrir('/missoes');
  clicar('button', 'Concluídas');
  expect(screen.queryByRole('button', { name: /Fazer compras/ })).toBeNull();

  clicar('link', 'Calendário');
  clicar('button', '18 de dezembro');
  expect(screen.getByText(/Dia 18: sem exemplos/)).toBeDefined();
});
