/* Data statis Acedyra: gaya, batas unggah, palet gradien, info, dan perubahan log. */

const APP_FALLBACK_VERSION = "V5.1.2";

/* Gaya tampilan. themeColor = warna bar status browser untuk mode siang / malam. */
/* ==================================================================
   DAFTAR GAYA TAMPILAN
   ================================================================== */
const STYLES = [
  {
    id: "glass",
    name: "Liquid Glass",
    desc: "Kaca bening berkilau. Bawaan.",
    swatch: ["#6f98ff", "#ffd27a", "#c48cff"],
    themeColor: { light: "#e8edff", dark: "#0b1020" },
  },
  {
    id: "neon",
    name: "Neon",
    desc: "Garis menyala dengan cahaya cyan, magenta, dan lime.",
    swatch: ["#00f0ff", "#ff2bd6", "#b6ff3c"],
    themeColor: { light: "#f3f0ff", dark: "#05060f" },
  },
  {
    id: "cookies",
    name: "Cookies",
    desc: "Biskuit hangat dengan serpihan cokelat.",
    swatch: ["#e2b67a", "#5a3720", "#f2b949"],
    themeColor: { light: "#f7e9d3", dark: "#2a1810" },
  },
  {
    id: "neumorphism",
    name: "Neumorphism",
    desc: "Soft UI abu-kebiruan, timbul dan tenggelam.",
    swatch: ["#e0e5ec", "#a3b1c6", "#4a6cf7"],
    themeColor: { light: "#e0e5ec", dark: "#2b2f3a" },
  },
  {
    id: "clay",
    name: "Claymorphism",
    desc: "Bentuk 3D gembul warna permen pastel.",
    swatch: ["#ffb3d9", "#c9b6ff", "#9ee6d0"],
    themeColor: { light: "#fde7f3", dark: "#241a3d" },
  },
  {
    id: "brutalism",
    name: "Neo-Brutalism",
    desc: "Blok terang, garis hitam tebal, bayangan keras.",
    swatch: ["#ffe14d", "#ff8fc8", "#b6f23c"],
    themeColor: { light: "#fff4cf", dark: "#141414" },
  },
  {
    id: "cyberpunk",
    name: "Cyberpunk Glitch",
    desc: "Hitam-ungu malam, neon kuning, magenta, cyan.",
    swatch: ["#fcee0a", "#ff2a6d", "#05d9e8"],
    themeColor: { light: "#efe8ff", dark: "#0a0412" },
  },
  {
    id: "win95",
    name: "Windows 95",
    desc: "Wallpaper teal, jendela abu-abu, taskbar Start.",
    swatch: ["#008080", "#c0c0c0", "#000080"],
    themeColor: { light: "#008080", dark: "#003c3c" },
  },
  {
    id: "material",
    name: "Material You",
    desc: "Krem-mint, kartu hijau limau membulat.",
    swatch: ["#f3f6e4", "#4f6b1f", "#cfe86a"],
    themeColor: { light: "#f3f6e4", dark: "#14180d" },
  },
  {
    id: "terminal",
    name: "Terminal",
    desc: "CRT hitam, teks hijau menyala.",
    swatch: ["#001504", "#4dff7a", "#0a5a22"],
    themeColor: { light: "#001504", dark: "#000800" },
  },
  {
    id: "handdrawn",
    name: "Hand-drawn",
    desc: "Kertas bergaris dan coretan pena.",
    swatch: ["#fdfbf2", "#2f55c8", "#fff07a"],
    themeColor: { light: "#fdfbf2", dark: "#202126" },
  },
  {
    id: "y2k",
    name: "Y2K Chrome",
    desc: "Biru es metalik dan gel mengkilap.",
    swatch: ["#d9ecfb", "#0a6fe0", "#a9d6ff"],
    themeColor: { light: "#d9ecfb", dark: "#0b1a2e" },
  },
  {
    id: "bauhaus",
    name: "Bauhaus",
    desc: "Bentuk geometris, merah-biru-kuning.",
    swatch: ["#f4ecd8", "#1f4fbf", "#f2c230"],
    themeColor: { light: "#f4ecd8", dark: "#171717" },
  },
  {
    id: "pixel",
    name: "Pixel Art",
    desc: "8-bit ungu gelap, bingkai bertangga.",
    swatch: ["#e9ddff", "#6a2fd0", "#ffd84d"],
    themeColor: { light: "#e9ddff", dark: "#1b1030" },
  },
  {
    id: "aurora",
    name: "Aurora Gradient",
    desc: "Pastel terang dengan cahaya aurora.",
    swatch: ["#f5f3ff", "#6a4df0", "#d8d0ff"],
    themeColor: { light: "#f5f3ff", dark: "#0e0c22" },
  },
  {
    id: "vapor",
    name: "Vaporwave",
    desc: "Langit ungu, matahari retro, neon.",
    swatch: ["#ffd6f3", "#b0149a", "#8ff4ff"],
    themeColor: { light: "#ffd6f3", dark: "#1c0a3d" },
  },
  {
    id: "manga",
    name: "Manga",
    desc: "Panel komik hitam-putih beraksen merah.",
    swatch: ["#ffffff", "#d5121f", "#ffd9dc"],
    themeColor: { light: "#ffffff", dark: "#111111" },
  },
];

