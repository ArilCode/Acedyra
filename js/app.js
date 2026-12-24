/* Acedyra: logika aplikasi. Dibaca setelah content.js dan boot.js. */

/* ==================================================================
   UTILITAS DASAR
   ================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const pad = (n) => String(n).padStart(2, "0");
const keyOf = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localInput = (d) =>
  `${keyOf(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fmtDate = (s) =>
  new Date(s).toLocaleString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const MB = 1048576;
const DAY = 864e5;
const fmtBytes = (n) =>
  n < 1024
    ? `${n} B`
    : n < MB
      ? `${Math.round(n / 1024)} KB`
      : `${(n / MB).toFixed(1).replace(".", ",")} MB`;
const fmtDur = (s) =>
  `${(Math.round(s * 10) / 10).toString().replace(".", ",")} dtk`;
const uid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now() + "-" + Math.random().toString(36).slice(2);
const hashStr = (s) => {
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

/* ==================================================================
   PENYIMPANAN (INDEXEDDB)
   ================================================================== */
let db;
const DB_NAME = "countdown-calendar"; // nama lama dipertahankan supaya data yang sudah ada tidak hilang
const openDB = () =>
  new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 2);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains("events"))
        d.createObjectStore("events", { keyPath: "id" });
      if (!d.objectStoreNames.contains("files")) d.createObjectStore("files");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
const store = (name, mode) => db.transaction(name, mode).objectStore(name);
const req = (r) =>
  new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
const dbAll = () => req(store("events", "readonly").getAll());
const dbPut = (e) => req(store("events", "readwrite").put(e));
const dbDel = (id) => req(store("events", "readwrite").delete(id));
const fileGet = (k) => req(store("files", "readonly").get(k));
const filePut = (k, v) => req(store("files", "readwrite").put(v, k));
const fileDel = (k) => req(store("files", "readwrite").delete(k));

/* ==================================================================
   PENGATURAN
   ================================================================== */
const DEFAULTS = {
  style: "glass",
  mode: "system",
  panelBlur: 22,
  bgBlur: 0,
  navStyle: "bar",
  navOrder: ["main", "cal", "add", "menu"],
  trashDays: 7,
  sound: { mode: "device", id: "lonceng" },
  push: false,
  ball: { side: "right", y: 0.62 },
};
function loadSettings() {
  let s = {};
  try {
    s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {};
  } catch {}
  const m = { ...DEFAULTS, ...s };
  if (
    !Array.isArray(m.navOrder) ||
    m.navOrder.length !== 4 ||
    !DEFAULTS.navOrder.every((x) => m.navOrder.includes(x))
  )
    m.navOrder = [...DEFAULTS.navOrder];
  if (!STYLES.some((x) => x.id === m.style)) m.style = "glass";
  return m;
}
let settings = loadSettings();
function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}
const clockText = () =>
  new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

/* Memasang gaya, mode, blur, dan warna bar status browser. */
function applyTheme() {
  const root = document.documentElement;
  const mode = resolveMode(settings.mode);
  root.dataset.style = settings.style;
  root.dataset.mode = mode;
  root.dataset.nav = settings.navStyle;
  root.style.colorScheme = mode;
  root.style.setProperty("--panel-blur", settings.panelBlur + "px");
  root.style.setProperty("--bg-blur", settings.bgBlur + "px");
  const st = STYLES.find((s) => s.id === settings.style) || STYLES[0];
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", st.themeColor[mode]);
  const nav = $("#nav");
  if (nav) nav.dataset.clock = clockText();
}
// bar status mengikuti waktu: cek tiap 30 detik (mode "sesuai waktu"), dan saat tema perangkat berubah
setInterval(() => {
  const nav = $("#nav");
  if (nav) nav.dataset.clock = clockText();
  if (
    settings.mode === "time" &&
    document.documentElement.dataset.mode !== resolveMode("time")
  )
    applyTheme();
}, 30000);
if (window.matchMedia) {
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => settings.mode === "system" && applyTheme();
  mq.addEventListener
    ? mq.addEventListener("change", onChange)
    : mq.addListener && mq.addListener(onChange);
}

/* ==================================================================
   TOAST
   ================================================================== */
function toast(msg, ms = 2400, action) {
  const t = $("#toast");
  $("#toastMsg").textContent = msg;
  const b = $("#toastAct");
  b.hidden = !action;
  if (action) {
    b.textContent = action.label;
    b.onclick = () => {
      t.classList.remove("show", "act");
      action.fn();
    };
  }
  t.classList.toggle("act", !!action);
  t.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove("show", "act"), ms);
}

function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ==================================================================
   MEDIA: FOTO, GIF, VIDEO (ACARA DAN LATAR BELAKANG)
   ================================================================== */
const bad = (msg, extra) =>
  Object.assign(new Error(msg), { user: true }, extra);

// Mengenali jenis file dari isinya, bukan dari nama atau Content-Type yang kadang salah.
async function sniff(blob) {
  const b = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
  const s = (i, n) => String.fromCharCode(...b.slice(i, i + n));
  if (s(0, 4) === "GIF8") return "gif";
  if (b[0] === 0xff && b[1] === 0xd8) return "image";
  if (b[0] === 0x89 && s(1, 3) === "PNG") return "image";
  if (s(0, 4) === "RIFF" && s(8, 4) === "WEBP") return "image";
  if (s(0, 2) === "BM") return "image";
  if (s(4, 4) === "ftyp")
    return ["avif", "avis", "heic", "heix", "mif1", "msf1"].includes(s(8, 4))
      ? "image"
      : "video";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3)
    return "video";
  if (blob.type === "image/gif") return "gif";
  if (/^image\//.test(blob.type)) return "image";
  if (/^video\//.test(blob.type)) return "video";
  return null;
}

function checkDims(w, h) {
  if (Math.max(w, h) < LIMITS.minLong || Math.min(w, h) < LIMITS.minShort)
    throw bad(
      `Resolusi terlalu kecil (${w}×${h} px). Minimal ${LIMITS.minLong}×${LIMITS.minShort} px.`,
    );
}

// Membaca ukuran dan lama putar GIF langsung dari datanya.
function gifInfo(buf) {
  const v = new Uint8Array(buf);
  const w = v[6] | (v[7] << 8);
  const h = v[8] | (v[9] << 8);
  let p = 13;
  if (v[10] & 0x80) p += 3 * (1 << ((v[10] & 7) + 1));
  let dur = 0;
  while (p < v.length) {
    const b = v[p++];
    if (b === 0x21) {
      const label = v[p++];
      if (label === 0xf9) dur += (v[p + 2] | (v[p + 3] << 8) || 10) / 100;
      let size = v[p++];
      while (size) {
        p += size;
        size = v[p++];
      }
    } else if (b === 0x2c) {
      const lf = v[p + 8];
      p += 9;
      if (lf & 0x80) p += 3 * (1 << ((lf & 7) + 1));
      p++;
      let size = v[p++];
      while (size) {
        p += size;
        size = v[p++];
      }
    } else break;
  }
  return { w, h, dur };
}

async function posterOf(source, w, h, max = 800) {
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, "image/jpeg", 0.8));
}

function probeVideo(blob) {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(blob);
    v.preload = "metadata";
    v.muted = true;
    v.playsInline = true;
    let done = false;
    const finish = (fn, x) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      fn(x);
    };
    v.onerror = () =>
      finish(
        reject,
        bad(
          "Video tidak bisa diputar di browser ini. Gunakan MP4 (H.264) atau WebM.",
        ),
      );
    v.onloadedmetadata = async () => {
      // webm hasil rekaman browser sering tanpa durasi (Infinity). Lompat ke akhir supaya browser menghitungnya.
      if (!isFinite(v.duration)) {
        await new Promise((res) => {
          const t = setTimeout(res, 4000);
          v.ondurationchange = () => {
            if (isFinite(v.duration)) {
              clearTimeout(t);
              res();
            }
          };
          v.currentTime = 1e101;
        });
        v.ondurationchange = null;
        if (!isFinite(v.duration))
          return finish(
            reject,
            bad("Lama video tidak terbaca. Coba file lain."),
          );
        v.currentTime = 0;
      }
      const info = { w: v.videoWidth, h: v.videoHeight, dur: v.duration };
      const grab = async () => {
        try {
          finish(resolve, {
            ...info,
            poster: await posterOf(v, info.w, info.h),
          });
        } catch {
          finish(resolve, { ...info, poster: null });
        }
      };
      if (info.dur > LIMITS.videoSec + 0.5)
        return finish(resolve, { ...info, poster: null });
      v.onseeked = grab;
      v.currentTime = Math.min(0.1, (info.dur || 1) / 2);
      setTimeout(() => finish(resolve, { ...info, poster: null }), 4000);
    };
    setTimeout(
      () => finish(reject, bad("Video terlalu lama dibaca. Coba file lain.")),
      20000,
    );
    v.src = url;
  });
}

/* Merekam ulang 10 detik pertama video lewat kanvas. Hasil WebM tanpa suara. */
async function trimVideo(blob) {
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  const url = URL.createObjectURL(blob);
  try {
    v.src = url;
    await new Promise((ok, no) => {
      v.onloadeddata = ok;
      v.onerror = no;
      setTimeout(no, 15000);
    });
    toast("Memotong video, tunggu sekitar 10 detik…", 11000);
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * k);
    c.height = Math.round(v.videoHeight * k);
    const x = c.getContext("2d");
    const rec = new MediaRecorder(c.captureStream(30), {
      mimeType: "video/webm",
      videoBitsPerSecond: 4e6,
    });
    const parts = [];
    rec.ondataavailable = (ev) => parts.push(ev.data);
    const done = new Promise((ok) => (rec.onstop = ok));
    await v.play();
    rec.start();
    const t0 = performance.now();
    await new Promise((ok) => {
      const draw = () => {
        x.drawImage(v, 0, 0, c.width, c.height);
        if (
          v.ended ||
          v.currentTime >= LIMITS.videoSec - 0.1 ||
          performance.now() - t0 > 25000
        )
          return ok();
        requestAnimationFrame(draw);
      };
      draw();
    });
    rec.stop();
    v.pause();
    await done;
    return new Blob(parts, { type: "video/webm" });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* GIF panjang: putar bingkainya di kanvas lalu rekam 10 detik pertama. */
async function trimGif(blob) {
  const dec = new ImageDecoder({
    data: await blob.arrayBuffer(),
    type: "image/gif",
  });
  await dec.tracks.ready;
  await dec.completed;
  const c = document.createElement("canvas");
  const x = c.getContext("2d");
  let rec,
    done,
    total = 0;
  const parts = [];
  for (
    let i = 0;
    i < dec.tracks.selectedTrack.frameCount &&
    total < (LIMITS.videoSec - 0.6) * 1000;
    i++
  ) {
    const { image } = await dec.decode({ frameIndex: i });
    if (!i) {
      c.width = image.displayWidth;
      c.height = image.displayHeight;
    }
    x.drawImage(image, 0, 0);
    const ms = Math.max(20, (image.duration || 100000) / 1000);
    image.close();
    if (!rec) {
      rec = new MediaRecorder(c.captureStream(30), {
        mimeType: "video/webm",
        videoBitsPerSecond: 4e6,
      });
      rec.ondataavailable = (ev) => parts.push(ev.data);
      done = new Promise((ok) => (rec.onstop = ok));
      rec.start();
    }
    await new Promise((ok) => setTimeout(ok, ms));
    total += ms;
  }
  rec.stop();
  await done;
  dec.close();
  return new Blob(parts, { type: "video/webm" });
}

/* Memeriksa syarat lalu menyiapkan media untuk disimpan. Foto dikecilkan, GIF dan video disimpan apa adanya. */
async function processMedia(blob, maxDim = 1600) {
  const kind = await sniff(blob);
  if (!kind)
    throw bad(
      "Format tidak didukung. Pakai JPG, PNG, WebP, GIF, MP4, atau WebM.",
    );
  const orig = blob.size;
  if (kind === "image") {
    if (orig > 40 * MB)
      throw bad(`Foto terlalu besar (${fmtBytes(orig)}). Maksimal 40 MB.`);
    let bmp;
    try {
      bmp = await createImageBitmap(blob);
    } catch {
      throw bad("Foto tidak bisa dibaca. Coba JPG, PNG, atau WebP.");
    }
    checkDims(bmp.width, bmp.height);
    const k = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k);
    const h = Math.round(bmp.height * k);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, w, h);
    x.drawImage(bmp, 0, 0, w, h);
    const out = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.86));
    return {
      kind,
      blob: out,
      w,
      h,
      size: out.size,
      orig,
      origW: bmp.width,
      origH: bmp.height,
    };
  }
  if (kind === "gif") {
    const long = gifInfo(await blob.arrayBuffer()).dur > LIMITS.gifSec + 0.05;
    if (
      (long || orig > LIMITS.gifMB * MB) &&
      orig <= 60 * MB &&
      window.ImageDecoder &&
      window.MediaRecorder
    ) {
      const cut = await trimGif(blob).catch(() => null);
      if (cut && cut.size <= LIMITS.videoMB * MB) {
        toast("GIF dipotong otomatis menjadi video.", 5000);
        return processMedia(cut, maxDim);
      }
    }
    if (orig > LIMITS.gifMB * MB)
      throw bad(
        `GIF terlalu besar (${fmtBytes(orig)}). Maksimal ${LIMITS.gifMB} MB.`,
      );
    const g = gifInfo(await blob.arrayBuffer());
    checkDims(g.w, g.h);
    if (g.dur > LIMITS.gifSec + 0.05)
      throw bad(
        `GIF terlalu panjang (${fmtDur(g.dur)}). Maksimal ${LIMITS.gifSec} detik.`,
      );
    let poster = null;
    try {
      poster = await posterOf(await createImageBitmap(blob), g.w, g.h);
    } catch {}
    return {
      kind,
      blob,
      poster,
      w: g.w,
      h: g.h,
      size: orig,
      orig,
      duration: g.dur,
    };
  }
  if (orig <= 200 * MB && window.MediaRecorder) {
    const info = orig > LIMITS.videoMB * MB ? null : await probeVideo(blob);
    if (!info || info.dur > LIMITS.videoSec + 0.5) {
      const cut = await trimVideo(blob).catch(() => null);
      if (cut && cut.size <= LIMITS.videoMB * MB) {
        toast("Video dipotong otomatis (tanpa suara).", 5000);
        return processMedia(cut, maxDim);
      }
    }
  }
  if (orig > LIMITS.videoMB * MB)
    throw bad(
      `Video terlalu besar (${fmtBytes(orig)}). Maksimal ${LIMITS.videoMB} MB.`,
      { thumb: true },
    );
  const v = await probeVideo(blob);
  checkDims(v.w, v.h);
  if (v.dur > LIMITS.videoSec + 0.5)
    throw bad(
      `Video terlalu panjang (${fmtDur(v.dur)}). Maksimal ${LIMITS.videoSec} detik.`,
      { thumb: true },
    );
  return {
    kind,
    blob,
    poster: v.poster,
    w: v.w,
    h: v.h,
    size: orig,
    orig,
    duration: v.dur,
  };
}

