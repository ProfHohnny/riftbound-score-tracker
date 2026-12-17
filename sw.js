/* Placar Riftbound — cache offline da máquina hextech */
const CACHE = "riftbound-placar-v6-a35-fragmentos";
const ARQUIVOS = [
  "./", "./index.html", "./icon.svg", "./manifest.webmanifest",
  "./assets/hextech.css", "./assets/hextech-fx.js",
  "./assets/moldura-placas.svg", "./assets/nucleo-cristal.svg", "./assets/cristal-alado.svg",
  "./assets/viga-central.svg", "./assets/textura-fundo.svg",
  "./assets/placa-nome.svg", "./assets/raios-dourados.svg",
  "./assets/emblema-alado.svg",
  "./assets/fragmento-cristal-1.svg", "./assets/fragmento-cristal-2.svg",
  "./assets/fragmento-cristal-3.svg", "./assets/fragmento-cristal-4.svg",
  "./assets/fragmento-cristal-5.svg", "./assets/fragmento-cristal-6.svg"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const rede = fetch(e.request)
        .then((res) => {
          if (res.ok && new URL(e.request.url).origin === location.origin) {
            const copia = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copia));
          }
          return res;
        })
        .catch(() => hit);
      return hit || rede;
    })
  );
});
