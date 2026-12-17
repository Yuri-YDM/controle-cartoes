// sw.js — troque o número da VERSAO a cada publicação
const VERSAO = 'v1';
const CACHE = `controle-cartoes-${VERSAO}`;
const ESSENCIAIS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ESSENCIAIS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(
        chaves.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Requisições ao Supabase nunca passam pelo cache
  if (url.origin !== self.location.origin) return;

  evento.respondWith(
    fetch(request)
      .then((resposta) => {
        if (resposta && resposta.status === 200) {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copia));
        }
        return resposta;
      })
      .catch(async () => {
        const guardado = await caches.match(request);
        if (guardado) return guardado;
        if (request.mode === 'navigate') {
          const raiz = await caches.match('./index.html');
          if (raiz) return raiz;
        }
        return new Response('Sem conexão', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});