function describeMedia(m) {
  if (!m) return "";
  const name = { image: "Foto", gif: "GIF", video: "Video" }[m.kind] || "Media";
  if (!m.w)
    return `${name} · ${fmtBytes(m.size || (m.blob && m.blob.size) || 0)}`;
  let t = `${name} ${m.w}×${m.h} px · ${fmtBytes(m.size)}`;
  if (m.duration) t += ` · ${fmtDur(m.duration)}`;
  if (m.orig && m.orig !== m.size)
    t += ` (asli ${fmtBytes(m.orig)}${m.origW && m.origW !== m.w ? `, ${m.origW}×${m.origH}` : ""})`;
  return t + ". Tersimpan di perangkat, tetap tampil saat offline.";
}

/* Mengunduh media dari link supaya tersimpan offline. Bila situs asal tidak mengizinkan, coba lewat proxy gambar publik. */
async function fetchRemote(url, mode = "auto") {
  url = url.trim();
  if (!/^https?:\/\//i.test(url))
    throw bad("Link harus diawali http:// atau https://");
  if (navigator.onLine === false)
    throw bad("Kamu sedang offline. Link perlu internet untuk diunduh.");
  const maxBytes = LIMITS.videoMB * MB + MB;
  const grab = async (u, opts = {}) => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 40000);
    try {
      return await fetch(u, {
        credentials: "omit",
        signal: ctl.signal,
        ...opts,
      });
    } finally {
      clearTimeout(timer);
    }
  };
  const readBlob = async (res) => {
    const len = +res.headers.get("content-length");
    if (len > maxBytes)
      throw bad(`File di link terlalu besar (${fmtBytes(len)}).`);
    const blob = await res.blob();
    if (blob.size > maxBytes)
      throw bad(`File di link terlalu besar (${fmtBytes(blob.size)}).`);
    return blob;
  };
  // 1. server Acedyra (api/media): paham YouTube, X, TikTok, Instagram, Facebook, Reddit, Pinterest, Google, dan halaman biasa
  let serverMsg = "";
  try {
    const res = await grab(
      `api/media?mode=${mode}&url=${encodeURIComponent(url)}`,
    );
    if (res.ok) {
      const note = decodeURIComponent(res.headers.get("x-acedyra-note") || "");
      return { blob: await readBlob(res), note };
    }
    if (res.status !== 404) {
      const j = await res.json().catch(() => null);
      serverMsg = (j && j.error) || "";
    }
  } catch (e) {
    if (e.user) throw e;
  }
  if (mode === "image")
    throw bad(serverMsg || "Gambar sampul tidak bisa diambil dari link ini.");
  // 2. langsung dari browser, lalu 3. lewat proxy gambar publik
  const isVideo = /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url);
  const tries = [url];
  if (!isVideo)
    tries.push(
      `https://wsrv.nl/?url=${encodeURIComponent(url)}${/\.gif(\?|#|$)/i.test(url) ? "&n=-1" : ""}`,
    );
  for (const u of tries) {
    try {
      const res = await grab(u, { mode: "cors" });
      if (res.ok) return { blob: await readBlob(res), note: "" };
    } catch (e) {
      if (e.user) throw e;
    }
  }
  throw bad(
    serverMsg ||
      (isVideo
        ? "Video dari link ini diblokir pemilik situs. Unduh videonya lalu pilih dari galeri."
        : "Link ini tidak bisa diunduh. Situsnya memblokir pengambilan otomatis atau butuh login. Unduh dulu lalu pilih dari galeri."),
  );
}

const mediaOf = (e) =>
  e.media || (e.photo ? { kind: "image", blob: e.photo } : null);

/* ==================================================================
   STATE
   ================================================================== */
let events = [], // acara aktif
  trash = [], // acara yang dihapus (sampah)
  urls = new Map(), // gambar statis (foto, GIF, poster video) per acara
  vurls = new Map(), // video per acara
  view = new Date(),
  editing = null,
  mediaDraft = null,
  draftUrl = null;
view.setDate(1);

function buildUrls(list) {
  urls.forEach((u) => URL.revokeObjectURL(u));
  vurls.forEach((u) => URL.revokeObjectURL(u));
  urls.clear();
  vurls.clear();
  for (const e of list) {
    const m = mediaOf(e);
    if (!m || !m.blob) continue;
    if (m.kind === "video") {
      vurls.set(e.id, URL.createObjectURL(m.blob));
      if (m.poster) urls.set(e.id, URL.createObjectURL(m.poster));
    } else urls.set(e.id, URL.createObjectURL(m.blob));
  }
}

async function reload() {
  const all = await dbAll();
  events = all.filter((e) => !e.deletedAt);
  trash = all.filter((e) => e.deletedAt);
  buildUrls(all);
  render();
  renderTrash();
  renderMenuRows();
  checkReminders();
}

/* ==================================================================
   TAMPILAN
   ================================================================== */
const gradIdx = (e) =>
  e.grad != null ? e.grad : hashStr(e.id) % GRADIENTS.length;
function cover(e) {
  return urls.has(e.id)
    ? `background-image:url(${urls.get(e.id)})`
    : `background-image:${gradientCSS(gradIdx(e))}`;
}
const videoTag = (e) =>
  vurls.has(e.id)
    ? `<video class="mv" src="${vurls.get(e.id)}" muted loop playsinline autoplay preload="metadata" disablepictureinpicture></video>`
    : "";

const actions = (e) => `<div class="acts">
  <button class="pri" data-act="share" data-id="${e.id}">Bagikan</button>
  <button data-act="card" data-id="${e.id}">Unduh kartu</button>
  <button data-act="edit" data-id="${e.id}">Ubah</button>
  <button data-act="del" data-id="${e.id}">Hapus</button></div>`;

function heroHTML(e) {
  const t = new Date(e.date).getTime();
  return `<article class="hero cover" style="${cover(e)}">${videoTag(e)}
    <div class="hero-shade"></div>
    <div class="hero-body" data-title="${esc(e.title)}">
      <h2>${esc(e.title)}</h2>
      <p class="hero-date">${fmtDate(e.date)}</p>
      <div class="big" data-cd="${t}" data-mode="big">
        <div><b data-u="d">0</b><span>hari</span></div>
        <div><b data-u="h">0</b><span>jam</span></div>
        <div><b data-u="m">0</b><span>menit</span></div>
        <div><b data-u="s">0</b><span>detik</span></div>
      </div>
      <div class="bar"><i data-prog data-from="${e.createdAt}" data-to="${t}"></i></div>
      ${e.note ? `<p class="note">${esc(e.note)}</p>` : ""}
      ${remHTML(e)}
      ${actions(e)}
    </div></article>`;
}

function cardHTML(e, past) {
  const t = new Date(e.date).getTime();
  return `<article class="card ${past ? "past" : ""}" data-title="${esc(e.title)}">
    <div class="cover" style="${cover(e)}">${videoTag(e)}</div>
    <div class="card-body">
      <h3>${esc(e.title)}</h3>
      <div class="d">${fmtDate(e.date)}</div>
      <div class="mini" data-cd="${t}" data-mode="mini"></div>
      ${remHTML(e)}
      ${past ? "" : `<div class="bar"><i data-prog data-from="${e.createdAt}" data-to="${t}"></i></div>`}
      ${actions(e)}
    </div></article>`;
}

function render() {
  const now = Date.now();
  const sorted = [...events].sort(
    (a, b) => new Date(a.date) - new Date(b.date),
  );
  const up = sorted.filter((e) => new Date(e.date) > now);
  const past = sorted.filter((e) => new Date(e.date) <= now).reverse();
  let html = "";
  if (!events.length) {
    html = `<div class="empty"><h2>Belum ada acara</h2><p>Tambahkan acara pertama beserta foto kenangannya.</p><button class="btn primary" data-act="new">Tambah acara</button></div>`;
  } else {
    if (up.length) html += heroHTML(up[0]);
    if (up.length > 1)
      html += `<h2 class="sec-title">Akan datang</h2><div class="grid">${up
        .slice(1)
        .map((e) => cardHTML(e, false))
        .join("")}</div>`;
    if (past.length)
      html += `<h2 class="sec-title">Sudah lewat</h2><div class="grid">${past.map((e) => cardHTML(e, true)).join("")}</div>`;
  }
  $("#main").innerHTML = html;
  observeVideos();
  renderCal();
  tick();
}

/* Video hanya diputar saat terlihat di layar, supaya hemat baterai. */
let videoObserver = null;
function observeVideos() {
  if (!("IntersectionObserver" in window)) return;
  if (!videoObserver)
    videoObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        try {
          if (en.isIntersecting) en.target.play().catch(() => {});
          else en.target.pause();
        } catch {}
      });
    });
  videoObserver.disconnect();
  $$("video.mv").forEach((v) => videoObserver.observe(v));
}
document.addEventListener("visibilitychange", () => {
  $$("video.mv, #bgLayer video").forEach((v) => {
    try {
      if (document.hidden) v.pause();
      else if (v.closest("#bgLayer") || v.getBoundingClientRect().bottom > 0)
        v.play().catch(() => {});
    } catch {}
  });
});

function renderCal() {
  const y = view.getFullYear(),
    m = view.getMonth();
  const byDay = {};
  events.forEach((e) => (byDay[keyOf(new Date(e.date))] ||= []).push(e));
  const offset = new Date(y, m, 1).getDay();
  const today = keyOf(new Date());
  let cells = "";
  for (let i = 0; i < 42; i++) {
    const d = new Date(y, m, 1 - offset + i),
      k = keyOf(d),
      list = byDay[k] || [];
    const ph = list.find((e) => urls.has(e.id));
    const style = ph
      ? `style="background-image:linear-gradient(rgba(10,14,30,.3),rgba(10,14,30,.55)),url(${urls.get(ph.id)})"`
      : "";
    cells += `<button class="day ${d.getDay() === 0 ? "sun" : d.getDay() === 5 ? "fri" : ""} ${d.getMonth() !== m ? "other" : ""} ${k === today ? "today" : ""} ${list.length ? "has" : ""} ${ph ? "photo" : ""}" data-act="day" data-date="${k}" ${style} title="${esc(list.map((e) => e.title).join(", ") || "Tambah acara")}">${d.getDate()}${list.length > 1 ? `<span class="n">${list.length}</span>` : ""}</button>`;
  }
  $("#cal").innerHTML = `<div class="cal-head">
    <div class="cal-title">${view.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</div>
    <div class="cal-nav"><button data-act="prev" aria-label="Bulan sebelumnya">‹</button><button data-act="today">Hari ini</button><button data-act="next" aria-label="Bulan berikutnya">›</button></div></div>
    <div class="dow">${["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((s) => `<span>${s}</span>`).join("")}</div>
    <div class="days">${cells}</div>`;
  const inMonth = events
    .filter((e) => {
      const d = new Date(e.date);
      return d.getFullYear() === y && d.getMonth() === m;
    })
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  $("#mlist").innerHTML = inMonth.length
    ? `<h3>Acara bulan ini</h3>` +
      inMonth
        .map((e) => {
          const d = new Date(e.date);
          return `<button data-act="edit" data-id="${e.id}"><b>${d.getDate()}</b><div><div>${esc(e.title)}</div><p>${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p></div></button>`;
        })
        .join("")
    : "";
}

