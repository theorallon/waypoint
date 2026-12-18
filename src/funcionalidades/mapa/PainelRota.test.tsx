import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { ProvedorGPS } from '../../estado/GPS';
import { PainelRota } from './PainelRota';
import * as rotas from './rotas';
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
test('não envia rota antes de selecionar origem e consentir; offline bloqueia cálculo', async () => {
  const calcular = vi.spyOn(rotas, 'calcularRota').mockResolvedValue({
    distancia: 100,
    duracao: 90,
    pontos: [
      [0, 0],
      [1, 1],
    ],
  });
  const aoRota = vi.fn();
  const props = {
    destino: { latitude: 1, longitude: 1 },
    locais: [
      { id: 'ficticio', nome: 'Local fictício', coordenadas: { latitude: 0, longitude: 0 } },
    ],
    aoRota,
    offline: false,
  };
  const r = render(
    <ProvedorGPS>
      <PainelRota {...props} />
    </ProvedorGPS>,
  );
  const botao = screen.getByRole<HTMLButtonElement>('button', { name: 'Calcular rota interna' });
  expect(botao.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Origem da rota'), { target: { value: 'ficticio' } });
  expect(botao.disabled).toBe(true);
  expect(calcular).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('checkbox'));
  expect(botao.disabled).toBe(false);
  fireEvent.click(botao);
  await waitFor(() =>
    expect(aoRota).toHaveBeenCalledWith(expect.objectContaining({ distancia: 100 })),
  );
  expect(calcular).toHaveBeenCalledTimes(1);
  r.rerender(
    <ProvedorGPS>
      <PainelRota {...props} offline />
    </ProvedorGPS>,
  );
  expect(screen.queryByRole('button', { name: 'Calcular rota interna' })).toBeNull();
});
