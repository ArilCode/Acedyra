# Panduan: Notifikasi Acedyra Saat Aplikasi Tertutup (dari HP)

Panduan ini bisa diikuti **seluruhnya dari HP**, tanpa komputer. Ada banyak langkah, tapi tiap langkah kecil. Kerjakan berurutan dan cek bagian **Hasil yang benar** sebelum lanjut.

> **Catatan jujur:** tampilan Upstash, Vercel, dan Termux bisa berubah. Nama menu di sini adalah yang saya ketahui. Kalau tampilanmu sedikit beda, cari menu dengan nama yang mirip. Bagian server notifikasi sudah saya uji dengan data tiruan, tetapi pengiriman ke HP sungguhan baru akan terbukti saat kamu mencobanya di langkah 9.

---

## Kenapa perlu ini?

Browser tidak bisa membunyikan notifikasi tepat waktu kalau aplikasinya sudah ditutup. Yang bisa melakukannya adalah **server** yang mengirim notifikasi pada waktu pengingat. Acedyra memakai dua hal gratis:

- **Vercel** (tempat aplikasimu sudah berada) untuk menjalankan kode pengirim.
- **Upstash QStash** sebagai "alarm" yang membangunkan server tepat waktu.

Cukup disiapkan **sekali**. Setelah itu semua acara baru otomatis terjadwal.

**Tanpa panduan ini aplikasi tetap jalan normal.** Pengingat berbunyi saat aplikasi terbuka, dan tombol **Simpan ke kalender HP** di formulir acara tetap bisa dipakai sebagai cadangan.

## Ringkasan langkah

| No | Langkah | Perkiraan waktu |
|----|---------|-----------------|
| 0 | Pastikan versi terbaru sudah ada di Vercel | 5 sampai 25 menit |
| 1 | Buat akun Upstash dan salin kunci QStash | 5 menit |
| 2 | Buat kunci VAPID dari HP | 2 menit |
| 3 | Kumpulkan semua nilai di catatan | 3 menit |
| 4 | Masukkan nilai ke Vercel | 7 menit |
| 5 | Redeploy | 3 menit |
| 6 | Periksa server sudah siap | 1 menit |
| 7 | Aktifkan di aplikasi | 2 menit |
| 8 | Atur HP supaya notifikasi tidak ditunda | 3 menit |
| 9 | Uji coba | 10 menit |

**Yang kamu butuhkan:** HP Android dengan Chrome, alamat email, akun Vercel yang sudah dipakai untuk aplikasi ini, dan aplikasi catatan untuk menyimpan sementara kunci.

> Alamat aplikasi di panduan ini ditulis `acedyra.vercel.app`. Kalau alamatmu berbeda, ganti dengan alamatmu sendiri.

---

## Langkah 0. Pastikan versi terbaru sudah ada di Vercel

Server notifikasi ada di folder `api/` dalam file zip. Folder itu harus sudah ter-deploy.

**Cek dulu:**

1. Buka Chrome, lalu buka `https://acedyra.vercel.app/api/push-config`.
2. Lihat hasilnya:
   - Muncul teks seperti `{"enabled":false,"reason":"config"}`: **folder `api/` sudah ada.** Langsung lanjut ke **Langkah 1**.
   - Muncul `{"enabled":true,...}`: server sudah siap. Lompat ke **Langkah 7**.
   - Muncul halaman **404** atau aplikasi biasa: folder `api/` belum ter-deploy. Lanjutkan membaca langkah 0 di bawah.

**Kalau belum ter-deploy:**

Kamu perlu mengunggah **seluruh isi** file `acedyra-v7.1.1.zip` (bukan hanya sebagian) ke Vercel. Kalau kamu sudah punya cara deploy sendiri yang biasa dipakai dari HP, pakai cara itu. Yang penting folder `api/`, file `package.json`, dan `vapid.html` ikut terunggah.

Kalau belum punya cara, ini cara dari HP Android memakai **Termux**:

1. **Unduh zip.** Simpan `acedyra-v7.1.1.zip` dari chat ini ke folder **Download** di HP.
2. **Pasang Termux.** Unduh dari **F-Droid** (`f-droid.org`). Versi Termux di Play Store sudah usang dan sering bermasalah.
3. Buka Termux, lalu ketik perintah ini satu per satu (tekan Enter setiap selesai):

   ```
   pkg update -y
   ```
   ```
   pkg install -y nodejs unzip
   ```
   ```
   termux-setup-storage
   ```
   Ketuk **Izinkan** saat Android meminta akses penyimpanan.

4. Buka folder Download dan ekstrak zip-nya:

   ```
   cd ~/storage/downloads
   ```
   ```
   ls
   ```
   Pastikan nama `acedyra-v7.1.1.zip` terlihat. Lalu:
   ```
   unzip -o acedyra-v7.1.1.zip -d acedyra
   ```
   ```
   cd acedyra
   ```
   ```
   ls
   ```
   Harus terlihat `index.html`, `api`, `css`, `js`, `package.json`, dan lainnya.

5. Pasang Vercel CLI (butuh beberapa menit, tunggu sampai kursor kembali):

   ```
   npm install -g vercel
   ```

6. Masuk ke akun Vercel:

   ```
   vercel login
   ```
   Pilih cara masuk yang kamu pakai (GitHub, email, dan seterusnya). Termux akan menampilkan **sebuah link**. Tekan lama link itu, salin, buka di Chrome, lalu setujui. Kembali ke Termux sampai muncul tulisan berhasil masuk.

7. Hubungkan folder ini ke proyek yang sudah ada:

   ```
   vercel link
   ```
   Jawab pertanyaannya:
   - *Set up ...?* ketik `y`
   - Pilih akun/scope-mu
   - *Link to existing project?* ketik `y`
   - Ketik nama proyek aplikasimu (misalnya `acedyra`)

8. Deploy ke produksi:

   ```
   vercel --prod
   ```
   Tunggu sampai muncul baris **Production:** dengan alamat situs.

**Hasil yang benar:** setelah selesai, buka lagi `https://acedyra.vercel.app/api/push-config`. Hasilnya harus berupa teks JSON (bukan 404).

> Kalau `npm install -g vercel` gagal di Termux, jangan berhenti di sini. Pakai cara deploy lain yang kamu punya, atau kabari saya pesan errornya.

---

## Langkah 1. Akun Upstash dan kunci QStash

1. Buka `https://upstash.com` di Chrome.
2. Ketuk **Sign Up** (Daftar). Boleh pakai Google, GitHub, atau email. Verifikasi email bila diminta.
3. Setelah masuk ke **Console**, cari menu **QStash** (di bagian atas atau menu samping). Kalau diminta memilih wilayah (region), pilih yang paling dekat atau biarkan bawaan.
4. Di halaman QStash cari kotak berisi `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, dan `QSTASH_NEXT_SIGNING_KEY`. Biasanya ada di bagian bernama **Details**, **Request Builder**, atau tab **.env**. Di sana juga ada `QSTASH_URL`.
5. **Salin empat nilai** ini ke aplikasi catatan, satu per baris, dengan namanya:

   ```
   QSTASH_URL=...
   QSTASH_TOKEN=...
   QSTASH_CURRENT_SIGNING_KEY=...
   QSTASH_NEXT_SIGNING_KEY=...
   ```

**Hasil yang benar:** kamu punya 4 nilai. `QSTASH_TOKEN` biasanya sangat panjang (puluhan karakter, berakhiran `=`). Dua kunci penandatanganan berawalan `sig_`.

> **Penting:** `QSTASH_URL` berbeda untuk tiap wilayah (misalnya mengandung `us-east-1`). Selalu salin yang tertera di akunmu, jangan menebak.

---

## Langkah 2. Buat kunci VAPID dari HP

Kunci VAPID adalah "tanda pengenal" server notifikasimu. Dibuat langsung di browser HP, tidak dikirim ke mana pun.

1. Buka `https://acedyra.vercel.app/vapid.html`.
2. Ketuk **Buat kunci baru**.
3. Muncul dua kotak: **VAPID_PUBLIC_KEY** dan **VAPID_PRIVATE_KEY**.
4. Ketuk **Salin kunci publik**, lalu tempel ke catatan dengan format:

   ```
   VAPID_PUBLIC_KEY=...
   ```