/* ==================================================================
   HITUNG MUNDUR
   ================================================================== */
function tick() {
  const now = Date.now();
  document.querySelectorAll("[data-cd]").forEach((el) => {
    const diff = +el.dataset.cd - now;
    if (el.dataset.mode === "big") {
      if (diff <= 0) {
        if (!tick.busy) {
          tick.busy = true;
          render();
          tick.busy = false;
        }
        return;
      }
      const s = Math.floor(diff / 1000);
      const v = {
        d: Math.floor(s / 86400),
        h: Math.floor((s % 86400) / 3600),
        m: Math.floor((s % 3600) / 60),
        s: s % 60,
      };
      for (const k in v)
        el.querySelector(`[data-u=${k}]`).textContent =
          k === "d" ? v[k] : pad(v[k]);
    } else {
      const s = Math.floor(Math.abs(diff) / 1000);
      const d = Math.floor(s / 86400),
        h = Math.floor((s % 86400) / 3600),
        m = Math.floor((s % 3600) / 60),
        sec = s % 60;
      if (diff > 0)
        el.textContent =
          d > 0 ? `${d} hari ${h} jam` : `${h} jam ${m} mnt ${sec} dtk`;
      else
        el.textContent =
          d > 0
            ? `Lewat ${d} hari lalu`
            : h > 0
              ? `Lewat ${h} jam lalu`
              : "Baru saja lewat";
    }
  });
  document.querySelectorAll("[data-prog]").forEach((el) => {
    const a = +el.dataset.from,
      b = +el.dataset.to;
    el.style.width =
      Math.max(2, Math.min(100, ((now - a) / (b - a)) * 100)) + "%";
  });
}

/* ==================================================================
   FORM TAMBAH DAN UBAH ACARA
   ================================================================== */
const dlg = $("#dlg");
$("#mediaLimits").textContent = "Syarat unggah: " + LIMITS_TEXT;

function setPreview() {
  const box = $("#fPrev");
  if (draftUrl) URL.revokeObjectURL(draftUrl);
  draftUrl = null;
  box.innerHTML = "";
  box.style.backgroundImage = "";
  if (!mediaDraft) {
    $("#mediaInfo").textContent =
      "Belum ada media. Acara akan memakai warna gradien.";
    return;
  }
  draftUrl = URL.createObjectURL(mediaDraft.blob);
  if (mediaDraft.kind === "video") {
    const v = document.createElement("video");
    v.src = draftUrl;
    v.muted = true;
    v.loop = true;
    v.autoplay = true;
    v.playsInline = true;
    box.append(v);
    try {
      v.play().catch(() => {});
    } catch {}
  } else box.style.backgroundImage = `url(${draftUrl})`;
  $("#mediaInfo").textContent = describeMedia(mediaDraft);
}

function openForm(e, dateKey) {
  editing = e || null;
  $("#fTitle").textContent = e ? "Ubah acara" : "Tambah acara";
  $("#fName").value = e ? e.title : "";
  $("#fNote").value = e ? e.note || "" : "";
  if (e) $("#fDate").value = e.date;
  else if (dateKey) $("#fDate").value = dateKey + "T09:00";
  else {
    const d = new Date(Date.now() + DAY);
    d.setHours(9, 0, 0, 0);
    $("#fDate").value = localInput(d);
  }
  mediaDraft = e ? mediaOf(e) : null;
  $("#fLink").value = mediaDraft && mediaDraft.src ? mediaDraft.src : "";
  $("#fFile").value = "";
  setPreview();
  remDraft = new Set(e && e.reminders ? e.reminders : []);
  $("#remNum").value = "";
  renderChips();
  updateRemStatus();
  dlg.showModal();
  $("#fName").focus();
}

const unwrap = (r) => (r && r.blob ? r : { blob: r, note: "" });
// Mengambil lalu memeriksa media. Video dari link yang terlalu besar atau panjang diganti gambar sampulnya.
async function prepareMedia(getter, src, maxDim) {
  let got = unwrap(await getter());
  try {
    return { m: await processMedia(got.blob, maxDim), note: got.note || "" };
  } catch (err) {
    if (!(err.thumb && src)) throw err;
    got = unwrap(await fetchRemote(src, "image"));
    const m = await processMedia(got.blob, maxDim);
    return {
      m,
      note:
        (got.note ? got.note + " " : "") +
        "Videonya terlalu besar atau panjang, jadi dipakai gambar sampulnya.",
    };
  }
}

async function useMedia(getter, src) {
  $("#mediaInfo").textContent = "Memproses…";
  try {
    const { m, note } = await prepareMedia(getter, src, 1600);
    if (src) m.src = src;
    mediaDraft = m;
    setPreview();
    if (note) $("#mediaInfo").textContent += " " + note;
    toast(note || "Media siap disimpan.", note ? 6500 : 2400);
  } catch (err) {
    const msg =
      err && err.user
        ? err.message
        : "Media tidak bisa dibaca. Coba file lain.";
    setPreview();
    $("#mediaInfo").textContent = msg;
    toast(msg, 5500);
  }
}
$("#fFile").addEventListener("change", async (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  await useMedia(() => f);
  ev.target.value = "";
});
$("#fLinkGo").onclick = async () => {
  const url = $("#fLink").value.trim();
  if (!url) return toast("Tempel link foto, GIF, atau video dulu.");
  $("#fLinkGo").disabled = true;
  await useMedia(() => fetchRemote(url), url);
  $("#fLinkGo").disabled = false;
};
$("#fLink").addEventListener("keydown", (ev) => {
  if (ev.key === "Enter") {
    ev.preventDefault();
    $("#fLinkGo").click();
  }
});
$("#fClear").onclick = () => {
  mediaDraft = null;
  $("#fLink").value = "";
  $("#fFile").value = "";
  setPreview();
};
$("#fCancel").onclick = () => dlg.close();
dlg.addEventListener("close", () => {
  if (draftUrl) URL.revokeObjectURL(draftUrl);
  draftUrl = null;
  $("#fPrev").innerHTML = "";
});

// memilih gradien acak yang belum dipakai acara lain
function pickGrad() {
  const used = new Set(events.map(gradIdx));
  let g = Math.floor(Math.random() * GRADIENTS.length);
  for (let i = 0; i < 30 && used.has(g) && used.size < GRADIENTS.length; i++)
    g = Math.floor(Math.random() * GRADIENTS.length);
  return g;
}

$("#form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const item = {
    id: editing ? editing.id : uid(),
    title: $("#fName").value.trim(),
    date: $("#fDate").value,
    note: $("#fNote").value.trim(),
    media: mediaDraft,
    createdAt: editing ? editing.createdAt : Date.now(),
    grad: editing && editing.grad != null ? editing.grad : pickGrad(),
    pushIds: editing && editing.pushIds ? editing.pushIds : [],
  };
  item.reminders = [...remDraft].sort((a, b) => a - b);
  item.fired = {};
  const startAt = new Date(item.date).getTime();
  const sameDate = editing && editing.date === item.date;
  for (const m of item.reminders) {
    const before = sameDate && editing.fired ? editing.fired[m] : 0;
    // pengingat yang waktunya sudah lewat saat disimpan tidak dibunyikan
    if (before || startAt - m * 60000 <= Date.now())
      item.fired[m] = before || Date.now();
  }
  try {
    await dbPut(item);
    dlg.close();
    await reload();
    toast("Acara tersimpan", 7000, {
      label: "Ke kalender HP",
      fn: () =>
        document.dispatchEvent(new CustomEvent("ics", { detail: item })),
    });
    pushSchedule(item);
  } catch {
    toast("Gagal menyimpan. Coba lagi.");
  }
});

/* ==================================================================
   PENGINGAT
   ================================================================== */
const PRESET_MIN = [5, 60, 1440];
let remDraft = new Set();
const hasNotif = () => "Notification" in window;
const notifState = () => (hasNotif() ? Notification.permission : "unsupported");

function remLabel(m) {
  if (m % 1440 === 0) return `${m / 1440} hari`;
  if (m % 60 === 0) return `${m / 60} jam`;
  return `${m} menit`;
}
function humanLeft(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  const d = Math.floor(m / 1440),
    h = Math.floor((m % 1440) / 60),
    mm = m % 60;
  const p = [];
  if (d) p.push(`${d} hari`);
  if (h) p.push(`${h} jam`);
  if (mm && !d) p.push(`${mm} menit`);
  return p.join(" ");
}
function remHTML(e) {
  if (!e.reminders || !e.reminders.length) return "";
  const bell =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9zM10 19a2 2 0 0 0 4 0" /></svg>';
  return `<p class="rem">${bell}Pengingat ${e.reminders.map(remLabel).join(", ")} sebelum</p>`;
}

function renderChips() {
  const all = [...new Set([...PRESET_MIN, ...remDraft])].sort((a, b) => a - b);
  $("#remChips").innerHTML = all
    .map((m) => {
      const on = remDraft.has(m);
      const custom = !PRESET_MIN.includes(m);
      return `<button type="button" class="chip ${on ? "on" : ""}" data-m="${m}" aria-pressed="${on}">${remLabel(m)}${custom ? " ×" : ""}</button>`;
    })
    .join("");
}
function updateRemStatus() {
  $("#remStatus").textContent = {
    unsupported:
      "Browser ini belum mendukung notifikasi. Di iPhone, tambahkan ke Layar Utama dulu, atau simpan ke kalender HP.",
    denied: "Notifikasi diblokir. Aktifkan lewat pengaturan situs di browser.",
    default:
      "Izin notifikasi belum diberikan. Memilih pengingat akan memintanya.",
    granted:
      "Notifikasi aktif. Pengingat paling andal saat aplikasi terbuka. Untuk saat aplikasi tertutup, simpan ke kalender HP.",
  }[notifState()];
}
function updateNotifRow() {
  const el = $("#notifState");
  if (!el) return;
  el.textContent = {
    unsupported: "Browser ini belum mendukung notifikasi.",
    denied: "Notifikasi diblokir. Aktifkan lewat pengaturan situs di browser.",
    default:
      "Notifikasi belum aktif. Ketuk tombol di bawah untuk mengaktifkan dan mencoba.",
    granted:
      "Notifikasi aktif. Ketuk tombol di bawah untuk mengirim notifikasi percobaan.",
  }[notifState()];
  renderMenuRows();
}
async function askPermission() {
  if (hasNotif() && Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch {}
    if (Notification.permission === "granted") registerBackground();
  }
  updateRemStatus();
  updateNotifRow();
}

$("#remChips").addEventListener("click", (ev) => {
  const b = ev.target.closest(".chip");
  if (!b) return;
  const m = +b.dataset.m;
  if (remDraft.has(m)) remDraft.delete(m);
  else {
    remDraft.add(m);
    askPermission();
  }
  renderChips();
});
$("#remAdd").onclick = () => {
  const n = Math.floor(+$("#remNum").value);
  const m = n * +$("#remUnit").value;
  if (!(n >= 1) || m > 525600)
    return toast("Isi angka 1 atau lebih, maksimal 365 hari.");
  remDraft.add(m);
  $("#remNum").value = "";
  renderChips();
  askPermission();
};
$("#remNum").addEventListener("keydown", (ev) => {
  if (ev.key === "Enter") {
    ev.preventDefault();
    $("#remAdd").click();
  }
});

async function pushNotice(title, options) {
  const base = {
    icon: "icons/icon-192.png",
    badge: "icons/icon-monochrome-512.png",
    lang: "id",
  };
  const plan = soundPlan();
  const reg =
    "serviceWorker" in navigator
      ? await navigator.serviceWorker.getRegistration()
      : null;
  const opts = { ...base, silent: plan.silent, ...options };
  if (reg) await reg.showNotification(title, opts);
  else new Notification(title, opts);
  if (plan.play) plan.play();
}
const showReminder = (e) =>
  pushNotice(e.title, {
    body: `${humanLeft(new Date(e.date).getTime() - Date.now())} lagi · ${fmtDate(e.date)}`,
    tag: `acedyra-${e.id}`,
    data: { id: e.id },
  });

// Memeriksa pengingat yang sudah waktunya. Berjalan saat aplikasi terbuka, dan sekali lagi saat dibuka kembali.
let checking = false;
async function checkReminders() {
  if (checking || notifState() !== "granted") return;
  checking = true;
  try {
    const now = Date.now();
    for (const e of events) {
      const t = new Date(e.date).getTime();
      if (!(t > now) || !e.reminders || !e.reminders.length) continue;
      const fired = { ...(e.fired || {}) };
      const due = e.reminders.filter((m) => t - m * 60000 <= now && !fired[m]);
      if (!due.length) continue;
      due.forEach((m) => (fired[m] = now)); // yang menumpuk cukup satu notifikasi
      e.fired = fired;
      await dbPut(e);
      await showReminder(e);
    }
  } catch (err) {
    console.error("Pengingat gagal", err);
  } finally {
    checking = false;
  }
}
setInterval(checkReminders, 20000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) checkReminders();
});

