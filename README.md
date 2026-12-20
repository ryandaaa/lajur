# Lajur

Workspace UMKM berbahasa Indonesia. Antarmuka memakai Vue 3 dan Vite. Backend berjalan di Cloudflare Workers dengan Durable Objects: satu Durable Object per usaha untuk data, dan satu Durable Object global untuk akun serta sesi. Cloudflare Pages statis saja tidak cukup, karena API perlu berjalan di Workers.

## Menjalankan

Gunakan Node.js 24 dan npm. Dari direktori proyek jalankan

```sh
npm ci
npm test
npm run build
npm start
```

Buka http://localhost:3000 persis seperti itu. Pilih **Daftarkan usaha baru**. Centang contoh jika ingin mencoba data demo. Untuk usaha kosong, buat kontak dan produk dari modul operasional. Klik nama usaha untuk cadangan, pemulihan, undangan melalui pembuatan akun staf, dan logout. Akun staf memiliki login tersendiri. Kirim kredensial staf secara pribadi.

Untuk pengembangan dengan hot reload, jalankan `npx wrangler dev --var ORIGIN:http://127.0.0.1:5173 --infer-origin-from-routes=false` di terminal pertama lalu `npm run dev` di terminal kedua. Buka http://127.0.0.1:5173. Data lokal tersimpan di `.wrangler/` dan terpisah dari data hasil deploy. Jangan paparkan Vite ke jaringan publik.

## Penyimpanan dan akses

- Data usaha tersimpan di SQLite milik masing-masing Durable Object. Akun dan sesi tersimpan di Durable Object global. Cadangan utama adalah ekspor JSON. Ekspor JSON hanya memuat dokumen usaha. Login, sesi, dan audit tidak ikut.
- Atur nilai di `vars` pada `wrangler.jsonc`. ORIGIN harus persis sesuai skema, domain dan port yang digunakan browser, tanpa garis miring terakhir. Untuk produksi ganti ORIGIN ke domain HTTPS, misalnya ORIGIN=https://erp.example.com. TZ menentukan tanggal transaksi, default Asia/Jakarta. Cookie sesi berlaku 24 jam.
- Pemilik dapat menambah atau mencabut staf, mengganti nama dan memulihkan seluruh data. Staf dapat membaca semua data operasional dan keuangan serta mencatat transaksi. Setiap akun hanya terhubung ke satu usaha. Tidak ada verifikasi email, reset kata sandi, MFA, atau izin granular per modul. Registrasi terbuka. Batasi akses jaringan sebelum memakai data sensitif.
- Dari versi lama, ekspor JSON lalu pilih Pulihkan cadangan pada akun pemilik. Jika origin dan profil browser sama, tombol impor lokal tersedia. Pemulihan mengganti data usaha untuk semua staf. Data browser lama tidak dihapus otomatis.
- GET /api/session membaca data dan revisi. POST /api/command memproses aksi di Durable Object usaha dengan transaksi dan pemeriksaan revisi. Jika data berubah di perangkat lain, muat ulang sebelum mengulangi perubahan. Tidak ada sinkronisasi real-time. Penyimpanan berupa satu dokumen JSON per usaha. Cocok untuk volume kecil.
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
