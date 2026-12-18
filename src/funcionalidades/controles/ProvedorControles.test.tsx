import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useState } from 'react';
import { ProvedorControles, useControles } from './ProvedorControles';
import { AjustesControles, IndicadoresComandos } from './AjustesControles';
import { CHAVE_CONTROLES, EVENTO_MAPA } from './comandos';
let frames: Map<number, FrameRequestCallback>,
  id: number,
  tempo: number,
  pad: Gamepad | null,
  botoes: Set<number>;
beforeEach(() => {
  localStorage.removeItem(CHAVE_CONTROLES);
  frames = new Map();
  id = 0;
  tempo = 0;
  botoes = new Set();
  pad = {
    index: 0,
    connected: true,
    mapping: 'standard',
    buttons: [],
    axes: [0, 0, 0, 0],
    id: 'controle de teste',
    timestamp: 0,
    vibrationActuator: null,
  } as unknown as Gamepad;
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
    new DOMRect(0, 0, 50, 30),
  ] as unknown as DOMRectList);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    frames.set(++id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (n: number) => {
    frames.delete(n);
  });
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
    this.querySelector<HTMLElement>('button,input,select')?.focus();
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (navigator as unknown as Record<string, unknown>).getGamepads;
  localStorage.removeItem(CHAVE_CONTROLES);
});
function quadro(b: number[] = [], dt = 16) {
  botoes = new Set(b);
  if (pad)
    Object.defineProperty(pad, 'buttons', {
      configurable: true,
      value: Array.from({ length: 17 }, (_, i) => ({
        pressed: botoes.has(i),
        value: botoes.has(i) ? 1 : 0,
        touched: botoes.has(i),
      })),
    });
  const exec = [...frames.entries()];
  frames.clear();
  tempo += dt;
  act(() => {
    for (const [, cb] of exec) cb(tempo);
  });
}
function pressionar(b: number) {
  quadro([b]);
  quadro();
}
function abrir(children: React.ReactNode) {
  return render(
    <MemoryRouter>
      <ProvedorControles>{children}</ProvedorControles>
    </MemoryRouter>,
  );
}
function Demo() {
  const [valor, setValor] = useState(''),
    [contagem, setContagem] = useState(0);
  const c = useControles();
  return (
    <main>
      <button onClick={() => setContagem((v) => v + 1)}>Contar</button>
      <output>{contagem}</output>
      <label>
        Nome
        <input value={valor} onChange={(e) => setValor(e.target.value)} />
      </label>
      <div tabIndex={0} data-foco-mapa="" aria-label="Mapa teste" />
      <output data-testid="modo">
        {c.ultima} / {c.contexto}
      </output>
      <IndicadoresComandos />
    </main>
  );
}
test('controle simulado confirma uma vez, alterna entrada e usa teclado virtual', () => {
  abrir(<Demo />);
  quadro();
  act(() => screen.getByText('Contar').focus());
  quadro([0]);
  quadro([0], 500);
  expect(screen.getByText('1', { selector: 'output' })).toBeDefined();
  expect(screen.getByTestId('modo').textContent).toContain('controle');
  quadro();
  act(() => screen.getByLabelText('Nome').focus());
  pressionar(0);
  const d = within(screen.getByRole('dialog'));
  act(() => d.getByRole('button', { name: 'Digitar a' }).focus());
  pressionar(0);
  act(() => d.getByText('Aplicar valor').focus());
  pressionar(0);
  expect(screen.getByLabelText<HTMLInputElement>('Nome').value).toBe('a');
  expect(screen.queryByRole('dialog')).toBeNull();
  act(() => screen.getByLabelText('Nome').focus());
  pressionar(0);
  pressionar(1);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByLabelText<HTMLInputElement>('Nome').value).toBe('a');
});
test('modo mapa envia comando ao motor, não digita em campo; desconecta sem bloquear teclado', () => {
  const receber = vi.fn();
  document.addEventListener(EVENTO_MAPA, receber);
  try {
    abrir(<Demo />);
    quadro();
    act(() => screen.getByLabelText('Mapa teste').focus());
    pressionar(7);
    expect(receber).toHaveBeenCalledTimes(1);
    expect((receber.mock.calls[0]?.[0] as CustomEvent).detail.comando).toBe('zoomMais');
    pad = null;
    quadro();
    act(() => screen.getByText('Contar').focus());
    fireEvent.keyDown(screen.getByText('Contar'), { key: 'Enter', code: 'Enter' });
    expect(screen.getByText('1', { selector: 'output' })).toBeDefined();
    expect(screen.getByTestId('modo').textContent).toContain('teclado');
  } finally {
    document.removeEventListener(EVENTO_MAPA, receber);
  }
});
test('remapeia por captura real de tecla e grava só após aplicar, restaura sem tocar missões', () => {
  abrir(<AjustesControles />);
  quadro();
  fireEvent.click(screen.getByText('Configurar controle e teclado'));
  const pai = screen.getByRole('dialog', { name: 'Comandos do WAYPOINT' });
  fireEvent.click(
    within(pai).getByRole('button', { name: 'Alterar Confirmar / selecionar — teclado principal' }),
  );
  const captura = screen.getByRole('dialog', { name: 'Remapear comando' });
  fireEvent.keyDown(captura, { key: 'r', code: 'KeyR' });
  expect(localStorage.getItem(CHAVE_CONTROLES)).toBeNull();
  fireEvent.click(within(captura).getByText('Aplicar remapeamento'));
  expect(JSON.parse(localStorage.getItem(CHAVE_CONTROLES)!).menu.confirmar.teclado).toEqual([
    'KeyR',
  ]);
  fireEvent.click(within(pai).getByText('Restaurar todos os padrões'));
  fireEvent.click(
    within(screen.getByRole('dialog', { name: 'Restaurar comandos padrão?' })).getByText(
      'Confirmar restauração',
    ),
  );
  expect(JSON.parse(localStorage.getItem(CHAVE_CONTROLES)!).menu.confirmar.teclado).toEqual([
    'Enter',
  ]);
});

test('captura botão do gamepad após soltar os botões e troca conflito somente ao aplicar', () => {
  abrir(<AjustesControles />);
  quadro();
  fireEvent.click(screen.getByText('Configurar controle e teclado'));
  const pai = screen.getByRole('dialog', { name: 'Comandos do WAYPOINT' });
  fireEvent.click(
    within(pai).getByRole('button', {
      name: 'Alterar Confirmar / selecionar — controle principal',
    }),
  );
  quadro();
  pressionar(2);
  const d = within(screen.getByRole('dialog', { name: 'Remapear comando' }));
  expect(d.getByText('X', { selector: 'strong' })).toBeDefined();
  expect(localStorage.getItem(CHAVE_CONTROLES)).toBeNull();
  fireEvent.click(d.getByText('Aplicar remapeamento'));
  const m = JSON.parse(localStorage.getItem(CHAVE_CONTROLES)!);
  expect(m.menu.confirmar.controle).toEqual(['b:2']);
  expect(m.menu.secundario.controle).toEqual(['b:0']);
});