// Cadangan: minta browser mengecek pengingat di latar belakang (hanya Chrome Android, waktunya tidak pasti).
async function registerBackground() {
  try {
    const reg = await navigator.serviceWorker.ready;
    if (!("periodicSync" in reg)) return;
    const st = await navigator.permissions.query({
      name: "periodic-background-sync",
    });
    if (st.state === "granted")
      await reg.periodicSync.register("acedyra-reminders", {
        minInterval: 15 * 60 * 1000,
      });
  } catch {}
}
if (notifState() === "granted") registerBackground();

$("#notifBtn").onclick = async () => {
  if (notifState() === "unsupported")
    return toast("Browser ini belum mendukung notifikasi.", 5000);
  await askPermission();
  if (notifState() === "granted")
    await pushNotice("Acedyra", {
      body: "Notifikasi aktif. Pengingat acaramu akan muncul seperti ini.",
      tag: "acedyra-test",
    });
  else if (notifState() === "denied")
    toast(
      "Notifikasi diblokir. Aktifkan lewat pengaturan situs di browser.",
      6000,
    );
  updateNotifRow();
};

// Pengingat yang andal saat aplikasi tertutup: simpan ke kalender HP lewat file .ics
const icsText = (t) =>
  String(t)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
const icsDate = (d) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const icsTrigger = (m) =>
  m % 1440 === 0
    ? `-P${m / 1440}D`
    : m % 60 === 0
      ? `-PT${m / 60}H`
      : `-PT${m}M`;
function saveIcs(title, val, note, rems, id) {
  title = title.trim();
  if (!title || !val) return toast("Isi nama dan tanggal acara dulu.");
  const start = new Date(val);
  const alarms = [...rems]
    .sort((a, b) => a - b)
    .flatMap((m) => [
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsText(title)}`,
      `TRIGGER:${icsTrigger(m)}`,
      "END:VALARM",
    ]);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Acedyra//ID",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${id}@acedyra`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(new Date(start.getTime() + 36e5))}`,
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText((note ? note + "\n" : "") + "Dibuat dengan Acedyra: " + APP_URL)}`,
    ...alarms,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const name =
    title
      .replace(/[^\w\- ]+/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase() || "acara";
  download(
    new Blob([lines.join("\r\n") + "\r\n"], {
      type: "text/calendar;charset=utf-8",
    }),
    `${name}-acedyra.ics`,
  );
  toast(
    "File kalender diunduh. Buka file itu untuk menambahkannya ke kalender HP.",
    5000,
  );
}
$("#icsBtn").onclick = () =>
  saveIcs(
    $("#fName").value,
    $("#fDate").value,
    $("#fNote").value.trim(),
    remDraft,
    editing ? editing.id : Date.now(),
  );
document.addEventListener("ics", ({ detail: e }) =>
  saveIcs(e.title, e.date, e.note, e.reminders, e.id),
);

/* ==================================================================
   AKSI DI ACARA: HAPUS KE SAMPAH, PULIHKAN, KARTU
   ================================================================== */
async function trashEvent(e) {
  const old = { pushIds: e.pushIds };
  e.pushIds = [];
  pushQueue(() => pushCancel(old));
  e.deletedAt = Date.now();
  await dbPut(e);
  await reload();
  toast("Dipindahkan ke Sampah", 7000, {
    label: "Urungkan",
    fn: () => restoreEvent(e),
  });
}
async function restoreEvent(e) {
  delete e.deletedAt;
  await dbPut(e);
  await reload();
  pushSchedule(e);
  toast("Acara dipulihkan");
}

document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-act]");
  if (!b) return;
  const act = b.dataset.act;
  const e =
    events.find((x) => x.id === b.dataset.id) ||
    trash.find((x) => x.id === b.dataset.id);
  if (act === "new") openForm();
  else if (act === "menu") openMenu();
  else if (act === "edit" && e && !e.deletedAt) openForm(e);
  else if (act === "day") openForm(null, b.dataset.date);
  else if (act === "del" && e) await trashEvent(e);
  else if (act === "restore" && e) await restoreEvent(e);
  else if (act === "purge" && e) {
    if (confirm(`Hapus permanen "${e.title}"? Ini tidak bisa dibatalkan.`)) {
      await dbDel(e.id);
      await reload();
      toast("Dihapus permanen");
    }
  } else if (act === "card" && e) await saveCard(e);
  else if (act === "share" && e) await shareCard(e);
  else if (act === "prev") {
    view.setMonth(view.getMonth() - 1);
    renderCal();
  } else if (act === "next") {
    view.setMonth(view.getMonth() + 1);
    renderCal();
  } else if (act === "today") {
    view = new Date();
    view.setDate(1);
    renderCal();
  }
});

/* ==================================================================
   SAMPAH
   ================================================================== */
const trashLeft = (e) =>
  Math.max(
    0,
    Math.ceil((e.deletedAt + settings.trashDays * DAY - Date.now()) / DAY),
  );
async function purgeTrash() {
  const gone = trash.filter(
    (e) => e.deletedAt + settings.trashDays * DAY <= Date.now(),
  );
  for (const e of gone) await dbDel(e.id);
  if (gone.length) await reload();
}
function renderTrash() {
  const list = $("#trashList");
  if (!list) return;
  const items = [...trash].sort((a, b) => b.deletedAt - a.deletedAt);
  list.innerHTML = items.length
    ? items
        .map(
          (e) => `<div class="trash-item">
      <div class="th" style="${cover(e)}"></div>
      <div class="tx"><b>${esc(e.title)}</b><small>Hilang permanen dalam ${trashLeft(e)} hari</small></div>
      <div class="tb">
        <button class="btn primary sm" data-act="restore" data-id="${e.id}">Pulihkan</button>
        <button class="btn ghost sm" data-act="purge" data-id="${e.id}">Hapus</button>
      </div></div>`,
        )
        .join("")
    : '<p class="hint">Sampah kosong.</p>';
  $("#trashCount").textContent = trash.length ? `(${trash.length})` : "";
  $("#trashEmpty").hidden = !trash.length;
  $("#trashChips").innerHTML = [1, 7, 14, 30]
    .map(
      (d) =>
        `<button type="button" class="chip ${settings.trashDays === d ? "on" : ""}" data-d="${d}">${d} hari</button>`,
    )
    .join("");
  $("#trashDays").value = settings.trashDays;
}
function setTrashDays(d) {
  d = Math.floor(+d);
  if (!(d >= 1 && d <= 365)) return toast("Isi 1 sampai 365 hari.");
  settings.trashDays = d;
  saveSettings();
  renderTrash();
  renderMenuRows();
  purgeTrash();
  toast(`Sampah dihapus permanen setelah ${d} hari`);
}
$("#trashChips").addEventListener("click", (ev) => {
  const b = ev.target.closest(".chip");
  if (b) setTrashDays(b.dataset.d);
});
$("#trashSet").onclick = () => setTrashDays($("#trashDays").value);
$("#trashEmpty").onclick = async () => {
  if (
    !trash.length ||
    !confirm(`Hapus permanen semua (${trash.length}) acara di sampah?`)
  )
    return;
  for (const e of trash) await dbDel(e.id);
  await reload();
  toast("Sampah dikosongkan");
};
setInterval(purgeTrash, 30 * 60 * 1000);

/* ==================================================================
   KARTU STORY (UNDUH DAN BAGIKAN)
   ================================================================== */
const APP_URL = new URL("./", location.href).href;
const APP_HOST = APP_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");