5. Kembali ke halaman itu, ketuk **Salin kunci pribadi**, lalu tempel ke catatan:

   ```
   VAPID_PRIVATE_KEY=...
   ```

**Hasil yang benar:** kunci publik sekitar 87 karakter berawalan `B`. Kunci pribadi sekitar 43 karakter. Keduanya hanya berisi huruf, angka, `-`, dan `_`.

> **Jangan tutup halaman sebelum kedua kunci tersalin.** Setelah ditutup, kunci tidak bisa ditampilkan lagi. Kamu cukup membuat yang baru, tapi kunci publik dan pribadi harus **berasal dari pembuatan yang sama**. Jangan mencampur kunci dari dua kali pembuatan.

> Kunci pribadi bersifat rahasia. Jangan dikirim ke siapa pun.

---

## Langkah 3. Kumpulkan semua nilai

Di catatanmu sekarang harus ada 6 baris:

| Nama | Dari mana |
|------|-----------|
| `QSTASH_URL` | Upstash (langkah 1) |
| `QSTASH_TOKEN` | Upstash (langkah 1) |
| `QSTASH_CURRENT_SIGNING_KEY` | Upstash (langkah 1) |
| `QSTASH_NEXT_SIGNING_KEY` | Upstash (langkah 1) |
| `VAPID_PUBLIC_KEY` | vapid.html (langkah 2) |
| `VAPID_PRIVATE_KEY` | vapid.html (langkah 2) |

Opsional, tapi disarankan: `VAPID_SUBJECT` berisi `mailto:emailmu@contoh.com` (isi dengan emailmu sendiri). Ini identitas kontak yang diminta layanan notifikasi.

---

## Langkah 4. Masukkan nilai ke Vercel

Dashboard Vercel lebih mudah dipakai dalam mode situs desktop.

1. Buka `https://vercel.com` di Chrome dan masuk.
2. Ketuk menu Chrome (titik tiga di kanan atas), lalu centang **Situs desktop**.
3. Buka proyek aplikasimu (misalnya **acedyra**).
4. Ketuk **Settings** (Pengaturan), lalu **Environment Variables**.
5. Untuk **setiap** baris di catatanmu, lakukan:
   - Di kolom **Key**, ketik namanya (misalnya `QSTASH_TOKEN`).
   - Di kolom **Value**, tempel nilainya (hanya nilainya, tanpa nama dan tanpa tanda `=` di depan).
   - Pada pilihan lingkungan, pastikan **Production** tercentang (boleh centang semuanya).
   - Ketuk **Save**.
6. Ulangi sampai ke-6 nilai (dan `VAPID_SUBJECT` kalau kamu isi) masuk.

**Hasil yang benar:** daftar Environment Variables menampilkan semua nama tadi. Nilainya disembunyikan, itu normal.

**Kesalahan yang sering terjadi:**
- Ada spasi atau baris kosong di awal atau akhir nilai. Hapus.
- Nilai diberi tanda kutip. Jangan pakai kutip.
- Nama salah ketik (huruf besar kecil harus sama persis).

---

## Langkah 5. Redeploy

Nilai baru **baru terbaca setelah deploy ulang**. Ini bisa dari dashboard, tanpa Termux.

