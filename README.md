# Lajur

Workspace operasional UMKM berbahasa Indonesia. Vue 3, Vite, dan Onest lokal. Aplikasi statis satu pengguna. Data tersimpan dalam localStorage per origin dan profil browser.

## Menjalankan

Gunakan Node 22.12+ atau 24 dan npm.

```sh
npm ci
npm test
npm run dev
```

Untuk produksi jalankan `npm run build`, lalu layani isi `dist/` melalui HTTPS. Gunakan `npm run preview` untuk pemeriksaan lokal. Cloudflare Pages menggunakan perintah build yang sama dan direktori keluaran `dist`. Hindari membuka index.html lewat file://.

## Mulai bekerja

- Mulai dalam mode demo. Klik nama toko untuk mengunduh cadangan JSON, memulihkan cadangan, atau memasukkan nama usaha dan memilih **Mulai kosong dengan nama ini**. Reset dan pemulihan mengganti seluruh data setelah konfirmasi.
- Buat pelanggan, pemasok dan produk. Stok dihitung dalam unit bulat per SKU. Catat saldo awal lewat Kas & bank sebagai Modal.
- Buat pesanan dari Penjualan atau Pembelian. Pengiriman dan penerimaan mengubah stok sekali. Pembayaran sebagian atau penuh mengubah kas. Harga pokok disalin dari produk ketika pesanan dibuat.
- Gunakan Ctrl+K untuk membuka menu. Klik tab untuk berpindah. Geser pemisah sidebar atau gunakan tombol panah saat pemisah terfokus. Klik dua kali untuk kembali ke lebar awal.
- Gunakan satu tab browser untuk perubahan. Tab dokumen di dalam Lajur berbagi data. Jika tab browser lain mengubah data, muat ulang untuk melihat versi baru.

## Empat belas tampilan

| Grup | Menu |
| --- | --- |
| Ruang kerja | Kotak masuk, Aktivitas, Kalender |
| Favorit | Faktur jatuh tempo, Stok kritis |
| Operasional | Penjualan, Pembelian, Persediaan, Pelanggan, Pemasok |
| Keuangan | Buku besar, Kas & bank, Rekonsiliasi, Laporan |

Kotak masuk mendukung pengambilan dan penundaan tugas. Pengingat disalin ke clipboard. Pengiriman pesan dilakukan sendiri. Mutasi bank dimasukkan manual dan dicocokkan satu banding satu menurut akun dan nominal bertanda. CSV dan cetak PDF tersedia di Laporan.

## Batas penggunaan

- Tidak ada sinkronisasi cloud, login, otorisasi staf, enkripsi penyimpanan, atau koneksi bank. Siapa pun dengan akses ke profil browser dapat membuka data. Cadangan JSON berupa teks biasa. Gunakan perangkat tepercaya. Menghapus data situs dapat menghapus seluruh catatan. Simpan cadangan rutin di lokasi privat.
- Buku besar menampilkan jurnal kas dengan saldo berjalan. Proyeksi menghitung dua skenario pelunasan tagihan untuk keseluruhan usaha. Bukan sistem akuntansi berpasangan. Tidak ada pajak otomatis, retur, koreksi transaksi yang sudah dibukukan, atau valuasi FIFO. Gunakan sebagai prototipe operasional, bukan sumber tunggal pelaporan resmi.
- Laba rugi kas menghitung penerimaan penjualan dikurangi pembelian dan beban saat dibayar. Laba kotor pesanan hanya memasukkan barang terkirim. Piutang, utang dan persediaan menampilkan posisi terkini.
- Jika aplikasi perlu digunakan bersama, tambahkan layanan autentikasi, otorisasi per usaha, database transaksional, kontrol konkurensi dan pemulihan cadangan di server terlebih dahulu.