function cardParts(e) {
  const diff = new Date(e.date).getTime() - Date.now();
  const future = diff > 0;
  const s = Math.floor(Math.abs(diff) / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const tail = future ? "lagi" : "lalu";
  if (d > 0)
    return {
      big: d,
      label: `hari ${tail}`,
      sub: `${h} jam ${m} menit`,
      future,
    };
  if (h > 0) return { big: h, label: `jam ${tail}`, sub: `${m} menit`, future };
  return { big: m, label: `menit ${tail}`, sub: "", future };
}

function wrapLines(ctx, text, maxW, maxLines) {
  const lines = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    const t = cur ? cur + " " + w : w;
    if (!cur || ctx.measureText(t).width <= maxW) cur = t;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let l = lines[maxLines - 1];
    while (l && ctx.measureText(l + "…").width > maxW) l = l.slice(0, -1);
    lines[maxLines - 1] = l.trimEnd() + "…";
  }
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function loadBitmap(blob) {
  try {
    return await createImageBitmap(blob);
  } catch {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

// gradien acak yang sama dengan di layar, digambar di kanvas
function drawGradient(ctx, i, W, H) {
  const [a, b, c] = GRADIENTS[i % GRADIENTS.length];
  const g = ctx.createLinearGradient(0, 0, W * 0.6, H);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (const [x, y, col] of [
    [0.12, 0.08, c + "cc"],
    [0.92, 0.96, a + "d9"],
  ]) {
    const r = ctx.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * 1.15);
    r.addColorStop(0, col);
    r.addColorStop(1, col.slice(0, 7) + "00");
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
  }
}

// Kartu ukuran story (1080x1920). Isi penting dijauhkan dari tepi atas dan bawah.
async function renderCard(e) {
  await Promise.allSettled([
    document.fonts.load('800 96px "Bricolage Grotesque"'),
    document.fonts.load('600 40px "Figtree"'),
    document.fonts.load('700 50px "Unbounded"'),
  ]);
  const W = 1080,
    H = 1920,
    P = 84,
    SUN = "#FFC83D";
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  const font = (w, size, fam = "Figtree") =>
    (ctx.font = `${w} ${size}px "${fam}", sans-serif`);
  const spacing = (px) => {
    if ("letterSpacing" in ctx) ctx.letterSpacing = px + "px";
  };

  // latar: foto atau poster video (menutupi penuh); kalau tidak ada, gradien acak acara itu
  const m = mediaOf(e);
  const src = m && (m.kind === "video" ? m.poster : m.blob);
  let drew = false;
  if (src) {
    try {
      const img = await loadBitmap(src);
      const iw = img.naturalWidth || img.width,
        ih = img.naturalHeight || img.height;
      const k = Math.max(W / iw, H / ih);
      ctx.drawImage(img, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k);
      drew = true;
    } catch (err) {
      console.warn("Media tidak bisa digambar", err);
    }
  }
  if (!drew) drawGradient(ctx, gradIdx(e), W, H);
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, "rgba(10,14,30,.45)");
  shade.addColorStop(0.3, "rgba(10,14,30,.05)");
  shade.addColorStop(0.5, "rgba(10,14,30,.35)");
  shade.addColorStop(0.75, "rgba(10,14,30,.88)");
  shade.addColorStop(1, "rgba(10,14,30,.94)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  // logo + nama aplikasi
  try {
    const logo = await loadBitmap(
      await (await fetch("icons/icon-192.png")).blob(),
    );
    ctx.save();
    roundRect(ctx, P, 250, 88, 88, 22);
    ctx.clip();
    ctx.drawImage(logo, P, 250, 88, 88);
    ctx.restore();
  } catch {}
  ctx.fillStyle = "#fff";
  font(700, 44, "Unbounded");
  spacing(-0.5);
  ctx.fillText("Acedyra", P + 88 + 22, 250 + 59);

  // judul (maksimal 3 baris)
  font(800, 100, "Bricolage Grotesque");
  spacing(-2);
  const lines = wrapLines(ctx, e.title, W - P * 2, 3);
  const lineH = 106;
  lines.forEach((l, i) =>
    ctx.fillText(l, P, 900 - (lines.length - 1 - i) * lineH),
  );

  // tanggal
  font(500, 40);
  spacing(0);
  ctx.fillStyle = "rgba(255,255,255,.86)";
  ctx.fillText(fmtDate(e.date), P, 968);

  // angka hitung mundur
  const p = cardParts(e);
  const big = String(p.big);
  font(800, big.length > 3 ? 240 : 320, "Bricolage Grotesque");
  spacing(-8);
  ctx.fillStyle = "#fff";
  ctx.fillText(big, P, 1290);
  const bw = ctx.measureText(big).width;
  font(600, 60);
  spacing(0);
  ctx.fillText(p.label, P + bw + 30, 1290);
  if (p.sub) {
    font(600, 52);
    ctx.fillStyle = SUN;
    ctx.fillText(p.sub, P, 1372);
  }

  // progres
  if (p.future) {
    const t = new Date(e.date).getTime();
    const f = Math.max(
      0.03,
      Math.min(1, (Date.now() - e.createdAt) / (t - e.createdAt)),
    );
    ctx.fillStyle = "rgba(255,255,255,.28)";
    roundRect(ctx, P, 1430, W - P * 2, 20, 10);
    ctx.fill();
    ctx.fillStyle = SUN;
    roundRect(ctx, P, 1430, (W - P * 2) * f, 20, 10);
    ctx.fill();
  }

  // tautan
  font(700, 46);
  spacing(0);
  const tw = ctx.measureText(APP_HOST).width;
  const pw = tw + 112,
    px = (W - pw) / 2;
  ctx.fillStyle = "#fff";
  roundRect(ctx, px, 1530, pw, 112, 56);
  ctx.fill();
  ctx.fillStyle = "#2B4BF2";
  ctx.fillText(APP_HOST, px + 56, 1530 + 72);

  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  if (blob) return blob;
  return (await fetch(c.toDataURL("image/png"))).blob();
}

const cardName = (e) =>
  (e.title
    .replace(/[^\w\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase() || "acara") + "-acedyra.png";

function fail(msg, err) {
  console.error(msg, err);
  const why = (err && (err.name || err.message)) || "tidak diketahui";
  toast(`${msg} (${why})`, 6000);
}

async function saveCard(e) {
  try {
    toast("Menyiapkan kartu…");
    download(await renderCard(e), cardName(e));
    toast("Kartu tersimpan di unduhan");
  } catch (err) {
    fail("Gagal membuat kartu", err);
  }
}

// Kartu yang sudah jadi disimpan sebentar, supaya tekan kedua langsung membuka menu bagikan.
const cardCache = { sig: "", at: 0, blob: null, file: null };
async function prepareCard(e) {
  const m = mediaOf(e);
  const sig = [
    e.id,
    e.title,
    e.date,
    e.note,
    m ? m.size || (m.blob && m.blob.size) : 0,
  ].join("|");
  if (cardCache.sig === sig && Date.now() - cardCache.at < 120000)
    return cardCache;
  const blob = await renderCard(e);
  Object.assign(cardCache, {
    sig,
    at: Date.now(),
    blob,
    file: new File([blob], cardName(e), { type: "image/png" }),
  });
  return cardCache;
}

async function shareCard(e) {
  let card;
  try {
    toast("Menyiapkan kartu…");
    card = await prepareCard(e);
  } catch (err) {
    return fail("Gagal membuat kartu", err);
  }
  const p = cardParts(e);
  const text = `${e.title}: ${p.big} ${p.label}.\nHitung mundur acaramu di Acedyra: ${APP_URL}`;
  // tautan sudah ada di dalam teks. Jangan kirim juga lewat "url", karena banyak aplikasi menempelkannya dua kali.
  const options = [
    { title: e.title, text, files: [card.file] },
    { files: [card.file] },
  ];
  const data = navigator.canShare && options.find((o) => navigator.canShare(o));
  if (data) {
    try {
      await navigator.share(data);
      return;
    } catch (err) {
      if (err.name === "AbortError") return;
      if (err.name === "NotAllowedError") {
        toast("Kartu sudah siap. Tekan Bagikan sekali lagi.", 5000);
        return;
      }
      console.error("Menu bagikan gagal", err);
    }
  }
  // Tanpa menu bagikan (misalnya komputer): simpan kartu dan salin tautan.
  download(card.blob, card.file.name);
  try {
    await navigator.clipboard.writeText(APP_URL);
  } catch {}
  toast("Kartu tersimpan dan tautan disalin. Unggah ke story-mu.", 4000);
}

/* ==================================================================
   CADANGAN
   ================================================================== */
const toDataURL = (b) =>
  new Promise((r) => {
    const f = new FileReader();
    f.onload = () => r(f.result);
    f.readAsDataURL(b);
  });
const packMedia = async (m) =>
  m
    ? {
        ...m,
        blob: await toDataURL(m.blob),
        poster: m.poster ? await toDataURL(m.poster) : null,
      }
    : null;
const unpackMedia = async (m) =>
  m
    ? {
        ...m,
        blob: await (await fetch(m.blob)).blob(),
        poster: m.poster ? await (await fetch(m.poster)).blob() : null,
      }
    : null;

$("#exp").onclick = async () => {
  const all = [...events, ...trash];
  if (!all.length) return toast("Belum ada data untuk dicadangkan");
  toast("Menyiapkan cadangan…");
  const out = [];
  for (const e of all)
    out.push({ ...e, photo: undefined, media: await packMedia(mediaOf(e)) });
  download(
    new Blob([JSON.stringify({ v: 2, events: out })], {
      type: "application/json",
    }),
    "acedyra-cadangan.json",
  );
  toast("Cadangan diunduh");
};
$("#imp").addEventListener("change", async (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    for (const e of data.events) {
      const media = e.media
        ? await unpackMedia(e.media)
        : e.photo
          ? { kind: "image", blob: await (await fetch(e.photo)).blob() }
          : null;
      const item = { ...e, media };
      delete item.photo;
      await dbPut(item);
    }
    await reload();
    toast("Data dipulihkan");
  } catch {
    toast("File cadangan tidak valid");
  }
  ev.target.value = "";
});

/* ==================================================================
   LATAR BELAKANG CUSTOM
   ================================================================== */
let bgMedia = null,
  bgUrl = null,
  bgPrevUrl = null;
async function loadBackground() {
  try {
    bgMedia = (await fileGet("bg")) || null;
  } catch {
    bgMedia = null;
  }
  applyBackground();
}
function applyBackground() {
  const layer = $("#bgLayer");
  const root = document.documentElement;
  layer.innerHTML = "";
  if (bgUrl) URL.revokeObjectURL(bgUrl);
  bgUrl = null;
  if (!bgMedia || !bgMedia.blob) {
    delete root.dataset.hasbg;
    return;
  }
  bgUrl = URL.createObjectURL(bgMedia.blob);
  let el;
  if (bgMedia.kind === "video") {
    el = document.createElement("video");
    el.src = bgUrl;
    el.muted = true;
    el.loop = true;
    el.autoplay = true;
    el.playsInline = true;
    el.setAttribute("muted", "");
    el.setAttribute("playsinline", "");
  } else {
    el = document.createElement("img");
    el.src = bgUrl;
    el.alt = "";
  }
  layer.append(el);
  root.dataset.hasbg = "1";
  try {
    if (el.play) el.play().catch(() => {});
  } catch {}
}
async function setBackground(getter, src) {
  const st = $("#bgStatus");
  st.textContent = "Memproses…";
  try {
    const { m, note } = await prepareMedia(getter, src, 1920);
    if (src) m.src = src;
    await filePut("bg", m);
    bgMedia = m;
    applyBackground();
    renderBg();
    renderMenuRows();
    st.textContent = "Latar belakang diterapkan. " + note;
  } catch (err) {
    const msg =
      err && err.user ? err.message : "Latar belakang tidak bisa disimpan.";
    st.textContent = msg;
    toast(msg, 5500);
  }
}
function renderBg() {
  const prev = $("#bgPrev");
  if (bgPrevUrl) URL.revokeObjectURL(bgPrevUrl);
  bgPrevUrl = null;
  prev.innerHTML = "";
  prev.style.backgroundImage = "";
  $("#bgLimits").textContent = "Syarat unggah: " + LIMITS_TEXT;
  $("#bgClear").disabled = !bgMedia;
  if (!bgMedia) {
    prev.innerHTML = "<span>Belum ada latar custom</span>";
    $("#bgInfo").textContent = "Memakai latar bawaan dari gaya yang dipilih.";
    return;
  }
  bgPrevUrl = URL.createObjectURL(bgMedia.blob);
  if (bgMedia.kind === "video") {
    const v = document.createElement("video");
    v.src = bgPrevUrl;
    v.muted = true;
    v.loop = true;
    v.autoplay = true;
    v.playsInline = true;
    prev.append(v);
    try {
      v.play().catch(() => {});
    } catch {}
  } else prev.style.backgroundImage = `url(${bgPrevUrl})`;
  $("#bgInfo").textContent = describeMedia(bgMedia);
}
$("#bgFile").addEventListener("change", async (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  await setBackground(() => f);
  ev.target.value = "";
});
$("#bgLinkGo").onclick = async () => {
  const url = $("#bgLink").value.trim();
  if (!url) return toast("Tempel link gambar, GIF, atau video dulu.");
  $("#bgLinkGo").disabled = true;
  await setBackground(() => fetchRemote(url), url);
  $("#bgLinkGo").disabled = false;
};
$("#bgLink").addEventListener("keydown", (ev) => {
  if (ev.key === "Enter") {
    ev.preventDefault();
    $("#bgLinkGo").click();
  }
});
$("#bgClear").onclick = async () => {
  await fileDel("bg");
  bgMedia = null;
  applyBackground();
  renderBg();
  renderMenuRows();
  $("#bgStatus").textContent = "Latar belakang dihapus.";
};

/* ==================================================================
   NAVIGASI: BAR, BOLA, VERTIKAL, MELINGKAR
   ================================================================== */
const NAV_ICONS = {
  main: '<circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9 3h6" />',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" />',
  add: '<path d="M12 6v12M6 12h12" />',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" />',
};
const NAV = {
  main: { label: "Acara" },
  cal: { label: "Kalender" },
  add: { label: "Tambah" },
  menu: { label: "Menu" },
};
const NAV_STYLES = [
  {
    id: "bar",
    name: "Bar bawah",
    desc: "Bilah melayang di bawah layar (bawaan). Di komputer, tombolnya pindah ke navbar atas.",
  },
  {
    id: "ball",
    name: "Bola mengambang",
    desc: "Bola yang bisa digeser ke mana saja. Ketuk untuk membuka tombol.",
  },
  {
    id: "right",
    name: "Vertikal kanan",
    desc: "Bilah tombol tegak di sisi kanan layar.",
  },
  {
    id: "left",
    name: "Vertikal kiri",
    desc: "Bilah tombol tegak di sisi kiri layar.",
  },
  {
    id: "circular",
    name: "Melingkar",
    desc: "Tombol menyebar melingkar dari satu bola di bawah layar.",
  },
];
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
let suppressClick = false;

function renderNav() {
  const nav = $("#nav");
  const style = settings.navStyle;
  nav.className = "nav";
  nav.removeAttribute("style");
  nav.dataset.layout = style;
  const items = settings.navOrder
    .map(
      (id) =>
        `<button type="button" class="tab ${id === "add" ? "add" : ""}" data-nav="${id}">${svg(NAV_ICONS[id])}<span>${NAV[id].label}</span></button>`,
    )
    .join("");
  const toggle =
    style === "ball" || style === "circular"
      ? `<button type="button" class="nav-toggle" aria-label="Buka navigasi" aria-expanded="false">${svg('<path d="M5 5h4v4H5zM15 5h4v4h-4zM5 15h4v4H5zM15 15h4v4h-4z" />').replace("<svg", '<svg class="i-dice"')}${svg('<path d="M6 6l12 12M18 6L6 18" />').replace("<svg", '<svg class="i-x"')}</button>`
      : "";
  nav.innerHTML = `<div class="nav-items">${items}</div>${toggle}`;
  if (style === "circular") {
    const R = 104;
    $$(".tab", nav).forEach((t, i) => {
      const a = ((202.5 + i * 45) * Math.PI) / 180;
      t.style.setProperty("--x", Math.round(R * Math.cos(a)) + "px");
      t.style.setProperty("--y", Math.round(R * Math.sin(a)) + "px");
    });
  }
  if (style === "ball") placeBall(nav);
  const t = $(".nav-toggle", nav);
  if (t)
    t.addEventListener("click", () => {
      if (suppressClick) return (suppressClick = false);
      const open = nav.classList.toggle("open");
      t.setAttribute("aria-expanded", open);
    });
  if (t && style === "ball") initBallDrag(t, nav);
  nav.dataset.clock = clockText();
  setTab(currentTab);
}

function placeBall(nav) {
  const b = settings.ball || DEFAULTS.ball;
  const H = window.innerHeight;
  const y = Math.min(Math.max(b.y * H, 70), H - 150);
  nav.style.top = y + "px";
  nav.style.bottom = "auto";
  nav.style.left = b.side === "left" ? "12px" : "auto";
  nav.style.right = b.side === "right" ? "12px" : "auto";
  nav.classList.toggle("left", b.side === "left");
  nav.classList.toggle("right", b.side !== "left");
  nav.classList.toggle("up", y > H / 2);
  nav.classList.toggle("down", y <= H / 2);
}
function initBallDrag(toggle, nav) {
  let sx, sy, ox, oy, moved, pid;
  toggle.addEventListener("pointerdown", (e) => {
    pid = e.pointerId;
    try {
      toggle.setPointerCapture(pid);
    } catch {}
    sx = e.clientX;
    sy = e.clientY;
    const r = nav.getBoundingClientRect();
    ox = r.left;
    oy = r.top;
    moved = false;
  });
  toggle.addEventListener("pointermove", (e) => {
    if (pid == null) return;
    const dx = e.clientX - sx,
      dy = e.clientY - sy;
    if (!moved && Math.hypot(dx, dy) > 6) moved = true;
    if (moved) {
      nav.classList.remove("open");
      nav.style.left = ox + dx + "px";
      nav.style.top = oy + dy + "px";
      nav.style.right = "auto";
    }
  });
  const end = () => {
    if (pid == null) return;
    pid = null;
    if (!moved) return;
    const r = nav.getBoundingClientRect();
    settings.ball = {
      side: r.left + r.width / 2 < innerWidth / 2 ? "left" : "right",
      y: r.top / innerHeight,
    };
    saveSettings();
    placeBall(nav);
    suppressClick = true;
    setTimeout(() => (suppressClick = false), 50);
  };
  toggle.addEventListener("pointerup", end);
  toggle.addEventListener("pointercancel", end);
}
window.addEventListener(
  "resize",
  () => settings.navStyle === "ball" && placeBall($("#nav")),
);

let currentTab = "main";
function setTab(id) {
  currentTab = id;
  $$("#nav [data-nav]").forEach((t) =>
    t.classList.toggle("active", t.dataset.nav === id),
  );
}
// Acara dan Kalender adalah dua tampilan terpisah. Di komputer dengan bar bawah keduanya tampil berdampingan.
function setView(id) {
  const cal = id === "cal";
  document.documentElement.dataset.view = cal ? "cal" : "events";
  setTab(cal ? "cal" : "main");
  window.scrollTo({ top: 0, behavior: "smooth" });
  syncClock();
}
$("#nav").addEventListener("click", (ev) => {
  const b = ev.target.closest("#nav [data-nav]");
  if (!b) return;
  const id = b.dataset.nav;
  $("#nav").classList.remove("open");
  if (id === "main" || id === "cal") setView(id);
  else if (id === "add") openForm();
  else if (id === "menu") openMenu();
});
document.addEventListener("click", (ev) => {
  const nav = $("#nav");
  if (nav.classList.contains("open") && !ev.target.closest("#nav"))
    nav.classList.remove("open");
});

/* ==================================================================
   JAM DI ATAS KALENDER (DENGAN MILIDETIK KECIL)
   ================================================================== */
let clockRaf = 0;
function paintClock() {
  const d = new Date();
  $("#ckTime").textContent =
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  $("#ckMs").textContent = "." + String(d.getMilliseconds()).padStart(3, "0");
  const day = d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  if ($("#ckDate").textContent !== day) $("#ckDate").textContent = day;
}
function clockLoop() {
  paintClock();
  clockRaf = requestAnimationFrame(clockLoop);
}
const clockVisible = () =>
  !document.hidden && $("#clock").offsetParent !== null;
// jam hanya berjalan saat terlihat, supaya hemat baterai
function syncClock() {
  if (clockVisible()) {
    if (!clockRaf) clockRaf = requestAnimationFrame(clockLoop);
  } else {
    cancelAnimationFrame(clockRaf);
    clockRaf = 0;
  }
}
document.addEventListener("visibilitychange", syncClock);
window.addEventListener("resize", syncClock);

/* ==================================================================
   MENU LAYAR PENUH
   ================================================================== */
const MENU_ICONS = {
  look: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.2-1.6-.4-1 .2-2.4 1.6-2.4H17a4 4 0 0 0 4-4c0-5-4-10-9-10z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10.5" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" />',
  bg: '<rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-8 9" />',
  layout:
    '<rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" />',
  notif:
    '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9zM10 19a2 2 0 0 0 4 0" />',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />',
  data: '<path d="M12 3v12M7 10l5 5 5-5M4 19h16" />',
  update: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" />',
  install:
    '<rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" />',
  check: '<path d="M5 12l4 4 10-10" />',
  info: '<circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />',
  log: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />',
};
const SCREEN_TITLES = {
  root: "Menu",
  look: "Gaya & tampilan",
  bg: "Latar belakang",
  layout: "Tata letak tombol",
  notif: "Notifikasi pengingat",
  update: "Update aplikasi",
  trash: "Sampah",
  data: "Cadangkan & pulihkan",
  check: "Cek kesiapan aplikasi",
  info: "Informasi",
  log: "Perubahan log",
};
const isStandalone =
  matchMedia("(display-mode: standalone)").matches || navigator.standalone;
let appVersion = APP_FALLBACK_VERSION;

function renderMenuRows() {
  const st = STYLES.find((s) => s.id === settings.style) || STYLES[0];
  const modeName = {
    light: "Siang",
    dark: "Malam",
    system: "Ikuti perangkat",
    time: "Sesuai waktu",
  }[settings.mode];
  const navName = NAV_STYLES.find((s) => s.id === settings.navStyle).name;
  const notif = {
    unsupported: "Tidak didukung browser ini",
    denied: "Diblokir",
    default: "Belum aktif",
    granted: "Aktif",
  }[notifState()];
  const rows = [
    { id: "look", title: "Gaya & tampilan", sub: `${st.name} · ${modeName}` },
    {
      id: "bg",
      title: "Latar belakang",
      sub: bgMedia ? "Custom aktif" : "Bawaan gaya",
    },
    { id: "layout", title: "Tata letak tombol", sub: navName },
    { id: "notif", title: "Notifikasi pengingat", sub: notif },
    {
      id: "trash",
      title: "Sampah",
      sub: `${trash.length ? trash.length + " acara · " : "Kosong · "}hilang setelah ${settings.trashDays} hari`,
      badge: trash.length,
    },
    {
      id: "data",
      title: "Cadangkan & pulihkan",
      sub: "Simpan semua acara ke satu file",
    },
    {
      id: "install",
      title: "Pasang aplikasi",
      sub: "Pakai seperti aplikasi biasa",
      hide: isStandalone,
    },
    {
      id: "update",
      title: "Update aplikasi",
      sub: updateAvailable()
        ? `Versi baru ${verStr(latestVer)} tersedia`
        : `Versi terpasang ${appVersion}`,
      badge: updateAvailable() ? "Baru" : 0,
    },
    {
      id: "check",
      title: "Cek kesiapan aplikasi",
      sub: "Pastikan aplikasi siap dipakai offline",
    },
    {
      id: "info",
      title: "Informasi",
      sub: "Kegunaan, cara pakai, keamanan, inspirasi",
    },
    {
      id: "log",
      title: "Perubahan log",
      sub: `Dari V1.0.0 sampai ${appVersion}`,
    },
  ];
  $("#menuRows").innerHTML = rows
    .filter((r) => !r.hide)
    .map(
      (r) =>
        `${{ look: "Tampilan", notif: "Acara & pengingat", data: "Data & aplikasi", info: "Tentang" }[r.id] ? `<h3 class="mh">${{ look: "Tampilan", notif: "Acara & pengingat", data: "Data & aplikasi", info: "Tentang" }[r.id]}</h3>` : ""}<button type="button" class="mrow" data-go="${r.id}"><span class="mi">${svg(MENU_ICONS[r.id])}</span><span class="mt">${r.title}<small>${esc(r.sub)}</small></span>${r.badge ? `<span class="badge">${r.badge}</span>` : ""}<span class="chev">›</span></button>`,
    )
    .join("");
}

let menuOpen = false,
  menuNow = "root";
function showScreen(name) {
  menuNow = name;
  $$(".mscreen").forEach((s) => (s.hidden = s.dataset.screen !== name));
  $("#menuTitle").textContent = SCREEN_TITLES[name];
  $(".screen-body").scrollTop = 0;
  const f = {
    look: renderLook,
    bg: renderBg,
    layout: renderLayoutScreen,
    notif: renderNotifScreen,
    update: renderUpdate,
    trash: renderTrash,
    check: runCheck,
    info: renderInfo,
    log: renderLog,
    root: renderMenuRows,
  }[name];
  if (f) f();
}
function openMenu(screen = "root") {
  if (!menuOpen) {
    history.pushState({ acedyraMenu: 1 }, "");
    menuOpen = true;
    $("#menuScreen").hidden = false;
    document.body.classList.add("noscroll");
  }
  showScreen(screen);
}
function closeMenu(viaPop) {
  if (!menuOpen) return;
  menuOpen = false;
  $("#menuScreen").hidden = true;
  document.body.classList.remove("noscroll");
  if (!viaPop) history.back();
}
window.addEventListener("popstate", () => {
  if (menuOpen) closeMenu(true);
});
$("#menuBack").onclick = () =>
  menuNow === "root" ? closeMenu() : showScreen("root");
$("#menuClose").onclick = () => closeMenu();
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && menuOpen && !dlg.open) $("#menuBack").click();
});
$("#menuRows").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-go]");
  if (!b) return;
  if (b.dataset.go === "install") doInstall();
  else showScreen(b.dataset.go);
});

