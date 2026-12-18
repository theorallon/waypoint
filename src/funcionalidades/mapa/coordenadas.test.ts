import { beforeEach, expect, test } from 'vitest';
import {
  CAMERA_INICIAL,
  CHAVE_CAMERA,
  coordenadasDoLink,
  coordenadasValidas,
  lerCamera,
  lerCoordenadas,
  salvarCamera,
} from './coordenadas';
import { configurarMapa } from './provedor';
import { categoriaPOI } from './seletores';
beforeEach(() => localStorage.clear());
test('lê coordenadas explícitas de links e não consulta rede nem aceita domínio falso', () => {
  expect(
    coordenadasDoLink('https://www.google.com/maps/place/Teste/@0,1,15z/data=!3d2.5!4d3.5'),
  ).toEqual({ latitude: 2.5, longitude: 3.5 });
  expect(coordenadasDoLink('https://www.google.com/maps/search/?api=1&query=0.5%2C-1.2')).toEqual({
    latitude: 0.5,
    longitude: -1.2,
  });
  expect(coordenadasDoLink('https://maps.google.com/?q=0,1')).toEqual({
    latitude: 0,
    longitude: 1,
  });
  expect(coordenadasDoLink('https://www.google.com/maps/@0,1,15z')).toEqual({
    latitude: 0,
    longitude: 1,
  });
  for (const link of [
    'https://maps.app.goo.gl/abc',
    'https://google.com.evil.test/maps/@0,1,15z',
    'https://www.google.com/maps/@91,1,15z',
    'https://www.google.com/maps/%zz',
    'javascript:alert(1)',
    '',
  ])
    expect(coordenadasDoLink(link)).toBeUndefined();
});
test('valida limites, decimais e valores inválidos', () => {
  expect(lerCoordenadas('0,25', '-1.5')).toEqual({ latitude: 0.25, longitude: -1.5 });
  expect(coordenadasValidas(90, -180)).toEqual({ latitude: 90, longitude: -180 });
  expect(lerCoordenadas('', '0')).toBeUndefined();
  expect(coordenadasValidas(NaN, 0)).toBeUndefined();
  expect(coordenadasValidas(0, 181)).toBeUndefined();
});
test('preferência de câmera independente do envelope e recuperação tolerante', () => {
  expect(lerCamera()).toBeUndefined();
  salvarCamera(CAMERA_INICIAL);
  expect(lerCamera()).toEqual(CAMERA_INICIAL);
  localStorage.setItem(CHAVE_CAMERA, '{falha');
  expect(lerCamera()).toBeUndefined();
  localStorage.setItem(CHAVE_CAMERA, JSON.stringify({ ...CAMERA_INICIAL, zoom: 100 }));
  expect(lerCamera()).toBeUndefined();
});
test('OpenFreeMap padrão sem chave e MapTiler mediante configuração', () => {
  expect(configurarMapa().estilo).toBe('https://tiles.openfreemap.org/styles/liberty');
  const m = configurarMapa('exemplo-ficticio');
  expect(m.nome).toBe('MapTiler');
  expect(m.estilo).toContain('key=exemplo-ficticio');
});
test('somente classes conhecidas recebem sugestões de categoria', () => {
  expect(categoriaPOI('shop', 'supermarket')).toBe('Mercado');
  expect(categoriaPOI('healthcare', 'pharmacy')).toBe('Farmácia');
  expect(categoriaPOI('shop', 'unknown')).toBeUndefined();
});
