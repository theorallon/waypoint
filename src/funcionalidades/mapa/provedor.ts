import { z } from 'zod';
import { coordenadasValidas, type Ponto } from './coordenadas';

export const provedor = {
  nome: 'VersaTiles',
  estilo: 'https://tiles.versatiles.org/assets/styles/colorful/style.json',
};
const resposta = z.object({
  features: z.array(
    z.object({
      geometry: z.object({
        type: z.literal('Point'),
        coordinates: z.tuple([z.number(), z.number()]),
      }),
      properties: z.object({
        name: z.string().optional(),
        street: z.string().optional(),
        city: z.string().optional(),
        osm_key: z.string().optional(),
        osm_value: z.string().optional(),
      }),
    }),
  ),
});
/** Busca explícita, sem histórico, GPS ou envio de locais armazenados. */
export async function buscarEndereco(consulta: string, signal: AbortSignal): Promise<Ponto[]> {
  const url = new URL('https://geocode.versatiles.org/api');
  url.search = new URLSearchParams({ q: consulta, lang: 'pt', limit: '5' }).toString();
  const r = await fetch(url, { signal, credentials: 'omit' });
  if (!r.ok) throw Error('Busca indisponível. Verifique a conexão.');
  return resposta.parse(await r.json()).features.flatMap((f) => {
    const p = coordenadasValidas(f.geometry.coordinates[1], f.geometry.coordinates[0]);
    return p
      ? [
          {
            ...p,
            nome:
              [f.properties.name ?? f.properties.street, f.properties.city]
                .filter(Boolean)
                .join(' — ') || 'Resultado',
          },
        ]
      : [];
  });
}
