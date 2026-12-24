/* GET /api/media?url=...&mode=auto|image
   Mengambil foto, GIF, atau video dari sebuah link lalu mengalirkannya ke aplikasi (satu asal, jadi tanpa masalah CORS). */
/* ==================================================================
   DEPENDENSI
   ================================================================== */
const { Readable } = require("node:stream");
const { safeFetch } = require("./_lib/safe-fetch");
const { resolveMedia, UA_WEB } = require("./_lib/resolve");
const { json } = require("./_lib/http");

const MAX_BYTES = 13 * 1024 * 1024; // sama dengan batas di aplikasi (12 MB + sedikit ruang)

/* ==================================================================
   LOGIKA UTAMA
   ================================================================== */
module.exports = async function handler(req, res) {
  try {
    if (req.method !== "GET")
      return json(res, 405, { error: "Metode tidak didukung." });
    const site = req.headers["sec-fetch-site"];
    if (site && site !== "same-origin" && site !== "none")
      return json(res, 403, { error: "Permintaan ditolak." });

    const q = new URL(req.url, "http://localhost").searchParams;
    const input = (q.get("url") || "").trim();
    const mode = q.get("mode") === "image" ? "image" : "auto";
    if (!input) return json(res, 400, { error: "Link kosong." });
    let parsed;
    try {
      parsed = new URL(input);
    } catch {
      return json(res, 400, { error: "Link tidak valid." });
    }
    if (!/^https?:$/.test(parsed.protocol))
      return json(res, 400, {
        error: "Link harus diawali http:// atau https://",
      });

    const info = await resolveMedia(input, mode);
    let note = info.note || "";
    let skippedVideo = false;
    for (const cand of info.candidates) {
      if (mode === "image" && cand.kind === "video") continue;
      let r;
      try {
        r = await safeFetch(cand.url, {
          headers: {
            "User-Agent": UA_WEB,
            Accept: "image/*,video/*,*/*;q=0.5",
            Referer: parsed.origin + "/",
          },
        });
      } catch (e) {
        if (e.user) throw e;
        continue;
      }
      const ct = r.headers.get("content-type") || "";
      const len = Number(r.headers.get("content-length")) || 0;
      if (!r.ok || !/^(image|video)\/|octet-stream/i.test(ct)) {
        await r.body?.cancel().catch(() => {});
        continue;
      }
      if (len > MAX_BYTES) {
        await r.body?.cancel().catch(() => {});
        if (cand.kind === "video") skippedVideo = true;
        continue;
      }
      if (skippedVideo)
        note =
          (note ? note + " " : "") +
          "Videonya terlalu besar, jadi dipakai gambar sampulnya.";
      res.statusCode = 200;
      res.setHeader("Content-Type", ct || "application/octet-stream");
      if (len) res.setHeader("Content-Length", String(len));
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Acedyra-Source", encodeURIComponent(info.source || ""));
      res.setHeader("X-Acedyra-Note", encodeURIComponent(note));
      let n = 0;
      const stream = Readable.fromWeb(r.body);
      stream.on("data", (c) => {
        n += c.length;
        if (n > MAX_BYTES) stream.destroy(new Error("terlalu besar"));
      });
      stream.on("error", () => res.destroy());
      stream.pipe(res);
      return;
    }
    return json(res, 422, {
      error: skippedVideo
        ? "Videonya terlalu besar dan tidak ada gambar sampul. Unduh videonya lalu pilih dari galeri."
        : "Media dari link ini tidak bisa diunduh. Situsnya memblokir pengambilan otomatis atau butuh login. Unduh dulu lalu pilih dari galeri.",
    });
  } catch (e) {
    if (e && e.user) return json(res, e.status || 400, { error: e.message });
    return json(res, 502, {
      error:
        "Link tidak bisa dijangkau dari server. Periksa alamatnya atau coba lagi nanti.",
    });
  }
};
