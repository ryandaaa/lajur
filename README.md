# Lajur

Workspace UMKM berbahasa Indonesia. Vue 3 dan Vite untuk antarmuka, API HTTP Node.js 24 dan SQLite untuk penyimpanan server. Jalankan satu instance dengan disk persisten. Paket statis M7 dan Cloudflare Pages saja tidak dapat menjalankan versi ini.

## Menjalankan

Gunakan Node.js 24 dan npm. Dari direktori proyek jalankan

```sh
npm ci
npm test
npm run build
npm start
```

Buka http://localhost:3000 persis seperti itu. Pilih **Daftarkan usaha baru**. Centang contoh jika ingin mencoba data demo. Untuk usaha kosong, buat kontak dan produk dari modul operasional. Klik nama usaha untuk cadangan, pemulihan, undangan melalui pembuatan akun staf, dan logout. Akun staf memiliki login tersendiri. Kirim kredensial staf secara pribadi.

Untuk pengembangan dengan hot reload, jalankan `ORIGIN=http://127.0.0.1:5173 npm start` di terminal pertama lalu `npm run dev` di terminal kedua. Buka http://127.0.0.1:5173. Gunakan database pengembangan terpisah. Jangan paparkan Vite ke jaringan publik.

## Penyimpanan dan akses

- DB_PATH default lajur.sqlite. Untuk hosting, arahkan ke direktori privat persisten di luar direktori web. Simpan cadangan SQLite konsisten dengan SQLite backup API atau hentikan server sebelum menyalin database beserta berkas pendampingnya. Ekspor JSON hanya memuat dokumen usaha. Login, sesi, dan audit tidak ikut.
- HOST default 127.0.0.1, PORT default 3000. ORIGIN harus persis sesuai skema, domain dan port yang digunakan browser tanpa garis miring terakhir. Untuk domain sendiri gunakan reverse proxy HTTPS, misalnya ORIGIN=https://erp.example.com dan TZ=Asia/Jakarta. Cookie sesi berlaku 24 jam.
- Pemilik dapat menambah atau mencabut staf, mengganti nama dan memulihkan seluruh data. Staf dapat membaca semua data operasional dan keuangan serta mencatat transaksi. Setiap akun hanya terhubung ke satu usaha. Tidak ada verifikasi email, reset kata sandi, MFA, atau izin granular per modul. Registrasi terbuka. Batasi akses jaringan sebelum memakai data sensitif.
- Dari versi lama, ekspor JSON lalu pilih Pulihkan cadangan pada akun pemilik. Jika origin dan profil browser sama, tombol impor lokal tersedia. Pemulihan mengganti data usaha untuk semua staf. Data browser lama tidak dihapus otomatis.
- GET /api/session membaca data dan revisi. POST /api/command memproses aksi di server dengan transaksi SQLite dan pemeriksaan revisi. Jika data berubah di perangkat lain, muat ulang sebelum mengulangi perubahan. Tidak ada sinkronisasi real-time. Penyimpanan berupa satu dokumen JSON per usaha dengan tabel akun, usaha, sesi dan audit terpisah. Cocok untuk volume kecil.
- Ctrl+K membuka menu. Seret batas sidebar untuk mengatur lebar. Klik dua kali untuk mengatur ulang.

## Empat belas tampilan

| Grup | Menu |
| --- | --- |
| Ruang kerja | Kotak masuk, Aktivitas, Kalender |
| Favorit | Faktur jatuh tempo, Stok kritis |
| Operasional | Penjualan, Pembelian, Persediaan, Pelanggan, Pemasok |
| Keuangan | Buku besar, Kas & bank, Rekonsiliasi, Laporan |

Kotak masuk mendukung pengambilan dan penundaan tugas. Pengingat disalin ke clipboard. Pengiriman pesan dilakukan sendiri. Mutasi bank dimasukkan manual dan dicocokkan satu banding satu menurut akun dan nominal bertanda. CSV dan cetak PDF tersedia di Laporan.

## Batas penggunaan

- Buku besar menampilkan jurnal kas dengan saldo berjalan. Proyeksi menghitung dua skenario pelunasan tagihan untuk keseluruhan usaha. Bukan sistem akuntansi berpasangan. Tidak ada pajak otomatis, retur, koreksi transaksi yang sudah dibukukan, atau valuasi FIFO. Gunakan sebagai prototipe operasional, bukan sumber tunggal pelaporan resmi.
- Laba rugi kas menghitung penerimaan penjualan dikurangi pembelian dan beban saat dibayar. Laba kotor pesanan hanya memasukkan barang terkirim. Piutang, utang dan persediaan menampilkan posisi terkini.
