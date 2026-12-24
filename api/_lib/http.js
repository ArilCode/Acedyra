/* Pembantu kecil untuk membalas JSON dari Vercel Function. */
/* ==================================================================
   DEPENDENSI
   ================================================================== */
/* ==================================================================
   LOGIKA UTAMA
   ================================================================== */
function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

// Body bisa sudah di-parse oleh Vercel (objek) atau masih teks.
function readJson(req) {
  const b = req.body;
  if (b && typeof b === "object" && !Buffer.isBuffer(b)) return b;
  try {
    return JSON.parse(
      Buffer.isBuffer(b) ? b.toString("utf8") : String(b || ""),
    );
  } catch {
    return null;
  }
}

// Alamat publik aplikasi, dipakai sebagai tujuan panggilan balik QStash.
function publicBase(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, "");
  const host =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    req.headers["x-forwarded-host"] ||
    req.headers.host;
  return `https://${host}`;
}

module.exports = { json, readJson, publicBase };
