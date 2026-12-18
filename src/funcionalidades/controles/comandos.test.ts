import { expect, test, afterEach } from 'vitest';
import {
  CATALOGO,
  CHAVE_CONTROLES,
  carregarMapeamentos,
  comandoDaEntrada,
  padroes,
  remapear,
  teclaFisica,
  validarMapeamentos,
} from './comandos';
import { criarLeitorGamepad, lerEntradas } from './gamepad';
import { pontuacaoDirecao } from './foco';
afterEach(() => localStorage.removeItem(CHAVE_CONTROLES));
test('padrões são válidos e separam analógicos, gatilhos e modos', () => {
  const m = padroes();
  expect(validarMapeamentos(m)).toEqual(m);
  expect(comandoDaEntrada(m, 'menu', 'controle', 'a:0:+')).toBe('direita');
  expect(comandoDaEntrada(m, 'mapa', 'controle', 'a:0:+')).toBe('moverDireita');
  expect(comandoDaEntrada(m, 'mapa', 'controle', 'b:7')).toBe('zoomMais');
  expect(comandoDaEntrada(m, 'menu', 'controle', 'b:7')).toBe('rolarBaixo');
  expect(Object.keys(m.mapa)).toEqual(Object.keys(CATALOGO.mapa));
});
test('troca comandos conflitantes sem deixar confirmar ou voltar inacessível', () => {
  const m = padroes();
  const novo = remapear(m, {
    contexto: 'menu',
    tipo: 'controle',
    comando: 'confirmar',
    slot: 0,
    entrada: 'b:1',
  });
  expect(novo.menu.confirmar?.controle).toEqual(['b:1']);
  expect(novo.menu.voltar?.controle).toEqual(['b:0']);
  expect(m.menu.confirmar?.controle).toEqual(['b:0']);
  expect(novo.mapa.confirmar?.controle).toEqual(['b:0']);
  expect(() =>
    remapear(m, { contexto: 'menu', tipo: 'controle', comando: 'cima', slot: 2, entrada: 'b:20' }),
  ).toThrow();
  expect(() =>
    remapear(m, {
      contexto: 'menu',
      tipo: 'controle',
      comando: 'confirmar',
      slot: 1,
      entrada: 'b:1',
    }),
  ).toThrow(/sem entrada/);
});
test('salva entradas alternativas e recupera preferências inválidas sem alterar missões', () => {
  const m = remapear(padroes(), {
    contexto: 'mapa',
    tipo: 'teclado',
    comando: 'zoomMais',
    slot: 1,
    entrada: 'NumpadAdd',
  });
  localStorage.setItem(CHAVE_CONTROLES, JSON.stringify(m));
  expect(carregarMapeamentos().mapa).toEqual(m);
  localStorage.setItem(CHAVE_CONTROLES, '{inválido');
  expect(carregarMapeamentos().mapa).toEqual(padroes());
  expect(carregarMapeamentos().aviso).toMatch(/inválido/);
});
test('não captura atalhos de navegador nem modificadores isolados', () => {
  const e = {
    code: 'KeyQ',
    key: 'q',
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
  };
  expect(teclaFisica(e)).toBe('KeyQ');
  expect(teclaFisica({ ...e, ctrlKey: true })).toBeUndefined();
  expect(teclaFisica({ ...e, code: 'Tab', shiftKey: true })).toBe('Shift+Tab');
  expect(teclaFisica({ ...e, code: 'ShiftLeft', shiftKey: true })).toBeUndefined();
});
test('zona morta e intensidade proporcional não geram comandos por ruído', () => {
  const entradas = lerEntradas({
    axes: [0.1, -0.6, 0.99, 0],
    buttons: [
      { pressed: false, value: 0, touched: false },
      { pressed: true, value: 1, touched: true },
    ],
  });
  expect(entradas.has('a:0:+')).toBe(false);
  expect(entradas.get('a:1:-')).toBeGreaterThan(0);
  expect(entradas.get('a:2:+')).toBeGreaterThan(0.9);
  expect(entradas.get('b:1')).toBe(1);
});
test('pressionar confirmar uma vez, navegação repete e movimento é contínuo', () => {
  const l = criarLeitorGamepad(),
    m = padroes();
  expect(l.quadro(new Map([['b:0', 1]]), 0, 'menu', m)).toEqual([]); // ao conectar, espera soltar
  l.quadro(new Map(), 10, 'menu', m);
  const a = new Map([['b:0', 1]]);
  expect(l.quadro(a, 20, 'menu', m)[0]?.comando).toBe('confirmar');
  expect(l.quadro(a, 800, 'menu', m)).toEqual([]);
  l.quadro(new Map(), 810, 'menu', m);
  const d = new Map([['b:13', 1]]);
  expect(l.quadro(d, 820, 'menu', m)[0]?.comando).toBe('baixo');
  expect(l.quadro(d, 1000, 'menu', m)).toEqual([]);
  expect(l.quadro(d, 1210, 'menu', m)[0]?.comando).toBe('baixo');
  expect(l.quadro(d, 1220, 'menu', m)).toEqual([]);
  l.quadro(new Map(), 1230, 'mapa', m);
  const mov = new Map([['a:0:+', 0.8]]);
  expect(l.quadro(mov, 1240, 'mapa', m)[0]?.comando).toBe('moverDireita');
  expect(l.quadro(mov, 1256, 'mapa', m)[0]?.passo).toBe(16);
  // Não transforma movimento segurado em navegação ao trocar contexto.
  expect(l.quadro(mov, 1260, 'menu', m)).toEqual([]);
});
test('foco espacial prefere elemento alinhado e rejeita lado oposto', () => {
  const origem = { x: 0, y: 0 };
  expect(pontuacaoDirecao(origem, { x: 20, y: 0 }, 'direita')).toBeLessThan(
    pontuacaoDirecao(origem, { x: 20, y: 40 }, 'direita'),
  );
  expect(pontuacaoDirecao(origem, { x: -10, y: 0 }, 'direita')).toBe(Infinity);
});
