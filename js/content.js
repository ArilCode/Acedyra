/* Data statis Acedyra: gaya, batas unggah, palet gradien, info, dan perubahan log. */

const APP_NAME = "Acedyra";
const APP_FALLBACK_VERSION = "V8.4.0";

/* Gaya tampilan. themeColor = warna bar status browser untuk mode siang / malam. */
const STYLES = [
  // gaya pertama tetap bawaan; gaya baru ditambahkan di akhir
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
  { id: "material", name: "Material You", desc: "Krem-mint, kartu hijau limau membulat.", swatch: ["#f3f6e4", "#4f6b1f", "#cfe86a"], themeColor: { light: "#f3f6e4", dark: "#14180d" } },
  { id: "terminal", name: "Terminal", desc: "CRT hitam, teks hijau menyala.", swatch: ["#001504", "#4dff7a", "#0a5a22"], themeColor: { light: "#001504", dark: "#000800" } },
  { id: "handdrawn", name: "Hand-drawn", desc: "Kertas bergaris dan coretan pena.", swatch: ["#fdfbf2", "#2f55c8", "#fff07a"], themeColor: { light: "#fdfbf2", dark: "#202126" } },
  { id: "y2k", name: "Y2K Chrome", desc: "Biru es metalik dan gel mengkilap.", swatch: ["#d9ecfb", "#0a6fe0", "#a9d6ff"], themeColor: { light: "#d9ecfb", dark: "#0b1a2e" } },
  { id: "bauhaus", name: "Bauhaus", desc: "Bentuk geometris, merah-biru-kuning.", swatch: ["#f4ecd8", "#1f4fbf", "#f2c230"], themeColor: { light: "#f4ecd8", dark: "#171717" } },
  { id: "pixel", name: "Pixel Art", desc: "8-bit ungu gelap, bingkai bertangga.", swatch: ["#e9ddff", "#6a2fd0", "#ffd84d"], themeColor: { light: "#e9ddff", dark: "#1b1030" } },
  { id: "aurora", name: "Aurora Gradient", desc: "Pastel terang dengan cahaya aurora.", swatch: ["#f5f3ff", "#6a4df0", "#d8d0ff"], themeColor: { light: "#f5f3ff", dark: "#0e0c22" } },
  { id: "vapor", name: "Vaporwave", desc: "Langit ungu, matahari retro, neon.", swatch: ["#ffd6f3", "#b0149a", "#8ff4ff"], themeColor: { light: "#ffd6f3", dark: "#1c0a3d" } },
  { id: "manga", name: "Manga", desc: "Panel komik hitam-putih beraksen merah.", swatch: ["#ffffff", "#d5121f", "#ffd9dc"], themeColor: { light: "#ffffff", dark: "#111111" } },
];

/* Syarat unggah foto, GIF, dan video (acara maupun latar belakang). */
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
];

