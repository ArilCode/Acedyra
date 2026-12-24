/* fetch yang aman dari SSRF: menolak alamat internal, memeriksa ulang setiap pengalihan,
   dan memeriksa IP saat sambungan dibuat (mencegah DNS rebinding). */
/* ==================================================================
   DEPENDENSI
   ================================================================== */
const dns = require("node:dns");
const net = require("node:net");
const { Agent, fetch: ufetch } = require("undici");

/* ==================================================================
   LOGIKA UTAMA
   ================================================================== */
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  const x = ip.toLowerCase();
  if (x === "::" || x === "::1") return true;
  if (/^(fc|fd|fe[89ab])/.test(x)) return true;
  const m = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  return m ? isPrivateIp(m[1]) : false;
}
const allowPrivate = () => process.env.ACEDYRA_ALLOW_PRIVATE === "1"; // hanya untuk pengujian lokal

function checkUrl(u) {
  if (!/^https?:$/.test(u.protocol))
    throw userError("Link harus diawali http:// atau https://");
  const h = u.hostname.toLowerCase();
  if (allowPrivate()) return;
  if (
    h === "localhost" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h.endsWith(".localhost")
  )
    throw userError("Alamat ini tidak diizinkan.");
  if (
    net.isIP(h.replace(/^\[|\]$/g, "")) &&
    isPrivateIp(h.replace(/^\[|\]$/g, ""))
  )
    throw userError("Alamat ini tidak diizinkan.");
}
function userError(message, status = 400) {
  return Object.assign(new Error(message), { user: true, status });
}

const agent = new Agent({
  connect: {
    lookup(hostname, options, cb) {
      dns.lookup(hostname, { ...options, all: true }, (err, addrs) => {
        if (err) return cb(err);
        const ok = allowPrivate()
          ? addrs
          : addrs.filter((a) => !isPrivateIp(a.address));
        if (!ok.length) return cb(userError("Alamat tujuan tidak diizinkan."));
        if (options && options.all) return cb(null, ok);
        cb(null, ok[0].address, ok[0].family);
      });
    },
  },
});

async function safeFetch(
  url,
  { headers = {}, timeoutMs = 9000, maxRedirects = 5 } = {},
) {
  let u = new URL(url);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    for (let i = 0; i <= maxRedirects; i++) {
      checkUrl(u);
      const res = await ufetch(u, {
        headers,
        redirect: "manual",
        dispatcher: agent,
        signal: ctl.signal,
      });
      if (
        res.status >= 300 &&
        res.status < 400 &&
        res.headers.get("location")
      ) {
        await res.body?.cancel().catch(() => {});
        u = new URL(res.headers.get("location"), u);
        continue;
      }
      res.finalUrl = u.toString();
      clearTimeout(timer); // batas waktu hanya sampai header diterima; isi file boleh mengalir lebih lama
      return res;
    }
    throw userError("Terlalu banyak pengalihan di link ini.");
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
}

// Membaca teks dengan batas ukuran (untuk halaman HTML).
async function readText(res, maxBytes = 1_500_000) {
  const chunks = [];
  let n = 0;
  for await (const c of res.body) {
    n += c.length;
    chunks.push(c);
    if (n >= maxBytes) break;
  }
  res.body?.cancel?.().catch(() => {});
  return Buffer.concat(chunks).toString("utf8");
}

module.exports = { safeFetch, readText, isPrivateIp, userError };
