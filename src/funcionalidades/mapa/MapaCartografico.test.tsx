import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ProvedorGPS } from '../../estado/GPS';
import MapaCartografico from './MapaCartografico';

const simulado = vi.hoisted(() => {
  const ouvintes = new Map<string, () => void>();
  const mapa = {
    on: vi.fn((nome: string, evento: () => void) => ouvintes.set(nome, evento)),
    addControl: vi.fn(),
    resize: vi.fn(),
    triggerRepaint: vi.fn(),
    getCanvas: vi.fn(() => ({ width: 800, height: 500 })),
    isStyleLoaded: vi.fn(() => true),
    areTilesLoaded: vi.fn(() => true),
    remove: vi.fn(),
  };
  return { mapa, ouvintes };
});
vi.mock('maplibre-gl', () => ({
  Map: class {
    constructor() {
      return simulado.mapa;
    }
  },
  Marker: class {},
  AttributionControl: class {},
  setWorkerUrl: vi.fn(),
}));
let reajustar: (() => void) | undefined;
const desconectar = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  simulado.ouvintes.clear();
  reajustar = undefined;
  vi.stubGlobal('WebGL2RenderingContext', class {});
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(evento: () => void) {
        reajustar = evento;
      }
      observe() {}
      disconnect() {
        desconectar();
      }
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function abrir() {
  return render(
    <ProvedorGPS>
      <MapaCartografico locais={[]} aoPonto={() => {}} aoLocal={() => {}} />
    </ProvedorGPS>,
  );
}
test('área do MapLibre possui invólucro e redimensiona após alteração do tamanho', async () => {
  const r = abrir();
  const alvo = screen.getByLabelText('Mapa geográfico');
  expect(alvo.parentElement?.className).toContain('areaMapa');
  Object.defineProperty(alvo, 'clientWidth', { value: 800 });
  Object.defineProperty(alvo, 'clientHeight', { value: 500 });
  act(() => reajustar?.());
  await waitFor(() => expect(simulado.mapa.resize).toHaveBeenCalled());
  expect(simulado.mapa.triggerRepaint).toHaveBeenCalled();
  expect(screen.getAllByText('800 × 500 px')).toHaveLength(2);
  act(() => simulado.ouvintes.get('load')?.());
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Aproximar' }).disabled).toBe(false);
  fireEvent.click(screen.getByText('Buscar no mapa'));
  fireEvent.click(screen.getByText('Diagnóstico do mapa'));
  const antes = simulado.mapa.resize.mock.calls.length;
  fireEvent.click(screen.getByRole('button', { name: 'Reajustar mapa' }));
  expect(simulado.mapa.resize.mock.calls.length).toBeGreaterThan(antes);
  r.unmount();
  expect(desconectar).toHaveBeenCalled();
  expect(simulado.mapa.remove).toHaveBeenCalled();
});
test('erro da cartografia permanece visível após idle, sem falsa confirmação', () => {
  abrir();
  act(() => simulado.ouvintes.get('error')?.());
  act(() => simulado.ouvintes.get('load')?.());
  act(() => simulado.ouvintes.get('idle')?.());
  const aviso = screen.getByRole('status');
  expect(within(aviso).getByText(/Não foi possível carregar parte do mapa/)).toBeDefined();
  expect(within(aviso).getByRole('button', { name: 'Tentar novamente' })).toBeDefined();
  expect(screen.getByText('1', { selector: 'dd' })).toBeDefined();
});
