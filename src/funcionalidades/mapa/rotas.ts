import { z } from 'zod';
import type { Coordenadas } from './coordenadas';
export const MODOS = ['a-pe', 'bicicleta', 'carro'] as const;
export type ModoRota = (typeof MODOS)[number];
export type Rota = { distancia: number; duracao: number; pontos: [number, number][] };
const perfis = { 'a-pe': 'foot', bicicleta: 'bike', carro: 'car' };
const coordenada = z.tuple([z.number().min(-180).max(180), z.number().min(-85).max(85)]);
const resposta = z.object({
  code: z.literal('Ok'),
  routes: z
    .array(
      z.object({
        distance: z.number().finite().nonnegative(),
        duration: z.number().finite().nonnegative(),
        geometry: z.object({
          type: z.literal('LineString'),
          coordinates: z.array(coordenada).min(2).max(100000),
        }),
      }),
    )
    .min(1),
});
export function interpretarRota(valor: unknown): Rota {
  const rota = resposta.parse(valor).routes[0]!;
  return { distancia: rota.distance, duracao: rota.duration, pontos: rota.geometry.coordinates };
}
function formato(p: Coordenadas) {
  return p.longitude + ',' + p.latitude;
}
let ultimo = -Infinity;
export async function calcularRota(
  origem: Coordenadas,
  destino: Coordenadas,
  modo: ModoRota,
  signal: AbortSignal,
): Promise<Rota> {
  if (!navigator.onLine) throw Error('Sem conexão. O roteamento interno é online.');
  const agora = Date.now();
  if (agora - ultimo < 1000) throw Error('Aguarde um segundo antes de tentar novamente.');
  ultimo = agora;
  const url =
    'https://routing.openstreetmap.de/routed-' +
    perfis[modo] +
    '/route/v1/driving/' +
    formato(origem) +
    ';' +
    formato(destino) +
    '?overview=full&geometries=geojson&steps=false';
  const r = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
    credentials: 'omit',
  });
  if (!r.ok) throw Error('Provedor de rotas indisponível.');
  return interpretarRota(await r.json());
}
export function linkGoogleMaps(origem: Coordenadas, destino: Coordenadas, modo: ModoRota) {
  const url = new URL('https://www.google.com/maps/dir/');
  url.search = new URLSearchParams({
    api: '1',
    origin: origem.latitude + ',' + origem.longitude,
    destination: destino.latitude + ',' + destino.longitude,
    travelmode: { 'a-pe': 'walking', bicicleta: 'bicycling', carro: 'driving' }[modo],
  }).toString();
  return url.toString();
}
export function distanciaTexto(metros: number) {
  return metros < 1000
    ? Math.round(metros) + ' m'
    : (metros / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km';
}
export function duracaoTexto(segundos: number) {
  const m = Math.max(1, Math.round(segundos / 60));
  return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min';
}
