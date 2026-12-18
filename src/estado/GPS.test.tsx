import { render, cleanup, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ProvedorGPS, useGPS, rotuloGPS, capturarPosicao } from './GPS';
let sucesso: PositionCallback | undefined;
let falha: PositionErrorCallback | undefined;
const vigiar = vi.fn((ok: PositionCallback, erro?: PositionErrorCallback | null) => {
  sucesso = ok;
  falha = erro ?? undefined;
  return 42;
});
const limpar = vi.fn();
const posicao = {
  coords: {
    latitude: 0.1,
    longitude: 0.2,
    accuracy: 12,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  },
  timestamp: 1,
} as GeolocationPosition;
const pontual = vi.fn((ok: PositionCallback) => ok(posicao));
let oculto = false;
beforeEach(() => {
  vi.clearAllMocks();
  sucesso = undefined;
  falha = undefined;
  oculto = false;
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('navigator', {
    ...navigator,
    geolocation: { watchPosition: vigiar, clearWatch: limpar, getCurrentPosition: pontual },
  });
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => oculto);
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function Teste() {
  const g = useGPS();
  return (
    <>
      <span>{rotuloGPS(g.estado)}</span>
      <button onClick={g.alternar}>Alternar</button>
      {g.posicao && (
        <span>
          {g.posicao.latitude},{g.posicao.longitude}
        </span>
      )}
    </>
  );
}
test('GPS desligado por padrão; ativa, recebe posição e limpa ao desligar', async () => {
  render(
    <ProvedorGPS>
      <Teste />
    </ProvedorGPS>,
  );
  expect(screen.getByText('GPS desligado')).toBeDefined();
  expect(vigiar).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Alternar'));
  expect(vigiar).toHaveBeenCalledOnce();
  act(() => sucesso?.(posicao));
  expect(screen.getByText('GPS ativo')).toBeDefined();
  expect(screen.getByText('0.1,0.2')).toBeDefined();
  fireEvent.click(screen.getByText('Alternar'));
  expect(limpar).toHaveBeenCalledWith(42);
  expect(screen.queryByText('0.1,0.2')).toBeNull();
  expect(localStorage.length).toBe(0);
  act(() => sucesso?.(posicao));
  expect(screen.getByText('GPS desligado')).toBeDefined();
});
test('ocultar pausa a vigilância, voltar reinicia e negar permissão informa erro', async () => {
  render(
    <ProvedorGPS>
      <Teste />
    </ProvedorGPS>,
  );
  fireEvent.click(screen.getByText('Alternar'));
  oculto = true;
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(screen.getByText('GPS pausado')).toBeDefined();
  expect(limpar).toHaveBeenCalledWith(42);
  oculto = false;
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(vigiar).toHaveBeenCalledTimes(2);
  act(() =>
    falha?.({
      code: 1,
      message: 'denied',
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
    }),
  );
  await waitFor(() => expect(screen.getByText('GPS indisponível')).toBeDefined());
  expect(limpar).toHaveBeenCalledTimes(2);
});
test('captura única não inicia vigilância e não grava dados', async () => {
  expect(await capturarPosicao()).toEqual({ latitude: 0.1, longitude: 0.2, precisao: 12 });
  expect(pontual).toHaveBeenCalledOnce();
  expect(vigiar).not.toHaveBeenCalled();
  expect(localStorage.length).toBe(0);
});