/* ==================================================================
   LAYAR: GAYA & TAMPILAN
   ================================================================== */
function renderLook() {
  $("#styleGrid").innerHTML = STYLES.map(
    (s) =>
      `<button type="button" class="style-card ${s.id === settings.style ? "on" : ""}" data-style="${s.id}" aria-pressed="${s.id === settings.style}"><span class="swatch">${s.swatch.map((c) => `<i style="background:${c}"></i>`).join("")}</span><b>${s.name}</b><small>${s.desc}</small></button>`,
  ).join("");
  $$("#modeSeg button").forEach((b) => {
    b.classList.add("chip");
    b.classList.toggle("on", b.dataset.mode === settings.mode);
    b.setAttribute("aria-checked", b.dataset.mode === settings.mode);
  });
  $("#modeHint").textContent = {
    light: "Selalu memakai tampilan siang.",
    dark: "Selalu memakai tampilan malam.",
    system: "Mengikuti pengaturan siang atau malam di perangkatmu.",
    time: "Siang pukul 06.00 sampai 17.59, malam di luar itu. Warna bar status browser ikut menyesuaikan.",
  }[settings.mode];
  $("#blurPanel").value = settings.panelBlur;
  $("#blurBg").value = settings.bgBlur;
  $("#blurPanelOut").textContent = settings.panelBlur + " px";
  $("#blurBgOut").textContent = settings.bgBlur + " px";
}
$("#styleGrid").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-style]");
  if (!b) return;
  settings.style = b.dataset.style;
  saveSettings();
  applyTheme();
  renderLook();
});
$("#modeSeg").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-mode]");
  if (!b) return;
  settings.mode = b.dataset.mode;
  saveSettings();
  applyTheme();
  renderLook();
});
for (const [id, key, out] of [
  ["#blurPanel", "panelBlur", "#blurPanelOut"],
  ["#blurBg", "bgBlur", "#blurBgOut"],
])
  $(id).addEventListener("input", (ev) => {
    settings[key] = +ev.target.value;
    $(out).textContent = settings[key] + " px";
    saveSettings();
    applyTheme();
  });
$("#blurReset").onclick = () => {
  settings.panelBlur = DEFAULTS.panelBlur;
  settings.bgBlur = DEFAULTS.bgBlur;
  saveSettings();
  applyTheme();
  renderLook();
};

/* ==================================================================
   LAYAR: TATA LETAK TOMBOL
   ================================================================== */
function renderLayoutScreen() {
  $("#navStyles").innerHTML = NAV_STYLES.map(
    (s) =>
      `<button type="button" class="opt ${s.id === settings.navStyle ? "on" : ""}" data-navstyle="${s.id}">${s.name}<small>${s.desc}</small></button>`,
  ).join("");
  $("#orderList").innerHTML = settings.navOrder
    .map(
      (id, i) =>
        `<li><span>${NAV[id].label}</span><button type="button" data-move="${i}:-1" ${i === 0 ? "disabled" : ""} aria-label="Naikkan ${NAV[id].label}">↑</button><button type="button" data-move="${i}:1" ${i === 3 ? "disabled" : ""} aria-label="Turunkan ${NAV[id].label}">↓</button></li>`,
    )
    .join("");
}
function layoutChanged() {
  saveSettings();
  applyTheme();
  renderNav();
  renderLayoutScreen();
  renderMenuRows();
}
$("#navStyles").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-navstyle]");
  if (!b) return;
  settings.navStyle = b.dataset.navstyle;
  layoutChanged();
});
$("#orderList").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-move]");
  if (!b) return;
  const [i, d] = b.dataset.move.split(":").map(Number);
  const o = settings.navOrder;
  [o[i], o[i + d]] = [o[i + d], o[i]];
  layoutChanged();
});
$("#navReset").onclick = () => {
  settings.navStyle = DEFAULTS.navStyle;
  settings.navOrder = [...DEFAULTS.navOrder];
  settings.ball = { ...DEFAULTS.ball };
  layoutChanged();
};

/* ==================================================================
   LAYAR: INFO DAN PERUBAHAN LOG
   ================================================================== */
function renderInfo() {
  $("#infoBody").innerHTML = INFO.map((s) => {
    const list = s.steps
      ? `<${s.title === "Cara menggunakan" ? "ol" : "ul"}>${s.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</${s.title === "Cara menggunakan" ? "ol" : "ul"}>`
      : "";
    return `<div class="info-card"><h3>${esc(s.title)}</h3>${(s.body || []).map((p) => `<p>${esc(p)}</p>`).join("")}${list}</div>`;
  }).join("");
}
function renderLog() {
  $("#logBody").innerHTML = CHANGELOG.map(
    (c, i) =>
      `<div class="log-item"><h3><span class="v">V${c.v}</span>${esc(c.title)}${i === 0 ? " <small>(terbaru)</small>" : ""}</h3><ul>${c.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`,
  ).join("");
}

/* ==================================================================
   LAYAR: CEK KESIAPAN
   ================================================================== */
