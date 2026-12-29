// Service Worker — Three Nights at Chez Moi IRL
// v3 — site 1.0.3 : les anciennes copies (photos comprises) sont effacées chez les joueurs,
//      et les sons gardés en mémoire marchent aussi sur Safari / iPhone.
// À CHAQUE MISE À JOUR DU SITE : augmenter ces deux numéros
// (et le ?v=… des balises <script> et <link> dans les pages .html).
const CACHE   = 'fnaf-irl-v3';
const VERSION = '?v=103';

// Pages et assets à pré-cacher à l'installation
const PRECACHE_PAGES = [
  'index.html',
  'game.html',
  'game2.html',
  'game3.html',
  'game-nightmare.html',
  'custom-night.html',
  'bonus.html',
  'minigame.html',
  'manifest.json',
];

const PRECACHE_ASSETS = [
  // CSS
  'css/global.css' + VERSION,
  'css/loader.css' + VERSION,
  'css/menu.css' + VERSION,
  'css/game.css' + VERSION,
  'css/game2.css' + VERSION,
  'css/game3.css' + VERSION,
  'css/game-nightmare.css' + VERSION,
  'css/custom-night.css' + VERSION,
  'css/pause.css' + VERSION,
  'css/bonus.css' + VERSION,
  // JS
  'js/save.js' + VERSION,
  'js/volumes.js' + VERSION,
  'js/pause.js' + VERSION,
  'js/achievements.js' + VERSION,
  'js/loader.js' + VERSION,
  'js/menu.js' + VERSION,
  'js/options.js' + VERSION,
  'js/gamepad.js' + VERSION,
  'js/gamepad-overlay.js' + VERSION,
  'js/game.js' + VERSION,
  'js/game2.js' + VERSION,
  'js/game3.js' + VERSION,
  'js/game-nightmare.js' + VERSION,
  'js/custom-night.js' + VERSION,
  'js/bonus.js' + VERSION,
  // Icônes
  'assets/icons/icon-32.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/logo-menu.png',
  'assets/icons/night-1.png',
  'assets/icons/night-2.png',
  'assets/icons/night-3.png',
  'assets/icons/nightmare.png',
  'assets/icons/custom-night.png',
  // Audio principal
  'assets/audio/menu.mp3',
  'assets/audio/bonus.mp3',
  'assets/audio/merci.m4a',
  'assets/audio/dead.mp3',
];

// Installation : pré-cacher pages + assets essentiels (une erreur isolée n'arrête pas le reste)
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all([...PRECACHE_PAGES, ...PRECACHE_ASSETS].map(url =>
        cache.add(new Request(url, { cache: 'reload' })).catch(() => console.warn('SW: skip', url))
      )))
      .then(() => self.skipWaiting())
  );
});

// Activation : supprimer les anciens caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function garder(requete, reponse) {
  if (reponse && reponse.status === 200) {
    const copie = reponse.clone();
    caches.open(CACHE).then(c => c.put(requete.url, copie)).catch(() => {});
  }
  return reponse;
}

// Safari demande les sons et vidéos par morceaux (en-tête Range) et refuse une réponse entière.
async function morceau(reponse, plage) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(plage);
  if (!m || (!m[1] && !m[2])) return reponse;
  const tout  = await reponse.arrayBuffer();
  const debut = m[1] ? Number(m[1]) : Math.max(0, tout.byteLength - Number(m[2]));
  const fin   = m[1] && m[2] ? Math.min(Number(m[2]), tout.byteLength - 1) : tout.byteLength - 1;
  if (debut > fin) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${tout.byteLength}` } });
  return new Response(tout.slice(debut, fin + 1), {
    status: 206, statusText: 'Partial Content',
    headers: {
      'Content-Type':   reponse.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range':  `bytes ${debut}-${fin}/${tout.byteLength}`,
      'Content-Length': String(fin - debut + 1),
      'Accept-Ranges':  'bytes',
    },
  });
}

// Fetch : stratégie mixte
// - HTML → network-first (toujours à jour si en ligne)
// - Images & Audio → cache-first (économie de bande passante)
// - JS & CSS → cache-first avec mise à jour en arrière-plan
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);

  // Ignorer les requêtes non-GET et les sites extérieurs (sauf les polices Google)
  if (req.method !== 'GET') return;
  const police = url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com';
  if (url.origin !== self.location.origin && !police) return;

  if (req.destination === 'document') {
    e.respondWith(
      fetch(req).then(res => garder(req, res))
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
  } else if (police || ['image', 'audio', 'video', 'font'].includes(req.destination)) {
    e.respondWith(
      caches.match(req.url).then(cached => {
        const plage = req.headers.get('range');
        if (cached) return plage ? morceau(cached, plage) : cached;
        return fetch(req).then(res => garder(req, res));
      })
    );
  } else {
    e.respondWith(
      caches.match(req.url).then(cached => {
        const reseau = fetch(req).then(res => garder(req, res));
        if (!cached) return reseau;
        reseau.catch(() => {});
        return cached;
      })
    );
  }
});
