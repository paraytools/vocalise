/* Vocalise — service worker
   Réseau d'abord pour les fichiers de l'app : en ligne, on a toujours la dernière version
   mise sur le serveur ; hors ligne, on sert la copie en cache.
   SHELL doit lister tous les fichiers de l'app (vérifié par tests/shell.test.js). */
const CACHE = 'vocalise';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'css/base.css', 'css/views.css', 'css/exercise.css', 'css/overlays.css',
  'js/main.js', 'js/version.js', 'js/install.js', 'js/util.js', 'js/store.js', 'js/notes.js', 'js/stage.js', 'js/update.js',
  'js/audio/engine.js', 'js/audio/mic.js', 'js/audio/input.js', 'js/audio/pitch.js', 'js/audio/grade.js', 'js/audio/octave.js', 'js/audio/synth.js',
  'js/data/music.js', 'js/data/exercises.js', 'js/data/songs.js', 'js/data/tips.js', 'js/data/usersongs.js',
  'js/exercises/pitch.js', 'js/exercises/warmup.js', 'js/exercises/song.js', 'js/exercises/range.js',
  'js/ui/dom.js', 'js/ui/icons.js', 'js/ui/result.js', 'js/ui/roll.js', 'js/ui/theme.js',
  'js/views/home.js', 'js/views/editor.js', 'js/views/lists.js', 'js/views/progress.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (u.search.includes('v=')) return; // vérification de version : toujours le réseau
    e.respondWith(
      fetch(r, { cache: 'no-cache' })
        .then((res) => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then((x) => x.put(r, c)); } return res; })
        .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('index.html'))),
    );
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { const c = res.clone(); caches.open(CACHE).then((x) => x.put(r, c)); return res; })));
  }
});
