// Versi tiga angka. Angka pertama: perubahan besar. Kedua: penambahan atau perbaikan kecil. Ketiga: bug atau perubahan sangat kecil.
// Tampilan versi di aplikasi dibaca dari baris ini, jadi naikkan angkanya setiap kali file aplikasi berubah.
/* ==================================================================
   VERSI DAN DAFTAR FILE OFFLINE
   ================================================================== */
const VERSION = "acedyra-v5.1.2";

const SHELL = [
  "./",
  "./index.html",
  "./sw.js",
  "./manifest.webmanifest",
  "./favicon.ico",
  "./css/styles.css",
  "./css/themes.css",
  "./js/boot.js",
  "./js/content.js",
  "./js/app.js",
  "./icons/icon.svg",
  "./icons/icon-96.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon-monochrome-512.png",
  "./icons/favicon-16.png",
  "./icons/favicon-32.png",
  "./icons/apple-touch-icon.png",
  "./fonts/bricolage-grotesque-latin-wght-normal.woff2",
  "./fonts/figtree-latin-wght-normal.woff2",
  "./fonts/patrick-hand-latin-400-normal.woff2",
  "./fonts/press-start-2p-latin-400-normal.woff2",
  "./fonts/vt323-latin-400-normal.woff2",
  "./fonts/bangers-latin-400-normal.woff2",
  "./fonts/outfit-latin-400-normal.woff2",
  "./fonts/dm-serif-display-latin-400-normal.woff2",
  "./fonts/unbounded-latin-wght-normal.woff2",
];

// Satu file yang gagal diunduh tidak boleh membatalkan pemasangan service worker.
// Kemajuan unduhan dikirim ke halaman supaya menu Update aplikasi bisa menampilkan progres.
const tell = (msg) =>
  self.clients
    .matchAll({ includeUncontrolled: true, type: "window" })
    .then((list) => list.forEach((c) => c.postMessage(msg)));

/* ==================================================================
   PEMASANGAN DAN AKTIVASI
   ================================================================== */
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      let done = 0;
      for (const url of SHELL) {
        try {
          await cache.add(new Request(url, { cache: "reload" }));
        } catch {}
        done++;
        tell({ type: "sw-progress", done, total: SHELL.length });
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/* ==================================================================
   CACHE DAN MODE OFFLINE
   ================================================================== */
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  // API server dan pengecekan versi tidak boleh lewat cache
  if (url.pathname.includes("/api/") || url.searchParams.has("nocache")) return;

  // Halaman: coba online dulu supaya selalu versi terbaru, lalu cadangan dari cache.
  if (request.mode === "navigate") {
    // Hanya halaman utama yang diurus di sini. Halaman lain lewat jaringan biasa,
    // supaya tidak menimpa salinan offline halaman utama.
    if (!url.pathname.endsWith("/") && !url.pathname.endsWith("/index.html"))
      return;
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html")),
    );
    return;
  }

  // File lain (ikon, font): pakai cache, perbarui diam-diam di belakang.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});

// ---------- pengingat ----------
// Mengetuk notifikasi membuka (atau memunculkan) aplikasi.
/* ==================================================================
   PENGINGAT DAN NOTIFIKASI
   ================================================================== */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (const client of list) if ("focus" in client) return client.focus();
        return self.clients.openWindow("./");
      }),
  );
});

const idbWrap = (r) =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

function humanLeft(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const parts = [];
  if (d) parts.push(`${d} hari`);
  if (h) parts.push(`${h} jam`);
  if (m % 60 && !d) parts.push(`${m % 60} menit`);
  return parts.join(" ");
}

// Dipanggil browser secara berkala (Chrome Android, aplikasi terpasang). Waktunya diatur browser, bukan tepat menit.
async function runReminders() {
  const db = await idbWrap(indexedDB.open("countdown-calendar"));
  try {
    const events = await idbWrap(
      db.transaction("events").objectStore("events").getAll(),
    );
    const now = Date.now();
    for (const e of events) {
      const t = new Date(e.date).getTime();
      if (e.deletedAt || !(t > now) || !e.reminders || !e.reminders.length)
        continue;
      const fired = { ...(e.fired || {}) };
      const due = e.reminders.filter((m) => t - m * 60000 <= now && !fired[m]);
      if (!due.length) continue;
      due.forEach((m) => (fired[m] = now));
      await idbWrap(
        db
          .transaction("events", "readwrite")
          .objectStore("events")
          .put({ ...e, fired }),
      );
      await self.registration.showNotification(e.title, {
        body: `${humanLeft(t - now)} lagi`,
        icon: "icons/icon-192.png",
        badge: "icons/icon-monochrome-512.png",
        tag: `acedyra-${e.id}`,
        lang: "id",
      });
    }
  } finally {
    db.close();
  }
}

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "acedyra-reminders")
    event.waitUntil(runReminders().catch(() => {}));
});

// ---------- notifikasi dari server (Web Push) ----------
self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(d.title || "Acedyra", {
      body: d.body || "",
      icon: "icons/icon-192.png",
      badge: "icons/icon-monochrome-512.png",
      tag: d.tag || "acedyra-push",
      lang: "id",
      data: { url: "./" },
    }),
  );
});