/* Syarat unggah foto, GIF, dan video (acara maupun latar belakang). */
/* ==================================================================
   BATAS UNGGAH MEDIA
   ================================================================== */
const LIMITS = {
  minLong: 640, // sisi terpanjang minimal (px)
  minShort: 360, // sisi terpendek minimal (px)
  imageMB: 10,
  gifMB: 8,
  gifSec: 10,
  videoMB: 12,
  videoSec: 10,
};
const LIMITS_TEXT =
  `Foto minimal ${LIMITS.minLong}×${LIMITS.minShort} px, maksimal ${LIMITS.imageMB} MB (foto lebih besar, sampai 40 MB, otomatis dikecilkan). ` +
  `GIF maksimal ${LIMITS.gifMB} MB dan ${LIMITS.gifSec} detik. ` +
  `Video MP4 atau WebM maksimal ${LIMITS.videoMB} MB dan ${LIMITS.videoSec} detik; yang lebih panjang dipotong otomatis (tanpa suara).`;

/* Nada notifikasi bawaan. Dibuat langsung oleh browser (tanpa file), jadi ringan dan jalan offline. */
/* ==================================================================
   SUARA NOTIFIKASI
   ================================================================== */
const SOUNDS = [
  { id: "lonceng", name: "Lonceng", desc: "Dentang lembut yang menggema." },
  { id: "chime", name: "Chime", desc: "Tiga nada naik yang ceria." },
  { id: "ping", name: "Ping", desc: "Satu bunyi pendek dan jernih." },
  { id: "pelan", name: "Pelan", desc: "Dua nada halus, tidak mengagetkan." },
  { id: "tetes", name: "Tetes air", desc: "Bunyi tetesan yang menurun." },
  {
    id: "alarm",
    name: "Alarm",
    desc: "Tiga bunyi tegas supaya tidak terlewat.",
  },
];
const SOUND_LIMITS = { mb: 2, sec: 15 };

/* Palet gradien untuk kartu tanpa foto: [warna 1, warna 2, warna 3]. */
const GRADIENTS = [
  ["#FF9A8B", "#FF6A88", "#FFC3A0"],
  ["#2193B0", "#6DD5ED", "#B2FEFA"],
  ["#00C9FF", "#92FE9D", "#00B4DB"],
  ["#A18CD1", "#FBC2EB", "#8EC5FC"],
  ["#F6D365", "#FDA085", "#FF9966"],
  ["#667EEA", "#764BA2", "#F093FB"],
  ["#43E97B", "#38F9D7", "#84FAB0"],
  ["#F5576C", "#F093FB", "#FFB199"],
  ["#3A1C71", "#D76D77", "#FFAF7B"],
  ["#C6EA8D", "#FE90AF", "#FFD3A5"],
  ["#134E5E", "#71B280", "#A8E6CF"],
  ["#FF9A9E", "#FAD0C4", "#A1C4FD"],
  ["#4776E6", "#8E54E9", "#F3A8FF"],
  ["#FF758C", "#FF7EB3", "#FFC371"],
];

