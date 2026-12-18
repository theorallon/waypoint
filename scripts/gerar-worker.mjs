import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const diretorio = 'dist';
// Fallback para hospedagem estática na raiz, sem servidor de aplicação.
writeFileSync(join(diretorio, '404.html'), readFileSync(join(diretorio, 'index.html')));
writeFileSync(join(diretorio, '.nojekyll'), '');
function listar(pasta) {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = join(pasta, item.name);
    return item.isDirectory() ? listar(caminho) : [caminho];
  });
}
const arquivos = listar(diretorio)
  .filter((p) => !p.endsWith('sw.js') && !p.endsWith('.map') && !p.endsWith('.nojekyll'))
  .sort();
const hash = createHash('sha256');
hash.update(readFileSync(new URL(import.meta.url)));
for (const arquivo of arquivos) {
  hash.update(relative(diretorio, arquivo).replaceAll('\\', '/'));
  hash.update(readFileSync(arquivo));
}
const urls = arquivos.map((p) => '/' + relative(diretorio, p).replaceAll('\\', '/'));
const integridades = Object.fromEntries(
  arquivos.map((p, i) => [
    urls[i],
    'sha256-' + createHash('sha256').update(readFileSync(p)).digest('base64'),
  ]),
);
if (!urls.includes('/index.html')) throw Error('Build sem index.html.');
const codigo = `/* Gerado automaticamente após build. Cache apenas do pacote estático. */
const PREFIXO = 'waypoint-shell-';
const CACHE = PREFIXO + '${hash.digest('hex').slice(0, 24)}';
const ARQUIVOS = ${JSON.stringify(urls)};
const INTEGRIDADES = ${JSON.stringify(integridades)};
const permitidos = new Set(ARQUIVOS);
const rotas = new Set(['/', '/missoes', '/calendario', '/locais', '/ajustes', '/index.html']);
const carregarPacote = (cache) => cache.addAll(ARQUIVOS.map((url) => new Request(url, { cache: 'reload', credentials: 'same-origin', integrity: INTEGRIDADES[url] })));
self.addEventListener('install', (evento) => {
  evento.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await carregarPacote(cache);
    } catch (erro) {
      await caches.delete(CACHE);
      throw erro;
    }
  })());
});
self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    for (const nome of await caches.keys()) {
      if (nome.startsWith(PREFIXO) && nome !== CACHE) await caches.delete(nome);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (evento) => {
  const req = evento.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return;
  if (req.mode === 'navigate' && rotas.has(url.pathname.endsWith('/') && url.pathname !== '/' ? url.pathname.slice(0, -1) : url.pathname)) {
    evento.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match('/index.html')) || fetch(req);
    })());
  } else if (permitidos.has(url.pathname) && !url.search) {
    evento.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(req)) || fetch(req);
    })());
  }
});
self.addEventListener('message', (evento) => {
  // Verifica TODOS os arquivos; não confundir worker ativo com cache intacto.
  if (!['VERIFICAR_CACHE', 'REPARAR_CACHE'].includes(evento.data) || !evento.ports[0]) return;
  evento.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      if (evento.data === 'REPARAR_CACHE') await carregarPacote(cache);
      const respostas = await Promise.all(ARQUIVOS.map((url) => cache.match(url)));
      evento.ports[0].postMessage(respostas.every(Boolean));
    } catch {
      evento.ports[0].postMessage(false);
    }
  })());
});
`;
writeFileSync(join(diretorio, 'sw.js'), codigo);
console.log('WAYPOINT: ' + urls.length + ' arquivos do aplicativo preparados para cache offline.');