async function runCheck() {
  const list = $("#chk");
  list.innerHTML = "<li>Memeriksa…</li>";
  const found = async (u) => {
    try {
      return (await fetch(u, { cache: "no-store" })).ok;
    } catch {
      return false;
    }
  };
  const reg =
    "serviceWorker" in navigator
      ? await navigator.serviceWorker.getRegistration().catch(() => null)
      : null;
  const rows = [
    [
      location.protocol === "https:" || location.hostname === "localhost",
      "Alamat aman (HTTPS)",
    ],
    [await found("manifest.webmanifest"), "Manifest"],
    [await found("icons/icon-192.png"), "Ikon 192"],
    [await found("icons/icon-512.png"), "Ikon 512"],
    [await found("icons/icon-maskable-512.png"), "Ikon maskable"],
    [await found("css/styles.css"), "CSS struktur"],
    [await found("css/themes.css"), "CSS gaya"],
    [await found("js/app.js"), "JavaScript"],
    [await found("fonts/figtree-latin-wght-normal.woff2"), "Font Figtree"],
    [
      await found("fonts/bricolage-grotesque-latin-wght-normal.woff2"),
      "Font Bricolage",
    ],
    [
      await found("fonts/unbounded-latin-wght-normal.woff2"),
      "Font judul Unbounded",
    ],
    [!!(reg && reg.active), "Service worker aktif (siap offline)"],
  ];
  list.innerHTML =
    rows
      .map(
        ([ok, label]) =>
          `<li class="${ok ? "ok" : "no"}">${ok ? "✓" : "✗"} ${label}</li>`,
      )
      .join("") +
    (rows.every((r) => r[0])
      ? "<li>Semuanya siap.</li>"
      : "<li>Yang bertanda ✗ belum siap. Muat ulang aplikasi saat online.</li>");
}
$("#chkAgain").onclick = runCheck;

/* ==================================================================
   VERSI: MENGIKUTI SERVICE WORKER (SW.JS V7 MENJADI V7.0.0)
   ================================================================== */
async function loadVersion() {
  try {
    const v = parseVer(
      await (await fetch("sw.js", { cache: "no-cache" })).text(),
    );
    if (v) {
      curVer = v;
      appVersion = verStr(v);
    }
  } catch {}
  $("#ver").textContent = appVersion;
  renderMenuRows();
}

/* ==================================================================
   PWA
   ================================================================== */
let installEvent = null;
window.addEventListener("beforeinstallprompt", (ev) => {
  ev.preventDefault();
  installEvent = ev;
});
async function doInstall() {
  if (!installEvent) {
    toast(
      "Buka menu browser (⋮ atau Bagikan), lalu pilih Instal aplikasi atau Tambahkan ke Layar Utama.",
      7000,
    );
    return;
  }
  installEvent.prompt();
  await installEvent.userChoice;
  installEvent = null;
}
window.addEventListener("appinstalled", renderMenuRows);
window.addEventListener("offline", () =>
  toast("Mode offline. Data tetap tersimpan."),
);
window.addEventListener("online", () => toast("Kembali online"));
if (
  "serviceWorker" in navigator &&
  (location.protocol === "https:" || location.hostname === "localhost")
) {
  window.addEventListener("load", () =>
    navigator.serviceWorker
      .register("sw.js")
      .catch((err) => console.error("Service worker gagal", err)),
  );
}

function handleShortcut() {
  if (new URLSearchParams(location.search).get("aksi") === "tambah") {
    history.replaceState(null, "", location.pathname);
    openForm();
  }
}

/* ==================================================================
   SUARA NOTIFIKASI
   ================================================================== */
let audioCtx = null,
  soundMedia = null,
  soundUrl = null;
function actx() {
  audioCtx =
    audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}
function tone(freq, start, dur, o = {}) {
  const c = actx();
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type || "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(o.gain || 0.25, t0 + (o.attack || 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}
const SYNTH = {
  lonceng: () => {
    tone(880, 0, 1.4, { gain: 0.3 });
    tone(1760, 0, 0.9, { gain: 0.12 });
    tone(2637, 0, 0.5, { gain: 0.06 });
  },
  chime: () =>
    [1046.5, 1318.5, 1568].forEach((f, i) =>
      tone(f, i * 0.16, 0.5, { gain: 0.22 }),
    ),
  ping: () => tone(1318.5, 0, 0.45, { gain: 0.3 }),
  pelan: () => {
    tone(659.3, 0, 0.7, { type: "triangle", gain: 0.22, attack: 0.06 });
    tone(880, 0.28, 0.9, { type: "triangle", gain: 0.2, attack: 0.06 });
  },
  tetes: () => tone(1400, 0, 0.35, { gain: 0.3, to: 420 }),
  alarm: () =>
    [0, 0.28, 0.56].forEach((t) =>
      tone(880, t, 0.2, { type: "square", gain: 0.12 }),
    ),
};
async function loadSound() {
  try {
    soundMedia = (await fileGet("sound")) || null;
  } catch {
    soundMedia = null;
  }
}
function playCustom() {
  if (!soundMedia) return;
  if (soundUrl) URL.revokeObjectURL(soundUrl);
  soundUrl = URL.createObjectURL(soundMedia.blob);
  new Audio(soundUrl).play().catch(() => {});
}
function playSound(snd) {
  try {
    if (snd.mode === "builtin" && SYNTH[snd.id]) SYNTH[snd.id]();
    else if (snd.mode === "custom") playCustom();
  } catch {}
}
const playChosen = () => playSound(settings.sound);
// Nada buatan aplikasi hanya bisa diputar bila pengguna sudah pernah menyentuh halaman. Kalau belum, pakai suara perangkat.
function soundPlan() {
  const m = settings.sound.mode;
  if (m === "device") return { silent: false };
  if (m === "silent") return { silent: true };
  const can = navigator.userActivation
    ? navigator.userActivation.hasBeenActive
    : true;
  return can ? { silent: true, play: playChosen } : { silent: false };
}
function soundRows() {
  const rows = [
    {
      mode: "device",
      name: "Bawaan perangkat",
      desc: "Memakai nada notifikasi dari pengaturan perangkatmu.",
    },
    { mode: "silent", name: "Senyap", desc: "Notifikasi muncul tanpa suara." },
    ...SOUNDS.map((x) => ({
      mode: "builtin",
      id: x.id,
      name: x.name,
      desc: x.desc,
    })),
  ];
  if (soundMedia)
    rows.push({
      mode: "custom",
      name: "File: " + soundMedia.name,
      desc: `${fmtDur(soundMedia.duration || 0)} · ${fmtBytes(soundMedia.size)} · dari perangkat`,
    });
  return rows;
}
function renderSound() {
  const cur = settings.sound;
  $("#soundList").innerHTML = soundRows()
    .map((r, i) => {
      const on =
        r.mode === cur.mode && (r.mode !== "builtin" || r.id === cur.id);
      const play =
        r.mode === "builtin" || r.mode === "custom"
          ? `<button type="button" class="play" data-play="${i}" aria-label="Putar ${esc(r.name)}">▶</button>`
          : "";
      return `<div class="snd-row"><button type="button" class="opt ${on ? "on" : ""}" data-snd="${i}">${esc(r.name)}<small>${esc(r.desc)}</small></button>${play}</div>`;
    })
    .join("");
  $("#soundInfo").textContent =
    `Nada dari perangkat: file audio (MP3, WAV, OGG, M4A) maksimal ${SOUND_LIMITS.mb} MB dan ${SOUND_LIMITS.sec} detik.`;
}
$("#soundList").addEventListener("click", (ev) => {
  const rows = soundRows();
  const pick = ev.target.closest("[data-snd]");
  const play = ev.target.closest("[data-play]");
  if (play) return playSound(rows[+play.dataset.play]);
  if (!pick) return;
  const r = rows[+pick.dataset.snd];
  settings.sound = { mode: r.mode, id: r.id || "" };
  saveSettings();
  renderSound();
  playSound(r);
});
function audioDuration(blob) {
  return new Promise((resolve, reject) => {
    const a = document.createElement("audio");
    const u = URL.createObjectURL(blob);
    const end = (fn, x) => {
      URL.revokeObjectURL(u);
      fn(x);
    };
    a.preload = "metadata";
    a.onloadedmetadata = () =>
      end(resolve, isFinite(a.duration) ? a.duration : 0);
    a.onerror = () =>
      end(reject, bad("File audio tidak bisa diputar di browser ini."));
    setTimeout(
      () => end(reject, bad("File audio terlalu lama dibaca.")),
      10000,
    );
    a.src = u;
  });
}
$("#soundFile").addEventListener("change", async (ev) => {
  const f = ev.target.files[0];
  ev.target.value = "";
  if (!f) return;
  try {
    if (
      !/^audio\//.test(f.type) &&
      !/\.(mp3|wav|ogg|m4a|aac|opus|flac|weba)$/i.test(f.name)
    )
      throw bad("Pilih file audio (MP3, WAV, OGG, atau M4A).");
    if (f.size > SOUND_LIMITS.mb * MB)
      throw bad(
        `File audio terlalu besar (${fmtBytes(f.size)}). Maksimal ${SOUND_LIMITS.mb} MB.`,
      );
    const dur = await audioDuration(f);
    if (dur > SOUND_LIMITS.sec)
      throw bad(
        `Nada terlalu panjang (${fmtDur(dur)}). Maksimal ${SOUND_LIMITS.sec} detik.`,
      );
    soundMedia = { blob: f, name: f.name, size: f.size, duration: dur };
    await filePut("sound", soundMedia);
    settings.sound = { mode: "custom", id: "" };
    saveSettings();
    renderSound();
    playChosen();
    toast("Nada dari perangkat dipakai.");
  } catch (err) {
    toast(
      err && err.user ? err.message : "File audio tidak bisa dibaca.",
      5500,
    );
  }
});

/* ==================================================================
   UPDATE APLIKASI
   ================================================================== */
let curVer = null,
  latestVer = null,
  updating = false;
const parseVer = (t) => {
  const m = t.match(/VERSION\s*=\s*["'][^"']*?-v(\d+)\.(\d+)\.(\d+)["']/);
  return m ? [+m[1], +m[2], +m[3]] : null;
};
const verStr = (v) => `V${v[0]}.${v[1]}.${v[2]}`;
const cmpVer = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const updateAvailable = () =>
  !!(curVer && latestVer && cmpVer(latestVer, curVer) > 0);

async function checkUpdate() {
  if (navigator.onLine !== false) {
    try {
      // ?nocache dilewati oleh service worker, jadi yang dibaca adalah versi di server
      latestVer = parseVer(
        await (
          await fetch("sw.js?nocache=" + Date.now(), { cache: "no-store" })
        ).text(),
      );
    } catch {
      latestVer = null;
    }
  }
  renderUpdate();
  renderMenuRows();
}
function renderUpdate() {
  $("#updCur").textContent = appVersion;
  $("#updNew").textContent = latestVer ? verStr(latestVer) : "-";
  if (updating) return;
  const st = $("#updStatus"),
    btn = $("#updBtn");
  btn.disabled = false;
  $("#updBarWrap").hidden = true;
  if (updateAvailable()) {
    st.textContent = "Versi baru tersedia.";
    btn.textContent = "Perbarui sekarang";
  } else if (latestVer) {
    st.textContent = "Aplikasi sudah versi terbaru.";
    btn.textContent = "Cek pembaruan";
  } else {
    st.textContent =
      navigator.onLine === false
        ? "Kamu sedang offline. Pembaruan perlu internet."
        : "Belum diperiksa.";
    btn.textContent = "Cek pembaruan";
  }
}
async function applyUpdate() {
  const st = $("#updStatus"),
    btn = $("#updBtn"),
    bar = $("#updBar");
  const reg =
    "serviceWorker" in navigator
      ? await navigator.serviceWorker.getRegistration()
      : null;
  if (!reg) return location.reload();
  updating = true;
  btn.disabled = true;
  $("#updBarWrap").hidden = false;
  bar.style.width = "4%";
  st.textContent = "Mengunduh pembaruan…";
  const onMsg = (ev) => {
    const d = ev.data;
    if (d && d.type === "sw-progress") {
      bar.style.width = Math.max(4, Math.round((d.done / d.total) * 100)) + "%";
      st.textContent = `Mengunduh pembaruan… ${d.done} dari ${d.total} file`;
    }
  };
  navigator.serviceWorker.addEventListener("message", onMsg);
  // service worker baru langsung aktif setelah semua file terunduh, lalu mengambil alih halaman
  const took = new Promise((res) =>
    navigator.serviceWorker.addEventListener("controllerchange", res, {
      once: true,
    }),
  );
  await reg.update().catch(() => {});
  const r = await Promise.race([
    took.then(() => "ok"),
    new Promise((res) => setTimeout(() => res("timeout"), 90000)),
  ]);
  navigator.serviceWorker.removeEventListener("message", onMsg);
  if (r === "timeout") {
    updating = false;
    st.textContent = "Pembaruan belum selesai. Coba lagi sebentar lagi.";
    btn.disabled = false;
    return;
  }
  bar.style.width = "100%";
  st.textContent = "Terpasang. Memuat ulang…";
  setTimeout(() => location.reload(), 700);
}
$("#updBtn").onclick = async () => {
  if (updating) return;
  if (updateAvailable()) return applyUpdate();
  $("#updStatus").textContent = "Memeriksa…";
  await checkUpdate();
};

/* ==================================================================
   NOTIFIKASI SAAT APLIKASI TERTUTUP (WEB PUSH LEWAT SERVER)
   ================================================================== */
let pushCfg = null;
const pushSupported = () =>
  "serviceWorker" in navigator && "PushManager" in window && hasNotif();
async function loadPushCfg() {
  try {
    const r = await fetch("api/push-config", { cache: "no-store" });
    pushCfg = r.ok
      ? await r.json()
      : { enabled: false, reason: r.status === 404 ? "noserver" : "error" };
  } catch {
    pushCfg = { enabled: false, reason: "offline" };
  }
  return pushCfg;
}
const b64ToU8 = (b64) => {
  const raw = atob(
    (b64 + "=".repeat((4 - (b64.length % 4)) % 4))
      .replace(/-/g, "+")
      .replace(/_/g, "/"),
  );
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};
const pushSub = async () =>
  (await navigator.serviceWorker.ready).pushManager.getSubscription();
const postJSON = (u, body) =>
  fetch(u, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

async function pushEnable() {
  if (!pushSupported())
    throw bad(
      "Browser ini belum mendukung notifikasi latar. Di iPhone, tambahkan aplikasi ke Layar Utama dulu.",
    );
  const cfg = pushCfg && pushCfg.enabled ? pushCfg : await loadPushCfg();
  if (!cfg.enabled)
    throw bad(
      "Notifikasi latar belum tersedia. Gunakan kalender HP sebagai pengingat.",
    );
  if (Notification.permission === "default")
    await Notification.requestPermission();
  if (Notification.permission !== "granted")
    throw bad(
      "Izin notifikasi diperlukan. Aktifkan lewat pengaturan situs di browser.",
    );
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub)
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: b64ToU8(cfg.publicKey),
    });
  settings.push = true;
  saveSettings();
  await pushSyncAll();
}
async function pushDisable() {
  for (const e of events)
    await pushCancel(e)
      .then(() => dbPut(e))
      .catch(() => {});
  try {
    const sub = await pushSub();
    if (sub) await sub.unsubscribe();
  } catch {}
  settings.push = false;
  saveSettings();
}
async function pushSyncAll() {
  for (const e of events) await pushSchedule(e);
}
let pushChain = Promise.resolve();
const pushQueue = (job) => (pushChain = pushChain.then(job).catch(() => {}));
const pushSchedule = (e) => pushQueue(() => pushScheduleNow(e));
async function pushScheduleNow(e) {
  // baca ulang: acara bisa sudah dihapus atau diubah selagi antre
  e = events.find((x) => x.id === e.id);
  if (!e) return;
  if (!settings.push || !e.reminders || !e.reminders.length) return;
  const t = new Date(e.date).getTime();
  if (!(t > Date.now())) return;
  try {
    const sub = await pushSub();
    if (!sub) return;
    await pushCancel(e);
    const r = await postJSON("api/push-schedule", {
      subscription: sub.toJSON(),
      eventId: e.id,
      title: e.title,
      start: t,
      whenText: fmtDate(e.date),
      reminders: e.reminders,
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const ids = (await r.json()).ids || [];
    const now = events.find((x) => x.id === e.id);
    if (!now) return void (await pushCancel({ pushIds: ids }));
    now.pushIds = ids;
    await dbPut(now);
  } catch (err) {
    console.warn("Jadwal notifikasi latar gagal", err);
  }
}
async function pushCancel(e) {
  if (!e.pushIds || !e.pushIds.length) return;
  try {
    await postJSON("api/push-cancel", { ids: e.pushIds });
  } catch {}
  e.pushIds = [];
}
// Saat aplikasi dibuka: pastikan langganan masih ada. Tidak pernah meminta izin sendiri.
async function pushEnsure() {
  if (
    !settings.push ||
    !pushSupported() ||
    Notification.permission !== "granted"
  )
    return;
  try {
    if (!(await pushSub())) await pushEnable();
  } catch {}
}
async function renderPush() {
  const st = $("#pushState"),
    btn = $("#pushBtn"),
    off = $("#pushOff");
  if (!pushSupported()) {
    st.textContent =
      "Browser ini belum mendukung notifikasi latar. Di iPhone, tambahkan aplikasi ke Layar Utama dulu.";
    btn.hidden = off.hidden = true;
    return;
  }
  btn.hidden = false;
  st.textContent = "Memeriksa notifikasi…";
  const cfg = pushCfg || (await loadPushCfg());
  const sub = await pushSub().catch(() => null);
  if (!cfg.enabled) {
    st.textContent =
      cfg.reason === "noserver"
        ? "Notifikasi latar belum tersedia di alamat ini."
        : cfg.reason === "offline"
          ? "Kamu sedang offline."
          : "Notifikasi latar belum tersedia. Gunakan kalender HP sebagai pengingat.";
    btn.textContent = "Periksa lagi";
    off.hidden = true;
  } else if (settings.push && sub) {
    st.textContent = "Aktif. Pengingat akan sampai walau aplikasi tertutup.";
    btn.textContent = "Sinkronkan ulang pengingat";
    off.hidden = false;
  } else {
    st.textContent = "Siap. Ketuk tombol untuk mengaktifkan.";
    btn.textContent = "Aktifkan notifikasi latar";
    off.hidden = true;
  }
}
$("#pushBtn").onclick = async () => {
  const btn = $("#pushBtn");
  btn.disabled = true;
  try {
    pushCfg = null;
    await loadPushCfg();
    if (pushCfg.enabled) {
      await pushEnable();
      toast("Notifikasi latar aktif.", 3500);
    }
  } catch (err) {
    toast(
      err && err.user ? err.message : "Gagal mengaktifkan notifikasi latar.",
      6500,
    );
  }
  btn.disabled = false;
  renderPush();
};
$("#pushOff").onclick = async () => {
  await pushDisable();
  renderPush();
  toast("Notifikasi latar dimatikan.");
};
function renderNotifScreen() {
  updateNotifRow();
  renderSound();
  renderPush();
}

/* ==================================================================
   MULAI
   ================================================================== */
applyTheme();
renderNav();
renderMenuRows();
loadVersion();
setInterval(tick, 1000);
openDB()
  .then(async (d) => {
    db = d;
    await loadBackground();
    await loadSound();
    await reload();
    await purgeTrash();
    handleShortcut();
    syncClock();
    pushEnsure();
    setTimeout(checkUpdate, 4000);
  })
  .catch(() => {
    $("#main").innerHTML =
      '<div class="empty"><h2>Penyimpanan tidak tersedia</h2><p>Buka lewat https atau http://localhost, dan bukan dari mode privat.</p></div>';
  });

/* ==================================================================
   TEMPLATE ACARA
   ================================================================== */
function templates() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const y = today.getFullYear();
  const next = (fn) => [fn(y), fn(y + 1)].find((d) => d >= today);
  const fixed = (m, d) => next((yy) => new Date(yy, m - 1, d));
  const easter = (yy) => {
    const a = yy % 19,
      b = Math.floor(yy / 100),
      c = yy % 100;
    const h =
      (19 * a +
        b -
        Math.floor(b / 4) -
        Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) +
        15) %
      30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
    const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    return new Date(yy, Math.floor(n / 31) - 1, (n % 31) + 1);
  };
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-civil", {
    month: "numeric",
    day: "numeric",
  });
  const hijri = (m, d) => {
    for (let i = 0; i < 400; i++) {
      const x = new Date(y, today.getMonth(), today.getDate() + i, 12);
      const p = Object.fromEntries(
        fmt.formatToParts(x).map((q) => [q.type, +q.value]),
      );
      if (p.month === m && p.day === d) return x;
    }
  };
  const imlek = [
    [2027, 1, 6],
    [2028, 0, 26],
    [2029, 1, 13],
    [2030, 1, 3],
  ]
    .map((v) => new Date(...v))
    .find((d) => d >= today);
  return [
    ["Tahun Baru", fixed(1, 1)],
    ["Imlek", imlek],
    ["Valentine", fixed(2, 14)],
    ["Isra Mikraj (perkiraan)", hijri(7, 27)],
    ["Awal Ramadan (perkiraan)", hijri(9, 1)],
    ["Idul Fitri (perkiraan)", hijri(10, 1)],
    ["Idul Adha (perkiraan)", hijri(12, 10)],
    ["Paskah", next(easter)],
    ["Hari Kemerdekaan", fixed(8, 17)],
    ["Natal", fixed(12, 25)],
    [
      "Akhir pekan",
      new Date(
        y,
        today.getMonth(),
        today.getDate() + ((6 - today.getDay() + 7) % 7 || 7),
      ),
    ],
  ].filter((t) => t[1]);
}
$("#fTpl").innerHTML =
  '<option value="">Pilih (opsional)</option>' +
  templates()
    .map((t, i) => `<option value="${i}">${t[0]}</option>`)
    .join("");
