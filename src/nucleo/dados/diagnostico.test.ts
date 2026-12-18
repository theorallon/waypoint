import { afterEach, expect, test } from 'vitest';
import { registrarDiagnostico, lerDiagnostico, limparDiagnostico } from './diagnostico';
afterEach(() => {
  limparDiagnostico();
});
test('diagnóstico guarda somente código e instante, limita 20 entradas e permite limpeza', () => {
  for (let i = 0; i < 30; i++) registrarDiagnostico(i % 2 ? 'quota' : 'validacao');
  const lista = lerDiagnostico();
  expect(lista).toHaveLength(20);
  expect(Object.keys(lista[0]!).sort()).toEqual(['codigo', 'data']);
  registrarDiagnostico('quota');
  expect(lerDiagnostico()).toEqual(lista);
  expect(limparDiagnostico()).toBe(true);
  expect(lerDiagnostico()).toEqual([]);
});
