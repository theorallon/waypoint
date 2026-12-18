import { afterEach, expect, test, vi } from 'vitest';
import {
  areaRegional,
  enumerarTiles,
  urlArquivoValida,
  fonteRemota,
  LIMITE_TILES,
  listarRegioes,
  lerTileOffline,
  ativarRegiao,
  regiaoAtivaId,
  removerRegiao,
  verificarRegiao,
} from './offline';
import { estiloOffline } from './estiloOffline';
afterEach(() => vi.unstubAllGlobals());
test('converte área em tiles únicos e impõe limites, inclui níveis inferiores', () => {
  const b = areaRegional({ latitude: 1, longitude: 2 }, 3);
  const t = enumerarTiles(b, 15);
  expect(t[0]).toEqual({ z: 0, x: 0, y: 0 });
  expect(t.some((t) => t.z === 15)).toBe(true);
  expect(t.length).toBeLessThan(LIMITE_TILES);
  expect(new Set(t.map((t) => JSON.stringify(t))).size).toBe(t.length);
  expect(() => areaRegional({ latitude: 0, longitude: 179.9999 }, 10)).toThrow();
  expect(() => enumerarTiles([-20, -20, 20, 20], 15)).toThrow();
});
test('somente arquivo diário oficial aceito; bloqueia URL arbitrária', () => {
  expect(urlArquivoValida('https://build.protomaps.com/20261011.pmtiles')).toBe(true);
  for (const url of [
    'https://build.protomaps.com.evil/20261011.pmtiles',
    'https://build.protomaps.com/20261011.pmtiles?x=1',
    'http://build.protomaps.com/20261011.pmtiles',
    'https://tiles.versatiles.org/tiles/osm-vector/1/1/1',
  ])
    expect(urlArquivoValida(url)).toBe(false);
});
test('extrator solicita Range e rejeita retorno do arquivo planetário inteiro', async () => {
  const fetch = vi.fn(
    async () =>
      new Response('ab', {
        status: 206,
        headers: { 'Content-Length': '2', 'Content-Range': 'bytes 0-1/200' },
      }),
  );
  vi.stubGlobal('fetch', fetch);
  const fonte = fonteRemota(
    'https://build.protomaps.com/20261011.pmtiles',
    new AbortController().signal,
  );
  expect((await fonte.getBytes(0, 2)).data.byteLength).toBe(2);
  expect(fetch).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ headers: { Range: 'bytes=0-1' }, redirect: 'error' }),
  );
  fetch.mockResolvedValueOnce(new Response('arquivo inteiro', { status: 200 }));
  await expect(fonte.getBytes(0, 2)).rejects.toThrow(/parcial/);
  await expect(fonte.getBytes(0, 10 * 1024 * 1024)).rejects.toThrow(/Limite/);
});
test('estilo offline não usa fonte, sprite, glifo ou tiles HTTP', () => {
  const id = '12345678-1234-4123-8123-123456789abc';
  const estilo = estiloOffline({
    id,
    nome: 'Região fictícia',
    versao: 1,
    limites: [0, 0, 1, 1],
    zoom: 14,
    bytes: 1,
    tiles: 1,
    arquivo: 'exemplo.pmtiles',
    data: '2026-12-18',
  });
  expect(estilo.glyphs).toBeUndefined();
  expect(estilo.sprite).toBeUndefined();
  expect(estilo.sources.regional).toMatchObject({
    tiles: ['waypoint-offline://' + id + '/{z}/{x}/{y}'],
  });
  expect(JSON.stringify(estilo)).toContain('waypoint-offline://' + id);
  expect(estilo.layers.some((l) => l.id === 'vias')).toBe(true);
});
test('OPFS lista somente regiões completas, lê tile e remove sem tocar nos dados JSON', async () => {
  const id = '12345678-1234-4123-8123-123456789abc';
  const regiao = {
    id,
    nome: 'Região fictícia',
    versao: 1,
    limites: [0, 0, 1, 1],
    zoom: 14,
    bytes: 2,
    tiles: 1,
    arquivo: 'exemplo.pmtiles',
    data: '2026-12-18',
  };
  const getFileHandle = vi.fn(async (nome: string) => {
    if (nome === 'regiao.json')
      return { getFile: async () => ({ text: async () => JSON.stringify(regiao) }) };
    if (nome === '0-0-0.pbf')
      return { getFile: async () => ({ arrayBuffer: async () => new Uint8Array([1, 2]).buffer }) };
    throw new DOMException('', 'NotFoundError');
  });
  const pasta = { kind: 'directory', getFileHandle };
  const incompleta = {
    kind: 'directory',
    getFileHandle: async () => {
      throw new DOMException('', 'NotFoundError');
    },
  };
  const removeEntry = vi.fn(async () => {});
  const raiz = {
    entries: async function* () {
      yield [id, pasta];
      yield ['incompleta', incompleta];
    },
    getDirectoryHandle: async () => pasta,
    removeEntry,
  };
  vi.stubGlobal('navigator', {
    storage: { getDirectory: async () => ({ getDirectoryHandle: async () => raiz }) },
    locks: { request: async (_: string, fn: () => Promise<unknown>) => fn() },
  });
  expect(await listarRegioes()).toEqual([regiao]);
  expect((await lerTileOffline(id, { z: 0, x: 0, y: 0 })).byteLength).toBe(2);
  expect((await lerTileOffline(id, { z: 1, x: 0, y: 0 })).byteLength).toBe(0);
  ativarRegiao(id);
  expect(regiaoAtivaId()).toBe(id);
  ativarRegiao('');
  expect(regiaoAtivaId()).toBe('');
  await removerRegiao(id);
  expect(removeEntry).toHaveBeenCalledWith(id, { recursive: true });
});