function gradientCSS(i) {
  const [a, b, c] = GRADIENTS[i % GRADIENTS.length];
  return (
    `radial-gradient(120% 90% at 12% 8%, ${c}cc 0, transparent 58%),` +
    `radial-gradient(90% 80% at 92% 96%, ${a}d9 0, transparent 62%),` +
    `linear-gradient(140deg, ${a}, ${b})`
  );
}

/* ==================================================================
   ISI MENU INFORMASI
   ================================================================== */
const INFO = [
  {
    title: "Kegunaan",
    body: [
      "Acedyra menghitung mundur menuju hari penting: ulang tahun, wisuda, liburan, pernikahan, ujian, peluncuran, atau apa pun yang kamu tunggu-tunggu.",
      "Setiap acara bisa diberi foto, GIF, atau video, lalu dijadikan kartu cantik berukuran story untuk dibagikan.",
      "Aplikasi ini dibuat atas permintaan seorang sahabat yang membutuhkan penghitungan mundur kalender.",
    ],
  },
  {
    title: "Cara menggunakan",
    steps: [
      "Ketuk Tambah, isi nama acara, tanggal, dan jam.",
      "Tambahkan foto, GIF, atau video dari galeri atau dari link (YouTube, Google, X, Instagram, TikTok, Facebook, Reddit, Pinterest, dan lainnya). Medianya tersimpan di perangkat, jadi tetap tampil saat offline.",
      "Pilih pengingat (5 menit, 1 jam, 1 hari, atau custom) lalu simpan.",
      "Ketuk Bagikan di acara untuk membuat kartu story beserta tautan aplikasi, atau Unduh kartu untuk menyimpannya.",
      "Buka Menu untuk mengganti gaya, mode siang atau malam, latar belakang, dan tata letak tombol.",
      "Pasang aplikasi lewat Menu supaya bisa dibuka seperti aplikasi biasa, termasuk tanpa internet.",
      "Acara yang dihapus masuk Sampah dan bisa dipulihkan sebelum dihapus permanen.",
    ],
  },
  {
    title: "Aman atau berbahaya?",
    body: [
      "Aman untuk dipakai. Tidak ada akun, tidak ada pelacakan, dan acara serta fotomu disimpan di perangkatmu sendiri.",
    ],
    steps: [
      "Kalau data browser dihapus atau aplikasi dilepas, acaramu ikut hilang. Cadangkan lewat Menu, Data.",
      "Link yang kamu tempel diteruskan ke layanan online Acedyra untuk diambil gambarnya atau videonya, lalu langsung dikirim kembali ke perangkatmu. Aplikasi tidak menyimpan link itu. Kalau layanan itu tidak tersedia, browser mencoba langsung atau lewat layanan proxy gambar publik (wsrv.nl).",
      "Notifikasi saat aplikasi tertutup bersifat opsional dan dikirim lewat layanan online. Layanan itu menerima alamat langganan notifikasi perangkatmu, judul acara, dan waktu pengingat.",
      "Jangan menaruh data rahasia di nama atau catatan acara, karena bisa terlihat di layar, notifikasi, dan kartu yang dibagikan.",
      "Latar atau foto berupa video dan GIF lebih boros baterai dan kuota penyimpanan.",
      "Pengingat yang pasti berbunyi saat aplikasi tertutup adalah lewat kalender HP (.ics).",
    ],
  },
  {
    title: "Inspirasi penggunaan",
    steps: [
      "Hari ulang tahun dan hari jadi, lengkap dengan foto berdua.",
      "Tanggal wisuda, sidang, atau ujian penting.",
      "Liburan dan tiket perjalanan, dengan video singkat tujuan.",
      "Hari pernikahan, lamaran, atau acara keluarga.",
      "Rilis produk, peluncuran proyek, atau tenggat kerja.",
      "Menunggu kelahiran, mudik, atau pertemuan dengan orang tersayang.",
      "Target pribadi seperti lomba lari, tahun baru, atau akhir masa kontrak.",
    ],
  },
  {
    title: "Kekurangan",
    body: ["Ini hal yang perlu kamu tahu supaya tidak kaget:"],
    steps: [
      "Acara dan foto hanya tersimpan di HP ini. Kalau aplikasi dihapus atau data browser dibersihkan, semuanya hilang. Cadangkan secara berkala.",
      "Acara tidak otomatis pindah atau sama di HP lain. Pakai cadangan untuk memindahkannya.",
      "Notifikasi bisa terlambat atau tidak muncul, terutama saat tidak ada internet. Untuk acara penting, tambahkan juga ke kalender HP.",
      "Link dari Instagram, Google, dan situs lain kadang gagal diambil. Kalau gagal, unduh fotonya lalu pilih dari galeri.",
      "Video dan GIF panjang dipotong jadi 10 detik pertama, dan hasil potongannya tanpa suara. Di sebagian HP pemotongan tidak berjalan.",
      "Tanggal hari raya pada template bisa berbeda dari ketetapan resmi. Periksa lagi sebelum menyimpan.",
    ],
  },
];

