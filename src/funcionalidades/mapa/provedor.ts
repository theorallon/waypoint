import { z } from 'zod';
import { coordenadasValidas, type Ponto } from './coordenadas';
export function configurarMapa(chave = '') {
  const key = chave.trim();
  return key
    ? {
        nome: 'MapTiler',
        estilo:
          'https://api.maptiler.com/maps/streets-v4/style.json?key=' + encodeURIComponent(key),
        chave: key,
      }
    : { nome: 'OpenFreeMap', estilo: 'https://tiles.openfreemap.org/styles/liberty', chave: '' };
}
export const provedor = configurarMapa(import.meta.env.VITE_MAPTILER_KEY);
const resposta = z.object({
  features: z.array(
    z.object({
      place_name: z.string().optional(),
      text: z.string().optional(),
      center: z.tuple([z.number(), z.number()]).optional(),
    }),
  ),
});
/** Busca interativa: resultados transitórios, sem cache persistente ou histórico. */
export async function buscarEndereco(consulta: string, signal: AbortSignal): Promise<Ponto[]> {
  if (!provedor.chave) return [];
  const url = new URL(
    'https://api.maptiler.com/geocoding/' + encodeURIComponent(consulta) + '.json',
  );
  url.search = new URLSearchParams({
    key: provedor.chave,
    language: 'pt',
    limit: '5',
    autocomplete: 'false',
  }).toString();
  const r = await fetch(url, { signal });
  if (!r.ok) throw Error('Busca indisponível. Verifique a conexão e a franquia do provedor.');
  const validado = resposta.parse(await r.json());
  return validado.features.flatMap((f) => {
    const p = f.center && coordenadasValidas(f.center[1], f.center[0]);
    return p ? [{ ...p, nome: f.place_name ?? f.text ?? 'Resultado' }] : [];
  });
}
