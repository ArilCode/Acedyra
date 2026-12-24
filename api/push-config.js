/* GET /api/push-config: apakah server notifikasi sudah diatur, dan kunci publiknya. */
/* ==================================================================
   DEPENDENSI
   ================================================================== */
const { json } = require("./_lib/http");
const { configured } = require("./_lib/qstash");

/* ==================================================================
   LOGIKA UTAMA
   ================================================================== */
module.exports = function handler(req, res) {
  const ok = configured();
  json(
    res,
    200,
    ok
      ? { enabled: true, publicKey: process.env.VAPID_PUBLIC_KEY }
      : { enabled: false, reason: "config" },
  );
};
