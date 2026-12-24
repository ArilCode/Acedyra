/* Mengubah link halaman (YouTube, X, TikTok, Instagram, Reddit, Pinterest, Google, dll) menjadi
   daftar kandidat alamat media. Kandidat dicoba berurutan sampai ada yang berhasil diunduh. */
/* ==================================================================
   DEPENDENSI
   ================================================================== */
const { safeFetch, readText } = require("./safe-fetch");

const UA_BOT =
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";
const UA_WEB =
  "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
const EXT_IMG = /\.(jpe?g|png|webp|gif|avif|bmp)(\?|#|$)/i;
const EXT_VID = /\.(mp4|webm|m4v|mov)(\?|#|$)/i;

const stripHost = (h) =>
  h.toLowerCase().replace(/^(www|m|mobile|old|new|web)\./, "");
const hostIs = (h, ...names) =>
  names.some((n) => h === n || h.endsWith("." + n));

/* ==================================================================
   LOGIKA UTAMA
   ================================================================== */
function youtubeId(u) {
  const h = stripHost(u.hostname);
  if (h === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
  if (!hostIs(h, "youtube.com", "youtube-nocookie.com")) return null;
  if (u.pathname === "/watch") return u.searchParams.get("v");
  const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{6,})/);
  return m ? m[1] : null;
}

const decodeEntities = (t) =>
  t
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

// Membaca tag <meta property="og:..."> dari HTML (urutan atribut bebas).
function metaTags(html) {
  const out = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const key = (tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i) ||
      [])[1];
    const val = (tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i) || [])[1];
    if (key && val != null && !(key.toLowerCase() in out))
      out[key.toLowerCase()] = decodeEntities(val);
  }
  return out;
}
function ogCandidates(html, base, mode) {
  const m = metaTags(html);
  const abs = (v) => {
    try {
      return new URL(v, base).toString();
    } catch {
      return null;
    }
  };
  const list = [];
  if (mode !== "image") {
    for (const k of ["og:video:secure_url", "og:video:url", "og:video"]) {
      const v = m[k] && abs(m[k]);
      if (v && (EXT_VID.test(v) || /video\//.test(m["og:video:type"] || "")))
        list.push({ url: v, kind: "video" });
    }
  }
  for (const k of [
    "og:image:secure_url",
    "og:image:url",
    "og:image",
    "twitter:image",
    "twitter:image:src",
  ]) {
    const v = m[k] && abs(m[k]);
    if (v) list.push({ url: v, kind: "image" });
  }
  return list;
}

async function getJson(f, url, headers = {}) {
  const res = await f.safeFetch(url, {
    headers: { "User-Agent": UA_WEB, Accept: "application/json", ...headers },
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return JSON.parse(await f.readText(res, 2_000_000));
}

async function resolveMedia(input, mode = "auto", f = { safeFetch, readText }) {
  const u = new URL(input);
  const host = stripHost(u.hostname);
  const q = u.searchParams;

  // Google: hasil pencarian gambar menyimpan alamat aslinya di parameter imgurl
  if (hostIs(host, "google.com") || /^google\.[a-z.]+$/.test(host)) {
    const img = q.get("imgurl") || "";
    const ref = q.get("imgrefurl") || "";
    if (/^https?:/.test(img)) {
      const candidates = [{ url: img, kind: "image" }];
      const ig = ref.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel)\/([\w-]+)/);
      if (ig)
        candidates.unshift({
          url: `https://www.instagram.com/p/${ig[1]}/media/?size=l`,
          kind: "image",
        });
      if (/^https?:/.test(ref)) {
        const page = await resolveMedia(ref, "image", f).catch(() => null);
        if (page) candidates.push(...page.candidates);
      }
      return { source: "Google Gambar", candidates, note: "" };
    }
    const dest = q.get("url") || q.get("q");
    if (u.pathname === "/url" && /^https?:/.test(dest || ""))
      return resolveMedia(dest, mode, f);
  }

  // YouTube: video tidak boleh diunduh, jadi hanya gambar sampul
  const yt = youtubeId(u);
  if (yt)
    return {
      source: "YouTube",
      candidates: ["maxresdefault", "sddefault", "hqdefault"].map((n) => ({
        url: `https://i.ytimg.com/vi/${yt}/${n}.jpg`,
        kind: "image",
      })),
      note: "YouTube tidak mengizinkan unduh video, jadi dipakai gambar sampulnya.",
    };

  // X / Twitter lewat layanan fxtwitter
  if (hostIs(host, "twitter.com", "x.com", "fxtwitter.com", "vxtwitter.com")) {
    const m = u.pathname.match(/^\/([\w]+)\/status(?:es)?\/(\d+)/);
    if (m) {
      try {
        const j = await getJson(
          f,
          `https://api.fxtwitter.com/${m[1]}/status/${m[2]}`,
        );
        const media = (j.tweet && j.tweet.media) || {};
        const c = [];
        for (const v of media.videos || []) {
          if (mode !== "image" && v.url) c.push({ url: v.url, kind: "video" });
          if (v.thumbnail_url) c.push({ url: v.thumbnail_url, kind: "image" });
        }
        for (const p of media.photos || [])
          if (p.url) c.push({ url: p.url, kind: "image" });
        if (c.length) return { source: "X", candidates: c, note: "" };
      } catch {}
    }
  }

  // TikTok lewat oEmbed publik: hanya gambar sampul
  if (hostIs(host, "tiktok.com")) {
    try {
      const j = await getJson(
        f,
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(input)}`,
      );
      if (j.thumbnail_url)
        return {
          source: "TikTok",
          candidates: [{ url: j.thumbnail_url, kind: "image" }],
          note: "TikTok tidak mengizinkan unduh video, jadi dipakai gambar sampulnya.",
        };
    } catch {}
  }

  // Reddit lewat JSON publik
  if (hostIs(host, "reddit.com") && /\/comments\//.test(u.pathname)) {
    try {
      const j = await getJson(
        f,
        `https://www.reddit.com${u.pathname.replace(/\/$/, "")}.json?raw_json=1`,
      );
      const d = j[0].data.children[0].data;
      const c = [];
      const rv = d.media && d.media.reddit_video;
      if (rv && mode !== "image" && rv.fallback_url)
        c.push({ url: rv.fallback_url, kind: "video" });
      if (d.is_gallery && d.media_metadata) {
        const first = Object.values(d.media_metadata).find(
          (x) => x.s && (x.s.u || x.s.gif),
        );
        if (first) c.push({ url: first.s.u || first.s.gif, kind: "image" });
      }
      if (EXT_IMG.test(d.url_overridden_by_dest || ""))
        c.push({ url: d.url_overridden_by_dest, kind: "image" });
      const pv = d.preview && d.preview.images && d.preview.images[0];
      if (pv && pv.source) c.push({ url: pv.source.url, kind: "image" });
      if (d.thumbnail && /^https?:/.test(d.thumbnail))
        c.push({ url: d.thumbnail, kind: "image" });
      if (c.length)
        return {
          source: "Reddit",
          candidates: c,
          note: rv ? "Video Reddit tidak punya suara." : "",
        };
    } catch {}
  }

  // Link langsung ke file gambar atau video
  if (EXT_IMG.test(u.pathname + u.search) || EXT_VID.test(u.pathname)) {
    const kind = EXT_VID.test(u.pathname) ? "video" : "image";
    return { source: u.hostname, candidates: [{ url: input, kind }], note: "" };
  }

  // Halaman lain (Instagram, Facebook, Pinterest, blog, dll): baca tag pratinjau (og:image, og:video)
  const res = await f.safeFetch(input, {
    headers: { "User-Agent": UA_BOT, Accept: "text/html,*/*" },
  });
  const ct = res.headers.get("content-type") || "";
  if (/^(image|video)\//i.test(ct)) {
    await res.body?.cancel().catch(() => {});
    return {
      source: u.hostname,
      candidates: [
        {
          url: res.finalUrl || input,
          kind: /^video/i.test(ct) ? "video" : "image",
        },
      ],
      note: "",
    };
  }
  if (!res.ok)
    throw Object.assign(
      new Error(
        `Situs menolak permintaan (kode ${res.status}). Biasanya karena butuh login atau memblokir pengambilan otomatis.`,
      ),
      { user: true, status: 502 },
    );
  const html = await f.readText(res);
  const c = ogCandidates(html, res.finalUrl || input, mode);
  if (!c.length)
    throw Object.assign(
      new Error(
        "Tidak ada gambar atau video yang bisa diambil dari halaman ini. Mungkin butuh login atau situsnya memblokir pengambilan otomatis.",
      ),
      { user: true, status: 422 },
    );
  const label = hostIs(host, "instagram.com")
    ? "Instagram"
    : hostIs(host, "facebook.com", "fb.watch", "fb.com")
      ? "Facebook"
      : hostIs(host, "pinterest.com", "pin.it")
        ? "Pinterest"
        : u.hostname;
  return {
    source: label,
    candidates: c,
    note: c[0].kind === "image" ? "Diambil dari gambar pratinjau halaman." : "",
  };
}

module.exports = {
  resolveMedia,
  youtubeId,
  metaTags,
  ogCandidates,
  UA_WEB,
  UA_BOT,
};