1. Di proyekmu, ketuk **Deployments**.
2. Pada deploy paling atas (status **Ready** dan label **Production**), ketuk **titik tiga**.
3. Pilih **Redeploy**, lalu konfirmasi **Redeploy** lagi.
4. Tunggu statusnya kembali menjadi **Ready** (biasanya 1 sampai 2 menit).

---

## Langkah 6. Periksa server sudah siap

1. Buka `https://acedyra.vercel.app/api/push-config`.
2. Harus muncul:

   ```
   {"enabled":true,"publicKey":"B..."}
   ```

Kalau muncul `{"enabled":false,...}`, ada nilai yang belum terbaca. Lihat bagian **Masalah umum** di bawah. Syaratnya empat nilai ini ada: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `QSTASH_TOKEN`, dan `QSTASH_CURRENT_SIGNING_KEY`.

---

## Langkah 7. Aktifkan di aplikasi

1. Buka aplikasi dari **alamat Vercel-mu** (bukan dari localhost atau file).
2. Ketuk **Menu**, lalu **Notifikasi pengingat**.
3. Di bagian **Saat aplikasi tertutup** harus tertulis *Server siap. Ketuk tombol untuk mengaktifkan.*
4. Ketuk **Aktifkan notifikasi latar**.
5. Saat Chrome menanyakan izin notifikasi, ketuk **Izinkan**.

**Hasil yang benar:** tulisannya berubah menjadi *Aktif. Pengingat akan sampai walau aplikasi tertutup.*

**Acara yang sudah ada sebelum ini?** Ketuk **Sinkronkan ulang pengingat** supaya semuanya ikut dijadwalkan. Acara baru otomatis dijadwalkan saat disimpan.

> Disarankan juga memasang aplikasi ke layar utama lewat **Menu, Pasang aplikasi**. Di iPhone ini wajib (iOS 16.4 ke atas), dan notifikasi latar hanya jalan dari aplikasi di Layar Utama.

---

## Langkah 8. Atur HP supaya notifikasi tidak ditunda

Banyak HP Android menghemat baterai dengan menunda atau memblokir notifikasi. Atur ini sekali:

1. **Izin notifikasi:** Pengaturan, Aplikasi, **Chrome** (atau **Acedyra** kalau sudah dipasang), Notifikasi, pastikan **aktif**.
2. **Baterai:** Pengaturan, Aplikasi, Chrome (atau Acedyra), Baterai, pilih **Tanpa batasan** (nama lain: *Tidak dibatasi*, *Unrestricted*, *Jangan optimalkan*).
3. **Penghemat baterai** dimatikan, atau Chrome dikecualikan darinya.
4. **Xiaomi, Oppo, Realme, Vivo:** aktifkan **Mulai otomatis** (*Autostart*) untuk Chrome/Acedyra, dan kunci aplikasinya di layar aplikasi terbaru (ketuk ikon aplikasi, pilih **Kunci**).
5. Jangan memakai **Paksa berhenti** (Force stop). Itu mematikan notifikasi sampai aplikasi dibuka lagi.
6. Pastikan mode **Jangan ganggu** tidak sedang aktif saat uji.

---

## Langkah 9. Uji coba

1. Di aplikasi ketuk **Tambah**, buat acara bernama `Tes notifikasi` dengan waktu **sekitar 8 menit dari sekarang**.
2. Di bagian **Pengingat** ketuk **5 menit**, lalu simpan.
3. **Tutup aplikasi sepenuhnya:** buka layar aplikasi terbaru, lalu geser aplikasi atau tab Chrome-nya ke atas. Matikan layar HP.
4. Tunggu sekitar 3 menit. Notifikasi *"5 menit lagi"* seharusnya muncul.

Kalau muncul, selesai. Kalau tidak, lihat bagian berikut.

---

## Masalah umum dan solusinya

