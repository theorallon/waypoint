import { test } from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const codigo = readFileSync('dist/sw.js', 'utf8');
// Simulador restrito das APIs do worker; não substitui um navegador físico.
function ambiente({ falhar = false } = {}) {
  let falharAgora = falhar;
  const eventos = new Map();
  const armazenados = new Map([
    ['outro-app', new Map()],
    ['waypoint-shell-antigo', new Map()],
  ]);
  const origem = 'http://localhost:5173';
  const chave = (req) =>
    typeof req === 'string' ? new URL(req, origem).pathname : new URL(req.url, origem).pathname;
  const caches = {
    keys: async () => [...armazenados.keys()],
    delete: async (n) => armazenados.delete(n),
    async open(n) {
      if (!armazenados.has(n)) armazenados.set(n, new Map());
      const mapa = armazenados.get(n);
      return {
        async addAll(reqs) {
          if (falharAgora) throw Error('rede interrompida');
          const preparados = reqs.map((req) => {
            const p = chave(req);
            assert.ok(existsSync('dist' + p), p + ' deve existir no build');
            const corpo = readFileSync('dist' + p);
            assert.equal(
              req.integrity,
              'sha256-' + createHash('sha256').update(corpo).digest('base64'),
            );
            return [p, corpo];
          });
          preparados.forEach(([p, body]) => mapa.set(p, body));
        },
        match: async (req) => mapa.get(chave(req)),
      };
    },
  };
  let reivindicou = false;
  const self = {
    location: { origin: origem },
    clients: {
      claim: async () => {
        reivindicou = true;
      },
    },
    addEventListener: (n, fn) => eventos.set(n, fn),
  };
  class RequestLocal {
    constructor(url, opcoes) {
      this.url = new URL(url, origem).href;
      this.integrity = opcoes.integrity;
    }
  }
  runInNewContext(codigo, {
    self,
    caches,
    URL,
    Request: RequestLocal,
    fetch: async () => {
      throw Error('offline');
    },
  });
  async function disparar(n, extras = {}) {
    let pendente;
    eventos.get(n)({
      ...extras,
      waitUntil: (p) => {
        pendente = p;
      },
      respondWith: (p) => {
        pendente = p;
      },
    });
    return await pendente;
  }
  const request = (path, mode = 'navigate', extra = {}) => ({
    url: new URL(path, origem).href,
    mode,
    method: 'GET',
    headers: new Headers(),
    ...extra,
  });
  return {
    armazenados,
    request,
    disparar,
    reivindicou: () => reivindicou,
    falhar: (v) => {
      falharAgora = v;
    },
  };
}
test('build completo: shell cacheado e navegação offline, sem cache remoto', async () => {
  const a = ambiente();
  await a.disparar('install');
  await a.disparar('activate');
  assert.equal(a.reivindicou(), true);
  assert.ok(a.armazenados.has('outro-app'));
  assert.ok(!a.armazenados.has('waypoint-shell-antigo'));
  const cache = [...a.armazenados].find(([n]) => n.startsWith('waypoint-shell-'))[1];
  for (const path of [
    '/index.html',
    '/manifest.webmanifest',
    '/icones/waypoint-192.png',
    '/icones/waypoint-512.png',
  ])
    assert.ok(cache.has(path), path);
  assert.ok([...cache.keys()].some((k) => k.includes('maplibre-gl-worker')));
  for (const rota of ['/', '/missoes', '/calendario', '/locais', '/ajustes']) {
    assert.deepEqual(
      await a.disparar('fetch', { request: a.request(rota) }),
      cache.get('/index.html'),
    );
  }
  const asset = [...cache.keys()].find((k) => k.endsWith('.js'));
  assert.deepEqual(
    await a.disparar('fetch', { request: a.request(asset, 'cors') }),
    cache.get(asset),
  );
  assert.equal(
    await a.disparar('fetch', { request: a.request('https://example.org/tiles/1', 'cors') }),
    undefined,
  );
  assert.equal(
    await a.disparar('fetch', {
      request: a.request(asset, 'cors', { headers: new Headers({ range: 'bytes=0-7' }) }),
    }),
    undefined,
  );
  assert.equal(
    await a.disparar('fetch', { request: a.request(asset, 'cors', { method: 'POST' }) }),
    undefined,
  );
  let ok;
  await a.disparar('message', {
    data: 'VERIFICAR_CACHE',
    ports: [
      {
        postMessage: (v) => {
          ok = v;
        },
      },
    ],
  });
  assert.equal(ok, true);
  cache.delete('/index.html');
  await a.disparar('message', {
    data: 'VERIFICAR_CACHE',
    ports: [
      {
        postMessage: (v) => {
          ok = v;
        },
      },
    ],
  });
  assert.equal(ok, false);
});
test('instalação interrompida não ativa nova versão nem apaga cache anterior', async () => {
  const a = ambiente({ falhar: true });
  await assert.rejects(a.disparar('install'), /rede interrompida/);
  assert.equal(a.reivindicou(), false);
  assert.deepEqual([...a.armazenados.keys()], ['outro-app', 'waypoint-shell-antigo']);
});

test('recupera cache incompleto sem apagar outros arquivos ou aceitar versão diferente', async () => {
  const a = ambiente();
  await a.disparar('install');
  const cache = [...a.armazenados].find(
    ([n]) => n.startsWith('waypoint-shell-') && n !== 'waypoint-shell-antigo',
  )[1];
  cache.delete('/index.html');
  const outros = cache.size;
  let ok;
  const mensagem = {
    data: 'REPARAR_CACHE',
    ports: [
      {
        postMessage: (v) => {
          ok = v;
        },
      },
    ],
  };
  a.falhar(true);
  await a.disparar('message', mensagem);
  assert.equal(ok, false);
  assert.equal(cache.size, outros);
  a.falhar(false);
  await a.disparar('message', mensagem);
  assert.equal(ok, true);
  assert.deepEqual(cache.get('/index.html'), cache.get('/404.html'));
  assert.ok(existsSync('dist/.nojekyll'));
  assert.equal(await a.disparar('fetch', { request: a.request('/outro-projeto/') }), undefined);
  assert.equal(
    await a.disparar('fetch', { request: a.request('/missoes/') }),
    cache.get('/index.html'),
  );
});
