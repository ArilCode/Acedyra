/* POST /api/push-schedule: menjadwalkan notifikasi untuk satu acara lewat QStash.
   Body: { subscription, eventId, title, start (ms), whenText, reminders: [menit sebelum acara] } */
/* ==================================================================
   DEPENDENSI
   ================================================================== */
const { json, readJson, publicBase } = require("./_lib/http");
const { configured, publish } = require("./_lib/qstash");

// Hanya layanan push resmi browser yang boleh dijadikan tujuan.
const PUSH_HOSTS =
  /(^|\.)(fcm\.googleapis\.com|android\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/i;

const label = (m) =>
  m % 1440 === 0
    ? `${m / 1440} hari`
    : m % 60 === 0
      ? `${m / 60} jam`
      : `${m} menit`;

/* ==================================================================
   LOGIKA UTAMA
   ================================================================== */
function validSub(s) {
  if (!s || typeof s.endpoint !== "string" || s.endpoint.length > 1000)
    return false;
  let u;
  try {
    u = new URL(s.endpoint);
  } catch {
    return false;
  }
  return (
    u.protocol === "https:" &&
    PUSH_HOSTS.test(u.hostname) &&
    s.keys &&
    typeof s.keys.p256dh === "string" &&
    typeof s.keys.auth === "string"
  );
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST")
    return json(res, 405, { error: "Metode tidak didukung." });
  if (!configured())
    return json(res, 503, { error: "Server notifikasi belum diatur." });
  const b = readJson(req);
  if (!b || !validSub(b.subscription))
    return json(res, 400, { error: "Langganan notifikasi tidak valid." });
  const start = Number(b.start);
  const reminders = Array.isArray(b.reminders)
    ? [...new Set(b.reminders.map(Number))]
        .filter((m) => Number.isInteger(m) && m >= 1 && m <= 525600)
        .slice(0, 12)
    : [];
  if (
    !(start > 0) ||
    !reminders.length ||
    typeof b.title !== "string" ||
    typeof b.eventId !== "string"
  )
    return json(res, 400, { error: "Data acara tidak valid." });
  const title = b.title.slice(0, 120);
  const whenText = String(b.whenText || "").slice(0, 120);
  const dest = `${publicBase(req)}/api/push-send`;
  const now = Date.now();
  const ids = [];
  try {
    for (const m of reminders) {
      const fireAt = start - m * 60000;
      if (fireAt <= now + 5000 || fireAt > now + 400 * 864e5) continue;
      const id = await publish(
        dest,
        {
          sub: b.subscription,
          title,
          body: `${label(m)} lagi${whenText ? " · " + whenText : ""}`,
          tag: `acedyra-${b.eventId.slice(0, 64)}`,
          fireAt,
        },
        Math.floor(fireAt / 1000),
      );
      ids.push(id);
    }
  } catch (e) {
    return json(res, 502, {
      error: "Gagal menjadwalkan di QStash. Periksa token dan alamat QStash.",
      ids,
    });
  }
  json(res, 200, { ids });
};