const CHANGELOG = [
  { v: "8.4.0", title: "Penyempurnaan", items: ["GIF panjang dipotong otomatis.", "Animasi dan ikon timbul diperluas."] },
  { v: "8.3.2", title: "Perbaikan kecil", items: ["Pesan setelah menyimpan acara tidak lagi terjepit."] },
  {
    v: "8.3.1",
    title: "Detail gaya",
    items: ["Bar bergelombang dan bersegmen, angka berongga, tombol khas, dan stiker hemat pada beberapa gaya."],
  },
  {
    v: "8.3.0",
    title: "9 gaya baru",
    items: [
      "Material You, Terminal, Hand-drawn, Y2K Chrome, Bauhaus, Pixel Art, Aurora Gradient, Vaporwave, dan Manga.",
      "Animasi saat berpindah halaman, menekan tombol, dan menggulir.",
      "Ikon tombol dan menu tampil timbul.",
    ],
  },
  {
    v: "8.2.0",
    title: "Foto, video, dan ikon",
    items: [
      "Video yang terlalu panjang atau besar dipotong otomatis, dan foto besar dikecilkan.",
      "Link hasil pencarian Google Gambar lebih sering berhasil diambil.",
      "Ikon aplikasi lebih tajam.",
    ],
  },
  {
    v: "8.1.0",
    title: "Template acara dan menu lebih rapi",
    items: [
      "Template hari besar dengan tanggal terisi otomatis.",
      "Menu dikelompokkan, ada titik penanda, dan blur bisa dilihat langsung.",
      "Simpan dan hapus acara lebih cepat.",
      "Posisi bilah vertikal bisa diatur. Di layar lebar, tombol ada di navbar.",
    ],
  },
  {
    v: "8.0.0",
    title: "Kalender dan tampilan lebih rapi",
    items: [
      "Kalender dimulai dari Minggu. Angka hari Minggu merah dan Jumat hijau.",
      "Tombol bola dan melingkar berubah jadi silang saat terbuka.",
      "Keterangan di aplikasi dibuat lebih sederhana.",
    ],
  },
  {
    v: "7.1.0",
    title: "Perbaikan dan penambahan",
    items: [
      "Perbaikan tampilan: formulir tidak lagi bocor keluar dari kotaknya, teks dan ikon di Neo-Brutalism malam terbaca, dan header kalender tidak terpotong pada bilah vertikal.",
      "Tombol Acara kini hanya menampilkan acara. Tombol Kalender hanya menampilkan kalender, dengan jam dan milidetik kecil di atasnya.",
      "Link media bisa dari YouTube, Google, X atau Twitter, Instagram, TikTok, Facebook, Reddit, Pinterest, dan situs lain. Hasilnya bergantung pada kebijakan tiap situs, dan untuk video yang tidak bisa diunduh dipakai gambar sampulnya.",
      "Perbaikan: link tidak lagi muncul dua kali saat membagikan kartu.",
      "Pilihan suara notifikasi: 6 nada bawaan, senyap, bawaan perangkat, atau file audio dari perangkat.",
      "Menu Update aplikasi: ketuk, tunggu unduhan selesai, dan aplikasi memperbarui diri otomatis.",
      "Notifikasi saat aplikasi tertutup.",
    ],
  },
  {
    v: "7.0.0",
    title: "Acedyra",
    items: [
      "Nama aplikasi menjadi Acedyra, dengan huruf judul khusus.",
      "8 gaya tampilan: Liquid Glass, Neon, Cookies, Neumorphism, Claymorphism, Neo-Brutalism, Cyberpunk Glitch, dan Windows 95.",
      "Mode layar: siang, malam, ikuti perangkat, atau sesuai waktu. Warna bar status ikut menyesuaikan.",
      "Blur panel dan blur latar yang bisa diatur, serta latar belakang custom dari galeri atau link (foto, GIF, video) yang tersimpan offline.",
      "Menu layar penuh dengan Info, Perubahan log, dan Sampah.",
      "Foto acara bisa dari link dan tersimpan offline, plus dukungan GIF dan video. Syarat unggah ditampilkan.",
      "Acara yang dihapus masuk Sampah, bisa dipulihkan, dan hilang permanen setelah 7 hari (bisa diatur).",
      "Tata letak tombol: bar bawah, bola mengambang, vertikal kanan atau kiri, dan melingkar, dengan urutan yang bisa diatur.",
      "Logo di navbar otomatis ke tengah saat tidak ada tombol. Kartu tanpa foto memakai gradien acak yang serasi.",
    ],
  },
  {
    v: "6.0.0",
    title: "Pengingat",
    items: [
      "Pengingat 5 menit, 1 jam, 1 hari, atau custom per acara.",
      "Notifikasi, tombol uji, dan pengecekan di latar belakang (jika didukung browser).",
      "Simpan ke kalender HP (.ics) agar pengingat tetap berbunyi saat aplikasi tertutup.",
      "Menampilkan versi dan kredit pembuat di menu.",
    ],
  },
  {
    v: "5.0.0",
    title: "Liquid Glass",
    items: [
      "Seluruh tampilan diganti ke gaya liquid glass dengan latar warna lembut.",
      "Navbar dan bilah bawah berbentuk kaca melayang.",
    ],
  },
  {
    v: "4.0.0",
    title: "Navbar, menu, dan pemasangan aplikasi",
    items: [
      "Navbar atas dan bilah navigasi bawah (Acara, Kalender, Tambah, Menu).",
      "Menu berisi cadangkan, pulihkan, dan cek kesiapan aplikasi.",
      "Set ikon lengkap untuk Android, iOS, dan Windows, serta splash screen iPhone.",
    ],
  },
  {
    v: "3.0.0",
    title: "Perbaikan kartu",
    items: [
      "Kartu tetap jadi walau huruf atau foto bermasalah.",
      "Pesan error menampilkan penyebabnya, dan tombol Bagikan lebih andal.",
    ],
  },
  {
    v: "2.0.0",
    title: "Kartu story",
    items: [
      "Unduh kartu acara sebagai gambar story 9:16.",
      "Bagikan kartu langsung ke aplikasi lain beserta tautan.",
    ],
  },
  {
    v: "1.0.0",
    title: "Rilis pertama",
    items: [
      "Kalender hitung mundur dengan hari, jam, menit, dan detik.",
      "Foto acara tersimpan di perangkat dan tampil di kalender.",
      "Bisa dipasang sebagai aplikasi dan jalan offline.",
      "Cadangkan dan pulihkan data, ikon, serta gambar OG.",
    ],
  },
];
