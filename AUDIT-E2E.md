# Audit Lajur — 20 Desember 2026

Chromium headless via Playwright, build lokal dan Wrangler dengan penyimpanan sementara, data demo. Snapshot kerja setelah M9, termasuk perubahan yang belum di-commit. Temuan awal di bawah mendokumentasikan kondisi sebelum perbaikan.

## P1 — Detail Kotak masuk gagal dibuka kembali

Buka satu tugas, pilih Tutup detail, lalu klik tugas lain. Panel tidak muncul pada lebar 390, 860 dan 1280 px. Sebelum ditutup, panel desktop merespons semua 14 entri demo. Pada ponsel pengguna perlu menutup detail untuk kembali memilih dari daftar.

DOM setelah klik berikutnya memiliki kelas show dan closed sekaligus. Inbox.vue baris 39 dan 147 mengubah closed dengan cara berbeda dan tidak mendeklarasikan ref tersebut. Uji ulang kelak dengan membuka, menutup dan memilih beberapa tugas secara berurutan.

## P2 — Pilihan hilang saat kembali

Pilih INV-1053 milik Kedai Nusa, klik Proses pesanan, lalu kembali lewat menu Kotak masuk. Pilihan berganti ke INV-1048 milik Toko Melati. App.vue membuat ulang Workspace saat page atau focusId berubah. ui.js menggunakan history.replaceState sehingga riwayat browser tidak menyimpan tiap langkah. Pergantian konten instan juga terasa patah menurut pemilik. Belum ada pengukuran frame atau bukti penurunan performa.

## P2 — Rincian faktur terbatas

Panel INV-1048 memuat nominal, tenggat, pengingat dan riwayat. Tidak ada rincian item atau aksi langsung membuka faktur lengkap di panel tersebut. Lihat Inbox.vue baris 155–213.

## P3 — Titik berulang

Data demo menampilkan 3 titik urgensi di Kotak masuk, 24 penanda timeline di Buku besar dan 9 di Kas & bank. Lihat .task i dan .stamp:before di style.css. Evaluasi nilai tiap penanda saat status atau urutan sudah jelas.

## Cakupan

Registrasi demo, sesi setelah reload, Ambil tugas beserta persistensinya, dan pembukaan 14 menu desktop berhasil. Pengujian mobile dan tablet berfokus pada Kotak masuk. Belum mencakup siklus transaksi penuh, hak staf, seluruh tema atau produksi.

## Verifikasi setelah perbaikan

- Chromium berhasil membuka dan menutup 14 tugas berturut-turut pada masing-masing lebar 390, 860 dan 1280 px.
- Rincian barang tampil dan Buka faktur mengarah ke INV-1048 di Penjualan.
- Kembali dari Proses pesanan melalui browser dan menu mempertahankan INV-1053. Posisi daftar desktop kembali ke 150 px sesuai posisi sebelum navigasi. Forward membuka Penjualan lagi.
- Penanda titik tugas dan timeline dihapus dari template dan CSS. Indikator navigasi bertransisi selama 160 ms dengan dukungan reduced motion. Konten tetap berganti langsung.
- Build dan ketiga tes model lulus. Uji browser memakai data sementara lokal.
