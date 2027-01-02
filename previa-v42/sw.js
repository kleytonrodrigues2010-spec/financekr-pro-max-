// FINANCEKR PRO — atualização forçada (2026-12-13)
// Problema anterior: cache-first também para o index.html, com o nome do
// cache nunca mudando (v2). O iPhone abria a versão antiga primeiro e a
// nova só aparecia numa abertura seguinte — parecia que "não modificou".
// Agora: navegação/HTML é NETWORK-FIRST (versão nova na hora, cache só
// como reserva offline); arquivos com hash no nome (assets/*) seguem
// cache-first, porque o nome muda a cada publicação.
const CACHE = 'financekr-max-v66.15-20270102-visao-mes-temas-reais-minha-capa-cabecalho-compacto-capas-premium-busca-global-atualizar-qrpix-imagens-import-posso-comprar-menu-categorias-importar-exportar-centralizado-checkup-radio-menu-compacto-barras-padronizadas-tema-neon-cidade-neon-dourado-barra-neon-kit-planejamento-scanner-reforcado-limpeza-temas-unificados'
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // v56: cada arquivo entra no cache por conta própria — se UM faltar
      // (ex.: o PNG do ícone, que não sobe no push da prévia e dá 404),
      // a instalação do SW não morre inteira como acontecia com o addAll.
      .then((c) => Promise.allSettled(['./manifest.webmanifest', './icons/icon-192.png', './icon.svg'].map((u) => c.add(u))))
      .then(() => self.skipWaiting()),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  const isNavigation = event.request.mode === 'navigate'
    || url.pathname.endsWith('/')
    || url.pathname.endsWith('.html')
  if (isNavigation) {
    // Network-first: sempre tenta a versão publicada mais nova.
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put('./', copy))
          }
          return res
        })
        .catch(() => caches.match('./')),
    )
    return
  }
  // Assets com hash e ícones: cache-first (o nome muda quando o conteúdo muda).
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(event.request, copy)) }
        return res
      }).catch(() => cached)
      return cached || network
    }),
  )
})
