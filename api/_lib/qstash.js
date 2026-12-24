/* Pembantu QStash (Upstash): menjadwalkan pesan, membatalkan, dan memeriksa tanda tangan panggilan balik. */
/* ==================================================================
   DEPENDENSI
   ================================================================== */
const crypto = require("node:crypto");

const base = () =>
  (process.env.QSTASH_URL || "https://qstash.upstash.io").replace(/\/$/, "");
const SIX_DAYS = 6 * 24 * 3600; // paket gratis membatasi jeda; pesan yang lebih jauh dijadwalkan ulang bertahap

const configured = () =>
  !!(
    process.env.VAPID_PUBLIC_KEY &&
    process.env.VAPID_PRIVATE_KEY &&
    process.env.QSTASH_TOKEN &&
    process.env.QSTASH_CURRENT_SIGNING_KEY
  );

// notBeforeSec: waktu unix (detik). Dipotong maksimal 6 hari dari sekarang.
/* ==================================================================
   LOGIKA UTAMA
   ================================================================== */
async function publish(destination, body, notBeforeSec) {
  const nowSec = Math.floor(Date.now() / 1000);
  const when = Math.min(Math.max(notBeforeSec, nowSec), nowSec + SIX_DAYS);
  const r = await fetch(`${base()}/v2/publish/${destination}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.QSTASH_TOKEN}`,
      "Content-Type": "application/json",
      "Upstash-Not-Before": String(when),
      "Upstash-Retries": "2",
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`QStash ${r.status}`);
  return (await r.json()).messageId;
}

async function cancel(id) {
  const r = await fetch(`${base()}/v2/messages/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${process.env.QSTASH_TOKEN}` },
  });
  return r.ok;
}

// Memeriksa JWT HS256 dari header Upstash-Signature dengan kunci saat ini atau berikutnya.
function verify(token) {
  const keys = [
    process.env.QSTASH_CURRENT_SIGNING_KEY,
    process.env.QSTASH_NEXT_SIGNING_KEY,
  ].filter(Boolean);
  const parts = String(token || "").split(".");
  if (parts.length !== 3 || !keys.length) return false;
  const [h, p, sig] = parts;
  let header, payload;
  try {
    header = JSON.parse(Buffer.from(h, "base64url").toString());
    payload = JSON.parse(Buffer.from(p, "base64url").toString());
  } catch {
    return false;
  }
  if (header.alg !== "HS256" || payload.iss !== "Upstash") return false;
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && now > payload.exp + 30) return false;
  if (payload.nbf && now + 30 < payload.nbf) return false;
  const given = Buffer.from(sig, "base64url");
  return keys.some((k) => {
    const mac = crypto.createHmac("sha256", k).update(`${h}.${p}`).digest();
    return given.length === mac.length && crypto.timingSafeEqual(given, mac);
  });
}

module.exports = { configured, publish, cancel, verify, SIX_DAYS };
