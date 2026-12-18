import { expect, test, vi, afterEach } from 'vitest';
import {
  interpretarRota,
  calcularRota,
  distanciaTexto,
  duracaoTexto,
  linkGoogleMaps,
} from './rotas';
const origem = { latitude: 0.1, longitude: 0.2 },
  destino = { latitude: 0.3, longitude: 0.4 };
const resposta = {
  code: 'Ok',
  routes: [
    {
      distance: 1234,
      duration: 720,
      geometry: {
        type: 'LineString',
        coordinates: [
          [0.2, 0.1],
          [0.4, 0.3],
        ],
      },
    },
  ],
};
afterEach(() => vi.unstubAllGlobals());
test('valida geometria real e distância/duração, sem fabricar rota', () => {
  expect(interpretarRota(resposta)).toEqual({
    distancia: 1234,
    duracao: 720,
    pontos: [
      [0.2, 0.1],
      [0.4, 0.3],
    ],
  });
  expect(() => interpretarRota({ code: 'NoRoute', routes: [] })).toThrow();
  expect(() =>
    interpretarRota({ ...resposta, routes: [{ ...resposta.routes[0], distance: -1 }] }),
  ).toThrow();
  expect(distanciaTexto(1234)).toBe('1,2 km');
  expect(duracaoTexto(3900)).toBe('1 h 5 min');
});
test('link externo é local e usa latitude/longitude, API=1, modo a pé', () => {
  const url = new URL(linkGoogleMaps(origem, destino, 'a-pe'));
  expect(url.hostname).toBe('www.google.com');
  expect(url.searchParams.get('origin')).toBe('0.1,0.2');
  expect(url.searchParams.get('destination')).toBe('0.3,0.4');
  expect(url.searchParams.get('travelmode')).toBe('walking');
});
test('rota online usa perfil escolhido; limita a frequência e rejeita offline', async () => {
  const fetch = vi.fn(async () => new Response(JSON.stringify(resposta)));
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('navigator', { onLine: true });
  const signal = new AbortController().signal;
  expect((await calcularRota(origem, destino, 'bicicleta', signal)).distancia).toBe(1234);
  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining('/routed-bike/route/v1/driving/0.2,0.1;0.4,0.3'),
    expect.anything(),
  );
  await expect(calcularRota(origem, destino, 'a-pe', signal)).rejects.toThrow(/segundo/);
  vi.stubGlobal('navigator', { onLine: false });
  await expect(calcularRota(origem, destino, 'a-pe', signal)).rejects.toThrow(/Sem conexão/);
  expect(fetch).toHaveBeenCalledTimes(1);
});
