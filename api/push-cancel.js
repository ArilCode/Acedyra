/* POST /api/push-cancel: membatalkan notifikasi terjadwal. Body: { ids: [messageId] } */
/* ==================================================================
   DEPENDENSI
   ================================================================== */
const { json, readJson } = require("./_lib/http");
const { configured, cancel } = require("./_lib/qstash");

/* ==================================================================
   LOGIKA UTAMA
   ================================================================== */
module.exports = async function handler(req, res) {
  if (req.method !== "POST")
    return json(res, 405, { error: "Metode tidak didukung." });
  if (!configured())
    return json(res, 503, { error: "Server notifikasi belum diatur." });
  const b = readJson(req);
  const ids =
    b && Array.isArray(b.ids)
      ? b.ids
          .filter((x) => typeof x === "string" && /^[\w-]{1,100}$/.test(x))
          .slice(0, 24)
      : [];
  let n = 0;
  for (const id of ids) if (await cancel(id).catch(() => false)) n++;
  json(res, 200, { cancelled: n });
};
