// Service worker minimal untuk installability PWA.
// Chat butuh jaringan + sesi login, jadi tidak ada cache offline
// (di luar lingkup v1). Request diteruskan ke jaringan apa adanya.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Sengaja passthrough: tidak mencegat request.
});
