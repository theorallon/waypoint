import { FileSource, PMTiles, TileType, type Source } from 'pmtiles';
import { z } from 'zod';
import type { Coordenadas } from './coordenadas';
export const LIMITE_TILES = 1000;
export const LIMITE_BYTES = 50 * 1024 * 1024;
const MAX_REGIOES = 8;
const limite = z
  .tuple([
    z.number().min(-180).max(180),
    z.number().min(-85).max(85),
    z.number().min(-180).max(180),
    z.number().min(-85).max(85),
  ])
  .refine((b) => b[0] < b[2] && b[1] < b[3]);
export type Limites = z.infer<typeof limite>;
const regiaoSchema = z.object({
  versao: z.literal(1),
  id: z.uuid(),
  nome: z.string().min(1).max(80),
  limites: limite,
  zoom: z.number().int().min(12).max(15),
  bytes: z.number().int().min(1).max(LIMITE_BYTES),
  tiles: z.number().int().min(1).max(LIMITE_TILES),
  data: z.string(),
  arquivo: z.string().max(150),
});
export type Regiao = z.infer<typeof regiaoSchema>;
export type Tile = { z: number; x: number; y: number };
export function areaRegional(c: Coordenadas, raio: number): Limites {
  const lat = raio / 111.32,
    lng = lat / Math.cos((c.latitude * Math.PI) / 180);
  if (!Number.isFinite(raio) || raio < 1 || raio > 10)
    throw Error('Escolha um raio entre 1 e 10 km.');
  return limite.parse([c.longitude - lng, c.latitude - lat, c.longitude + lng, c.latitude + lat]);
}
function xy(lat: number, lng: number, z: number) {
  const n = 2 ** z,
    rad = (lat * Math.PI) / 180;
  return [
    Math.max(0, Math.min(n - 1, Math.floor(((lng + 180) / 360) * n))),
    Math.max(0, Math.min(n - 1, Math.floor(((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * n))),
  ] as const;
}
export function enumerarTiles(b: Limites, zoom: number): Tile[] {
  limite.parse(b);
  if (!Number.isInteger(zoom) || zoom < 12 || zoom > 15) throw Error('Zoom inválido.');
  const tiles: Tile[] = [];
  for (let z = 0; z <= zoom; z++) {
    const [x0, y0] = xy(b[3], b[0], z),
      [x1, y1] = xy(b[1], b[2], z);
    if (tiles.length + (x1 - x0 + 1) * (y1 - y0 + 1) > LIMITE_TILES)
      throw Error('Área muito grande. Reduza o raio ou o detalhe.');
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) tiles.push({ z, x, y });
  }
  return tiles;
}
export function urlArquivoValida(url: string) {
  return /^https:\/\/build\.protomaps\.com\/\d{8}\.pmtiles$/.test(url);
}
async function raiz() {
  if (!navigator.storage?.getDirectory)
    throw Error(
      'Armazenamento de mapas indisponível. Use um navegador compatível com OPFS em HTTPS ou localhost.',
    );
  return (await navigator.storage.getDirectory()).getDirectoryHandle('waypoint-regioes-v1', {
    create: true,
  });
}
async function escrever(dir: FileSystemDirectoryHandle, nome: string, dados: string | ArrayBuffer) {
  const stream = await (await dir.getFileHandle(nome, { create: true })).createWritable();
  try {
    await stream.write(dados);
    await stream.close();
  } catch (e) {
    await stream.abort().catch(() => {});
    throw e;
  }
}
export async function listarRegioes(): Promise<Regiao[]> {
  const dir = await raiz(),
    lista: Regiao[] = [];
  // DOM.Iterable ainda não declara todos os iteradores OPFS em algumas versões do TS.
  const entradas = (
    dir as FileSystemDirectoryHandle & {
      entries: () => AsyncIterableIterator<[string, FileSystemHandle]>;
    }
  ).entries();
  for await (const [id, item] of entradas) {
    if (item.kind !== 'directory') continue;
    try {
      const f = await (
        await (item as FileSystemDirectoryHandle).getFileHandle('regiao.json')
      ).getFile();
      const r = regiaoSchema.parse(JSON.parse(await f.text()));
      if (r.id === id) lista.push(r);
    } catch {
      /* Regiões incompletas ou inválidas não ficam disponíveis. */
    }
  }
  return lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
export async function removerRegiao(id: string) {
  z.uuid().parse(id);
  if (!navigator.locks) throw Error('Navegador sem Web Locks.');
  await navigator.locks.request('waypoint:regioes', async () => {
    await (await raiz()).removeEntry(id, { recursive: true });
  });
}
export const CHAVE_REGIAO = 'waypoint:mapa:regiao-offline';
export function regiaoAtivaId() {
  try {
    return localStorage.getItem(CHAVE_REGIAO) ?? '';
  } catch {
    return '';
  }
}
export function ativarRegiao(id: string) {
  if (id) {
    z.uuid().parse(id);
    localStorage.setItem(CHAVE_REGIAO, id);
  } else localStorage.removeItem(CHAVE_REGIAO);
}
/** Range limitado: jamais baixa uma resposta 200 (arquivo planetário inteiro).
 * Cancela corpo, respeita faixa, não segue redirecionamentos nem faz pré-busca.
 */
export function fonteRemota(url: string, cancelar: AbortSignal): Source {
  if (!urlArquivoValida(url)) throw Error('Use apenas o arquivo diário oficial do Protomaps.');
  let total = 0;
  return {
    getKey: () => url,
    async getBytes(offset, length, signal) {
      cancelar.throwIfAborted();
      if (
        !Number.isSafeInteger(offset) ||
        offset < 0 ||
        !Number.isSafeInteger(length) ||
        length < 1 ||
        length > 8 * 1024 * 1024 ||
        total + length > LIMITE_BYTES
      )
        throw Error('Limite de transferência atingido.');
      const control = AbortSignal.any([
        cancelar,
        ...(signal ? [signal] : []),
        AbortSignal.timeout(30000),
      ]);
      const res = await fetch(url, {
        headers: { Range: 'bytes=' + offset + '-' + (offset + length - 1) },
        signal: control,
        credentials: 'omit',
        redirect: 'error',
      });
      if (res.status !== 206 || Number(res.headers.get('Content-Length')) > length) {
        await res.body?.cancel().catch(() => {});
        throw Error('Fonte não oferece leitura parcial segura.');
      }
      const faixa = res.headers.get('Content-Range');
      // Quando exposto por CORS, confirme que o servidor devolveu exatamente a faixa pedida.
      if (
        faixa &&
        !new RegExp('^bytes ' + offset + '-' + (offset + length - 1) + '/(?:[0-9]+|\\*)$').test(
          faixa,
        )
      ) {
        await res.body?.cancel().catch(() => {});
        throw Error('A fonte devolveu uma faixa diferente da solicitada.');
      }
      // Não dependa do Content-Length exposto pelo CORS: também limite a leitura do corpo.
      const leitor = res.body?.getReader();
      if (!leitor) throw Error('Resposta sem conteúdo.');
      const bytes = new Uint8Array(length);
      let recebidos = 0;
      try {
        while (true) {
          const parte = await leitor.read();
          if (parte.done) break;
          if (recebidos + parte.value.byteLength > length)
            throw Error('Resposta excede o limite solicitado.');
          bytes.set(parte.value, recebidos);
          recebidos += parte.value.byteLength;
        }
      } catch (e) {
        await leitor.cancel().catch(() => {});
        throw e;
      } finally {
        leitor.releaseLock();
      }
      if (recebidos !== length) throw Error('Resposta parcial incompleta.');
      const data = bytes.buffer.slice(0, recebidos);
      total += data.byteLength;
      return { data, etag: res.headers.get('ETag') ?? undefined };
    },
  };
}
export async function baixarRegiao({
  nome,
  limites,
  zoom,
  fonte,
  sinal,
  progresso,
}: {
  nome: string;
  limites: Limites;
  zoom: number;
  fonte: string | File;
  sinal: AbortSignal;
  progresso: (feito: number, total: number) => void;
}): Promise<Regiao> {
  const tiles = enumerarTiles(limites, zoom);
  if (!nome.trim() || nome.trim().length > 80) throw Error('Nome da região inválido.');
  if (typeof fonte !== 'string' && fonte.size > 200 * 1024 * 1024)
    throw Error('Arquivo regional acima de 200 MB.');
  if (!navigator.locks) throw Error('Navegador sem Web Locks.');
  return navigator.locks.request('waypoint:regioes', async () => {
    sinal.throwIfAborted();
    if ((await listarRegioes()).length >= MAX_REGIOES)
      throw Error('Limite de 8 regiões. Remova alguma antes.');
    const espaco = await navigator.storage.estimate?.();
    if (espaco?.quota && espaco.quota - (espaco.usage ?? 0) < 5 * 1024 * 1024)
      throw Error('Espaço insuficiente.');
    const p = new PMTiles(
      typeof fonte === 'string' ? fonteRemota(fonte, sinal) : new FileSource(fonte),
    );
    const header = await p.getHeader();
    const metadata = z
      .object({ vector_layers: z.array(z.object({ id: z.string() })) })
      .parse(await p.getMetadata());
    if (
      header.tileType !== TileType.Mvt ||
      !metadata.vector_layers.some((l) => l.id === 'roads') ||
      !metadata.vector_layers.some((l) => l.id === 'water')
    )
      throw Error('Selecione arquivo vetorial Protomaps compatível.');
    if (
      header.maxZoom < zoom ||
      header.minZoom > 0 ||
      header.minLon > limites[0] + 0.00001 ||
      header.minLat > limites[1] + 0.00001 ||
      header.maxLon < limites[2] - 0.00001 ||
      header.maxLat < limites[3] - 0.00001
    )
      throw Error('O arquivo não cobre a região ou o nível de detalhe escolhido.');
    const id = crypto.randomUUID(),
      pasta = await raiz(),
      dir = await pasta.getDirectoryHandle(id, { create: true });
    let bytes = 0,
      gravados = 0;
    try {
      for (const [i, t] of tiles.entries()) {
        sinal.throwIfAborted();
        const tile = await p.getZxy(t.z, t.x, t.y, sinal);
        // Tiles ausentes em arquivos válidos podem representar áreas vazias.
        const dados = tile?.data ?? new ArrayBuffer(0);
        if (bytes + dados.byteLength > LIMITE_BYTES)
          throw Error('Região excede 50 MB. Reduza a área.');
        await escrever(dir, nomeTile(t), dados);
        bytes += dados.byteLength;
        if (dados.byteLength) gravados++;
        progresso(i + 1, tiles.length);
      }
      sinal.throwIfAborted();
      if (!gravados) throw Error('Arquivo não contém cartografia na região.');
      const regiao = regiaoSchema.parse({
        versao: 1,
        id,
        nome: nome.trim(),
        limites,
        zoom,
        bytes,
        tiles: tiles.length,
        data: new Date().toISOString(),
        arquivo:
          typeof fonte === 'string' ? new URL(fonte).pathname.slice(1) : fonte.name.slice(0, 150),
      });
      await escrever(dir, 'regiao.json', JSON.stringify(regiao));
      return regiao;
    } catch (e) {
      await pasta.removeEntry(id, { recursive: true }).catch(() => {});
      throw e;
    }
  });
}
const nomeTile = ({ z, x, y }: Tile) => z + '-' + x + '-' + y + '.pbf';
export async function lerTileOffline(id: string, t: Tile): Promise<ArrayBuffer> {
  z.uuid().parse(id);
  if (
    !Number.isInteger(t.z) ||
    t.z < 0 ||
    t.z > 15 ||
    !Number.isInteger(t.x) ||
    !Number.isInteger(t.y) ||
    t.x < 0 ||
    t.y < 0 ||
    t.x >= 2 ** t.z ||
    t.y >= 2 ** t.z
  )
    throw Error('Tile inválido.');
  const dir = await (await raiz()).getDirectoryHandle(id);
  try {
    return (await (await dir.getFileHandle(nomeTile(t))).getFile()).arrayBuffer();
  } catch (e) {
    if (e instanceof DOMException && e.name === 'NotFoundError') return new ArrayBuffer(0);
    throw e;
  }
}

/** Confere cobertura estrutural e tamanho de todos os arquivos locais, sem rede.
 * Não certifica a geometria nem detecta alterações de conteúdo com o mesmo tamanho.
 */
export async function verificarRegiao(regiao: Regiao): Promise<boolean> {
  const r = regiaoSchema.parse(regiao);
  const tiles = enumerarTiles(r.limites, r.zoom);
  if (tiles.length !== r.tiles) return false;
  try {
    const dir = await (await raiz()).getDirectoryHandle(r.id);
    let bytes = 0;
    for (const t of tiles) {
      const f = await (await dir.getFileHandle(nomeTile(t))).getFile();
      bytes += f.size;
      if (bytes > r.bytes) return false;
    }
    return bytes === r.bytes && bytes > 0;
  } catch {
    return false;
  }
}
