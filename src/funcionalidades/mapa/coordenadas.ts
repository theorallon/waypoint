import { linkMapsValido } from '../locais/regras';

export type Coordenadas = { latitude: number; longitude: number };
export type Ponto = Coordenadas & { nome?: string };
export function coordenadasValidas(lat: unknown, lng: unknown): Coordenadas | undefined {
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  )
    return;
  return { latitude: lat, longitude: lng };
}
export function lerCoordenadas(lat: string, lng: string) {
  const decimal = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;
  if (!decimal.test(lat.trim()) || !decimal.test(lng.trim())) return;
  return coordenadasValidas(Number(lat.replace(',', '.')), Number(lng.replace(',', '.')));
}
export function coordenadasDoLink(link: string) {
  if (!link || !linkMapsValido(link)) return;
  const url = new URL(link);
  const par = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;
  // Coordenadas do lugar explicitamente identificadas têm precedência sobre a câmera.
  let caminho: string;
  try {
    caminho = decodeURIComponent(url.pathname);
  } catch {
    return;
  }
  const lugar = caminho.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const consulta = ['query', 'q', 'll']
    .map((k) => url.searchParams.get(k)?.match(par))
    .find(Boolean);
  const camera = caminho.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?=,|\/|$)/);
  const m = lugar ?? consulta ?? camera;
  if (m) return coordenadasValidas(Number(m[1]), Number(m[2]));
}
export function textoCoordenada(valor: number) {
  return String(Number(valor.toFixed(6)));
}
export const CHAVE_CAMERA = 'waypoint:mapa:camera';
export type Camera = Coordenadas & { zoom: number; inclinacao: number; rotacao: number };
export const CAMERA_INICIAL: Camera = {
  latitude: -14,
  longitude: -54,
  zoom: 3.5,
  inclinacao: 0,
  rotacao: 0,
};
export function lerCamera(): Camera | undefined {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CHAVE_CAMERA) ?? 'null');
    if (
      !v ||
      typeof v !== 'object' ||
      !('latitude' in v) ||
      !('longitude' in v) ||
      !('zoom' in v) ||
      !('inclinacao' in v) ||
      !('rotacao' in v)
    )
      return;
    const c = coordenadasValidas(v.latitude, v.longitude);
    if (
      !c ||
      typeof v.zoom !== 'number' ||
      v.zoom < 1 ||
      v.zoom > 20 ||
      typeof v.inclinacao !== 'number' ||
      v.inclinacao < 0 ||
      v.inclinacao > 60 ||
      typeof v.rotacao !== 'number' ||
      Math.abs(v.rotacao) > 180
    )
      return;
    return { ...c, zoom: v.zoom, inclinacao: v.inclinacao, rotacao: v.rotacao };
  } catch {
    return;
  }
}
export function salvarCamera(camera: Camera) {
  try {
    localStorage.setItem(CHAVE_CAMERA, JSON.stringify(camera));
  } catch {
    /* preferência dispensável */
  }
}