| Gejala | Penyebab | Solusi |
|--------|----------|--------|
| `/api/push-config` menampilkan 404 | Folder `api/` belum ter-deploy | Ulangi langkah 0 dengan mengunggah seluruh isi zip |
| `/api/push-config` menampilkan `enabled:false` | Salah satu dari 4 nilai wajib belum terbaca | Cek nama dan nilai di langkah 4 (tanpa spasi atau kutip), lalu **Redeploy** (langkah 5) |
| Di aplikasi: *Server notifikasi tidak ditemukan* | Aplikasi dibuka bukan dari alamat Vercel | Buka lewat `https://alamat-kamu.vercel.app` |
| *Izin notifikasi diperlukan* atau *diblokir* | Izin ditolak di Chrome | Chrome, titik tiga, **Setelan**, **Setelan situs**, **Notifikasi**, izinkan alamat situsmu. Lalu coba lagi |
| Tombol aktif, tapi tidak ada notifikasi | Jadwal gagal dibuat | Cek `QSTASH_TOKEN` dan **`QSTASH_URL` sesuai wilayah akunmu**. Perbaiki, redeploy, lalu **Sinkronkan ulang pengingat** |
| Notifikasi tidak muncul saat layar mati | Penghematan baterai | Ulangi langkah 8, terutama **Tanpa batasan** |
| Notifikasi telat banyak menit | HP masuk mode tidur dalam | Kunci aplikasi di layar aplikasi terbaru, matikan penghemat baterai |
| Acara lama tidak ada notifikasinya | Dibuat sebelum fitur diaktifkan | **Sinkronkan ulang pengingat** (langkah 7) |
| Sudah ganti kunci VAPID, notifikasi berhenti | Langganan lama tidak cocok dengan kunci baru | Di aplikasi ketuk **Matikan notifikasi latar**, lalu **Aktifkan** lagi |
| Jadwal berhasil dibuat tapi tidak pernah terkirim | Vercel memblokir panggilan QStash (perlindungan deployment aktif untuk Production) | Di Vercel, Settings, **Deployment Protection**, matikan perlindungan untuk Production. Atau tambahkan variabel `PUBLIC_URL` berisi `https://acedyra.vercel.app` |

---

## Hal yang perlu kamu tahu

**Data yang dikirim ke server:** alamat langganan notifikasi HP-mu, judul acara, teks waktu, dan waktu pengingat. Server tidak menyimpannya. QStash menyimpan pesan hanya sampai terkirim. Isi catatan dan foto acara **tidak** dikirim.

**Batas gratis:** Upstash punya batas jumlah pesan per hari di paket gratis. Cek angka terbarunya di halaman harga Upstash. Satu pengingat memakai satu pesan. Pengingat untuk acara yang masih lama (lebih dari 6 hari) dijadwalkan bertahap tiap 6 hari, jadi memakai beberapa pesan sebelum akhirnya terkirim.

**Nada notifikasi:** nada yang kamu pilih di aplikasi hanya diputar saat aplikasi terbuka. Saat tertutup, suaranya ditentukan oleh pengaturan notifikasi di HP (Pengaturan, Aplikasi, Chrome atau Acedyra, Notifikasi). Browser tidak mengizinkan nada khusus di situ.

**Mematikan:** Menu, Notifikasi pengingat, **Matikan notifikasi latar**. Jadwal yang sudah dibuat ikut dibatalkan.

**Mengganti kunci:** buat pasangan baru di `vapid.html`, ganti kedua nilai `VAPID_...` di Vercel, redeploy, lalu di aplikasi matikan dan aktifkan lagi notifikasi latar.

**Kalau kunci pribadi bocor:** buat pasangan baru dan ganti seperti di atas. Kunci lama otomatis tidak berlaku.

---

## Cadangan: lewat kalender HP

Kalau semua ini terasa terlalu panjang, ada cara lain yang pasti berbunyi saat aplikasi tertutup tanpa server apa pun: di formulir acara ketuk **Simpan ke kalender HP**. File kalender (.ics) berisi pengingat yang sama, dan alarmnya dibunyikan oleh aplikasi kalender di HP-mu.