test('cancelamento e gravação de manifesto somente após todos os tiles', async () => {
  const { PMTiles, TileType } = await import('pmtiles');
  const { baixarRegiao } = await import('./offline');
  const header = vi.spyOn(PMTiles.prototype, 'getHeader').mockResolvedValue({
    tileType: TileType.Mvt,
    minZoom: 0,
    maxZoom: 15,
    minLon: -180,
    maxLon: 180,
    minLat: -85,
    maxLat: 85,
  } as import('pmtiles').Header);
  const metadata = vi
    .spyOn(PMTiles.prototype, 'getMetadata')
    .mockResolvedValue({ vector_layers: [{ id: 'roads' }, { id: 'water' }] });
  const tile = vi
    .spyOn(PMTiles.prototype, 'getZxy')
    .mockResolvedValue({ data: new Uint8Array([1, 2]).buffer });
  const arquivos = new Map<string, unknown>();
  const dir = {
    getFileHandle: async (nome: string) => ({
      createWritable: async () => ({
        write: async (dados: unknown) => {
          arquivos.set(nome, dados);
        },
        close: async () => {},
        abort: async () => {},
      }),
    }),
  };
  const removeEntry = vi.fn(async () => {
    arquivos.clear();
  });
  const raiz = {
    entries: async function* () {
      yield* [];
    },
    getDirectoryHandle: async () => dir,
    removeEntry,
  };
  vi.stubGlobal('navigator', {
    storage: {
      getDirectory: async () => ({ getDirectoryHandle: async () => raiz }),
      estimate: async () => ({ quota: 100000000, usage: 0 }),
    },
    locks: { request: async (_: string, fn: () => Promise<unknown>) => fn() },
  });
  const limites = areaRegional({ latitude: 1, longitude: 2 }, 1);
  const fonte = new File(['teste'], 'ficticio.pmtiles');
  const ctrl = new AbortController();
  try {
    await expect(
      baixarRegiao({
        nome: 'Teste',
        limites,
        zoom: 12,
        fonte,
        sinal: ctrl.signal,
        progresso: () => ctrl.abort(),
      }),
    ).rejects.toThrow();
    expect(removeEntry).toHaveBeenCalledTimes(1);
    expect(arquivos.size).toBe(0);
    const r = await baixarRegiao({
      nome: 'Teste',
      limites,
      zoom: 12,
      fonte,
      sinal: new AbortController().signal,
      progresso: () => {},
    });
    expect(arquivos.size).toBe(r.tiles + 1);
    expect(JSON.parse(arquivos.get('regiao.json') as string).id).toBe(r.id);
    expect(Array.from(arquivos.keys()).at(-1)).toBe('regiao.json');
  } finally {
    header.mockRestore();
    metadata.mockRestore();
    tile.mockRestore();
  }
});

test('rejeita respostas 206 truncadas e faixas trocadas', async () => {
  const fetch = vi.fn(async () => new Response('a', { status: 206 }));
  vi.stubGlobal('fetch', fetch);
  const fonte = fonteRemota(
    'https://build.protomaps.com/20261011.pmtiles',
    new AbortController().signal,
  );
  await expect(fonte.getBytes(0, 2)).rejects.toThrow(/incompleta/);
  fetch.mockResolvedValueOnce(
    new Response('ab', { status: 206, headers: { 'Content-Range': 'bytes 2-3/200' } }),
  );
  await expect(fonte.getBytes(0, 2)).rejects.toThrow(/faixa diferente/);
});
test('diagnostica região incompleta e tamanho divergente sem fazer requisição externa', async () => {
  const limites = areaRegional({ latitude: 1, longitude: 2 }, 1);
  const tiles = enumerarTiles(limites, 12);
  const arquivos = new Map(tiles.map((t) => [t.z + '-' + t.x + '-' + t.y + '.pbf', 3]));
  const getFileHandle = vi.fn(async (nome: string) => {
    if (!arquivos.has(nome)) throw new DOMException('', 'NotFoundError');
    return { getFile: async () => ({ size: arquivos.get(nome) }) };
  });
  vi.stubGlobal('navigator', {
    storage: {
      getDirectory: async () => ({
        getDirectoryHandle: async () => ({ getDirectoryHandle: async () => ({ getFileHandle }) }),
      }),
    },
  });
  const regiao = {
    versao: 1 as const,
    id: '12345678-1234-4123-8123-123456789abc',
    nome: 'Ficticia',
    limites,
    zoom: 12,
    bytes: tiles.length * 3,
    tiles: tiles.length,
    data: '2026-12-18',
    arquivo: 'teste.pmtiles',
  };
  expect(await verificarRegiao(regiao)).toBe(true);
  expect(await verificarRegiao({ ...regiao, bytes: regiao.bytes + 1 })).toBe(false);
  arquivos.delete('0-0-0.pbf');
  expect(await verificarRegiao(regiao)).toBe(false);
});