$("#fTpl").onchange = (ev) => {
  const t = templates()[ev.target.value];
  if (!t || ev.target.value === "") return;
  $("#fName").value = t[0].replace(" (perkiraan)", "");
  $("#fDate").value = localInput(new Date(new Date(t[1]).setHours(9, 0, 0, 0)));
};
$("#form").addEventListener("reset", () => ($("#fTpl").value = ""));
dlg.addEventListener("close", () => ($("#fTpl").value = ""));

/* ==================================================================
   NAVBAR LAYAR LEBAR
   ================================================================== */
document.querySelectorAll("[data-go-nav]").forEach((b) => {
  b.onclick = () => $(`#nav [data-nav="${b.dataset.goNav}"]`)?.click();
});

/* ==================================================================
   BILAH VERTIKAL: TAHAN LALU GESER
   ================================================================== */
(() => {
  const nav = $("#nav"),
    root = document.documentElement;
  const vertical = () =>
    settings.navStyle === "left" || settings.navStyle === "right";
  let timer,
    drag = false,
    start,
    offset,
    moved = false;
  const place = (f) => root.style.setProperty("--vy", `${f * 100}%`);
  place(settings.vfrac ?? 0.5);
  nav.addEventListener("pointerdown", (ev) => {
    if (!vertical()) return;
    moved = false;
    start = [ev.clientX, ev.clientY];
    offset = ev.clientY - nav.getBoundingClientRect().top;
    timer = setTimeout(() => {
      drag = moved = true;
      nav.classList.add("dragging");
      navigator.vibrate?.(20);
    }, 350);
  });
  addEventListener("pointermove", (ev) => {
    if (!drag) {
      if (
        start &&
        Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 10
      )
        clearTimeout(timer);
      return;
    }
    const room = innerHeight - nav.offsetHeight;
    settings.vfrac = Math.min(
      1,
      Math.max(0, (ev.clientY - offset) / (room || 1)),
    );
    place(settings.vfrac);
    const side = ev.clientX < innerWidth / 2 ? "left" : "right";
    if (side !== settings.navStyle) {
      settings.navStyle = root.dataset.nav = side;
      nav.dataset.layout = side;
    }
  });
  const end = () => {
    clearTimeout(timer);
    start = null;
    if (!drag) return;
    drag = false;
    nav.classList.remove("dragging");
    saveSettings();
  };
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
  nav.addEventListener(
    "click",
    (ev) => {
      if (moved) {
        ev.stopPropagation();
        ev.preventDefault();
        moved = false;
      }
    },
    true,
  );
  nav.addEventListener(
    "contextmenu",
    (ev) => vertical() && ev.preventDefault(),
  );
})();

/* ==================================================================
   TOMBOL HAPUS ISI LINK
   ================================================================== */
for (const input of [$("#fLink"), $("#bgLink")]) {
  const wrap = document.createElement("span");
  wrap.className = "clearable";
  input.before(wrap);
  const x = document.createElement("button");
  x.type = "button";
  x.textContent = "✕";
  x.setAttribute("aria-label", "Hapus link");
  wrap.append(input, x);
  x.onclick = () => {
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  };
}

/* ==================================================================
   PRATINJAU BLUR
   ================================================================== */
for (const el of [$("#blurPanel"), $("#blurBg")]) {
  el.addEventListener("pointerdown", () => {
    el.closest("label, div").classList.add("peek-keep");
    document.body.classList.add("peek");
  });
  for (const ev of ["pointerup", "pointercancel", "change", "blur"])
    el.addEventListener(ev, () => {
      document.body.classList.remove("peek");
      $$(".peek-keep").forEach((k) => k.classList.remove("peek-keep"));
    });
}

/* ==================================================================
   TITIK "BELUM DILIHAT"
   ================================================================== */
function markDots() {
  const newLog =
    localStorage.getItem("acedyra-seen-log") !== APP_FALLBACK_VERSION;
  const newTpl = localStorage.getItem("acedyra-seen-tpl") !== "1";
  const update = updateAvailable();
  const set = (sel, on) =>
    $$(sel).forEach((el) => el.classList.toggle("dot", !!on));
  set('[data-nav="menu"], [data-act="menu"]', newLog || update);
  set('[data-nav="add"], [data-act="new"]', newTpl);
  set('#menuRows [data-go="log"] .mt', newLog);
  set('#menuRows [data-go="update"] .mt', update);
  $("#fTpl").closest("label").classList.toggle("baru", newTpl);
}
document.addEventListener(
  "click",
  (ev) => {
    if (ev.target.closest('[data-go="log"]'))
      localStorage.setItem("acedyra-seen-log", APP_FALLBACK_VERSION);
    setTimeout(markDots, 0);
  },
  true,
);
dlg.addEventListener("close", () => {
  localStorage.setItem("acedyra-seen-tpl", "1");
  markDots();
});
setTimeout(markDots, 500);
