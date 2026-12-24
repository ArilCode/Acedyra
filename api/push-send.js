/* POST /api/push-send: dipanggil QStash pada waktu pengingat. Mengirim Web Push ke perangkat.
   Bila dipanggil terlalu awal (pesan dijadwalkan bertahap), pesan dijadwalkan ulang. */
/* ==================================================================
   DEPENDENSI
   ================================================================== */
const webpush = require("web-push");
const { json, readJson, publicBase } = require("./_lib/http");
const { configured, publish, verify } = require("./_lib/qstash");

/* ==================================================================
   LOGIKA UTAMA
   ================================================================== */
module.exports = async function handler(req, res) {
  if (req.method !== "POST")
    return json(res, 405, { error: "Metode tidak didukung." });
  if (!configured())
    return json(res, 503, { error: "Server notifikasi belum diatur." });
  if (!verify(req.headers["upstash-signature"]))
    return json(res, 401, { error: "Tanda tangan tidak valid." });
  const b = readJson(req);
  if (!b || !b.sub || !b.sub.endpoint)
    return json(res, 400, { error: "Data tidak valid." });

  if (Number(b.fireAt) - Date.now() > 45000) {
    await publish(
      `${publicBase(req)}/api/push-send`,
      b,
      Math.floor(b.fireAt / 1000),
    );
    return json(res, 200, { requeued: true });
  }
  try {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:arilhidayat202@gmail.com",
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY,
    );
    await webpush.sendNotification(
      b.sub,
      JSON.stringify({
        title: String(b.title || "Acedyra").slice(0, 120),
        body: String(b.body || "").slice(0, 200),
        tag: b.tag,
      }),
      { TTL: 3600, urgency: "high" },
    );
    return json(res, 200, { sent: true });
  } catch (e) {
    // langganan sudah tidak berlaku: jangan diulang
    if (e && (e.statusCode === 404 || e.statusCode === 410))
      return json(res, 200, { gone: true });
    return json(res, 500, { error: "Gagal mengirim notifikasi." });
  }
};