/* ==================================================================
   RIWAYAT PERUBAHAN
   ================================================================== */
const CHANGELOG = [
  {
    v: "5.1.2",
    title: "Titik penanda",
    items: ["Titik merah kini juga muncul di bagian yang dimaksud."],
  },
  {
    v: "5.1.1",
    title: "Perbaikan tampilan",
    items: [
      "Garis bingkai yang salah di menu sudah hilang.",
      "Tombol bulan di kalender tidak lagi turun ke bawah.",
    ],
  },
  {
    v: "5.1.0",
    title: "Hapus link dan geser bilah",
    items: [
      "Tombol silang untuk mengosongkan kolom link.",
      "Bilah vertikal dipindah dengan tahan lalu geser.",
    ],
  },
  {
    v: "5.0.0",
    title: "Pembaruan besar",
    items: [
      "9 gaya tampilan baru, animasi, ikon timbul, dan ikon aplikasi yang lebih tajam.",
      "Template hari besar dengan tanggal terisi otomatis.",
      "Kalender dimulai dari Minggu, dengan Minggu merah dan Jumat hijau.",
      "Menu lebih rapi, ada titik penanda, dan blur bisa dilihat langsung.",
      "Posisi bilah vertikal bisa diatur, dan tampilan layar lebar lebih lega.",
      "Simpan dan hapus acara lebih cepat.",
      "Video dan GIF panjang dipotong otomatis, dan foto besar dikecilkan.",
      "Link Google Gambar lebih sering berhasil.",
      "Menu Informasi kini menjelaskan juga kekurangan aplikasi.",
    ],
  },
  {
    v: "4.1.0",
    title: "Link media, suara, dan update",
    items: [
      "Foto atau video bisa diambil dari lebih banyak situs.",
      "Suara notifikasi bisa dipilih, termasuk dari file sendiri.",
      "Aplikasi bisa memperbarui diri dari menu.",
      "Notifikasi saat aplikasi tertutup.",
      "Halaman Acara dan Kalender dipisah, serta beberapa tampilan diperbaiki.",
    ],
  },
  {
    v: "4.0.0",
    title: "Acedyra",
    items: [
      "Aplikasi bernama Acedyra.",
      "8 gaya tampilan dan mode siang atau malam.",
      "Latar belakang sendiri dan blur yang bisa diatur.",
      "Foto, GIF, atau video pada acara.",
      "Sampah untuk memulihkan acara yang terhapus.",
      "Letak tombol bisa dipilih.",
    ],
  },
  {
    v: "3.1.0",
    title: "Pengingat",
    items: ["Pengingat per acara dan simpan ke kalender HP."],
  },
  {
    v: "3.0.0",
    title: "Tampilan kaca",
    items: ["Tampilan diganti ke gaya Liquid Glass."],
  },
  {
    v: "2.0.0",
    title: "Navbar dan menu",
    items: [
      "Navbar, bilah tombol, dan menu.",
      "Cadangkan dan pulihkan lewat menu.",
    ],
  },
  {
    v: "1.1.1",
    title: "Perbaikan kartu",
    items: [
      "Kartu tetap jadi walau foto bermasalah, dan tombol Bagikan lebih andal.",
    ],
  },
  {
    v: "1.1.0",
    title: "Kartu story",
    items: ["Kartu acara bisa diunduh dan dibagikan."],
  },
  {
    v: "1.0.0",
    title: "Rilis pertama",
    items: [
      "Hitung mundur, kalender, dan foto acara.",
      "Bisa dipasang di HP dan dipakai offline.",
    ],
  },
];
