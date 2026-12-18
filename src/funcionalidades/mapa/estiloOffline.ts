import { addProtocol, removeProtocol, type StyleSpecification } from 'maplibre-gl';
import { lerTileOffline, type Regiao } from './offline';

export function instalarProtocoloOffline(regiao: Regiao) {
  addProtocol('waypoint-offline', async (req, ctrl) => {
    ctrl.signal.throwIfAborted();
    const m = /^waypoint-offline:\/\/([0-9a-f-]+)\/(\d+)\/(\d+)\/(\d+)$/.exec(req.url);
    if (!m || m[1] !== regiao.id) throw Error('Região indisponível.');
    const data = await lerTileOffline(regiao.id, {
      z: Number(m[2]),
      x: Number(m[3]),
      y: Number(m[4]),
    });
    ctrl.signal.throwIfAborted();
    return { data };
  });
  return () => removeProtocol('waypoint-offline');
}
/** Estilo vetorial próprio sem fontes, sprites ou URLs externas. */
export function estiloOffline(r: Regiao): StyleSpecification {
  return {
    version: 8,
    sources: {
      regional: {
        type: 'vector',
        tiles: ['waypoint-offline://' + r.id + '/{z}/{x}/{y}'],
        minzoom: 0,
        maxzoom: r.zoom,
        bounds: r.limites,
        attribution:
          '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors (ODbL)</a> · <a href="https://protomaps.com" target="_blank" rel="noopener noreferrer">Protomaps</a>',
      },
    },
    layers: [
      { id: 'fundo', type: 'background', paint: { 'background-color': '#dedee6' } },
      {
        id: 'vegetacao',
        type: 'fill',
        source: 'regional',
        'source-layer': 'landcover',
        paint: { 'fill-color': '#c0d5b5' },
      },
      {
        id: 'uso',
        type: 'fill',
        source: 'regional',
        'source-layer': 'landuse',
        paint: { 'fill-color': '#c9d6c7', 'fill-opacity': 0.7 },
      },
      {
        id: 'agua',
        type: 'fill',
        source: 'regional',
        'source-layer': 'water',
        paint: { 'fill-color': '#76b8ca' },
      },
      {
        id: 'edificios',
        type: 'fill',
        source: 'regional',
        'source-layer': 'buildings',
        minzoom: 13,
        paint: { 'fill-color': '#b6aeba', 'fill-outline-color': '#9f97a6' },
      },
      {
        id: 'contorno-vias',
        type: 'line',
        source: 'regional',
        'source-layer': 'roads',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#9a93a7',
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.3, 12, 2, 15, 5, 18, 14],
        },
      },
      {
        id: 'vias',
        type: 'line',
        source: 'regional',
        'source-layer': 'roads',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#fff8e9',
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.2, 12, 1, 15, 3.5, 18, 12],
        },
      },
      {
        id: 'pontos-poi',
        type: 'circle',
        source: 'regional',
        'source-layer': 'pois',
        minzoom: 14,
        paint: {
          'circle-radius': 3,
          'circle-color': '#8667b8',
          'circle-stroke-color': 'white',
          'circle-stroke-width': 1,
        },
      },
    ],
  };
}
