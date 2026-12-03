# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, served equally:

- Staf operasional perusahaan ekspedisi: mencatat dan memantau pengiriman, armada, cabang, faktur, dan asuransi dalam kerja harian.
- Dosen dan penguji mata kuliah Basis Data: menilai aplikasi saat presentasi (luring 11 Desember 2026, daring 18 Desember 2026), membuka halaman dan memeriksa bahwa data benar-benar berasal dari MySQL dan MongoDB.

Aplikasi memakai login (email + password) dengan tiga peran, masing-masing dengan menu sendiri:

- Perusahaan (admin): peta cabang, pengiriman (buat, jadwalkan ke truk dan pengemudi, ubah status, hapus), armada, hierarki cabang, persetujuan cuti pengemudi, faktur dan pencatatan pembayaran, laporan bisnis, serta akun pengguna (buat akun, atur ulang password, nonaktifkan).
- Pengemudi: tugas dan muatan truknya, rute dengan pencatatan tiba di titik transit, pembaruan status kiriman di truknya, lisensi, pengajuan cuti, dan ganti password. Dipakai di ponsel saat bertugas.
- Pelanggan: pengiriman miliknya dengan pelacakan rute, pemesanan pengiriman baru, pembatalan pesanan yang belum dijadwalkan, faktur dengan sisa tagihan, dan ganti password. Akun pelanggan dan pengemudi dibuat oleh admin; tidak ada pendaftaran mandiri.

## Product Purpose

Simpul — SIM-LOG 3D adalah Sistem Informasi Manajemen Logistik dan Rantai Pasok untuk satu perusahaan ekspedisi dengan tujuh kantor cabang di Jawa (kantor pusat Jakarta). Aplikasi menyatukan pengiriman beserta barangnya, armada, pengemudi, cabang, rute transit, faktur, dan asuransi. Sukses berarti data operasional dapat dicatat dan dibaca dengan cepat, dan setiap angka di layar berasal dari database nyata.

## Positioning

Aplikasi ini memakai dua basis data sesuai kekuatannya (polyglot persistence): MySQL (TiDB Cloud) untuk transaksi yang menuntut integritas, MongoDB (Atlas) untuk lokasi GeoJSON, hierarki cabang, log, dan analitik aggregation pipeline. Tampilan harus terasa seperti sistem informasi biasa; bagian basis data bekerja di belakang layar.

## Operating Context

- Dibuka di laptop dan ponsel; saat presentasi diproyeksikan di kelas dengan zoom peramban 125%.
- Seluruh teks antarmuka berbahasa Indonesia.
- Data contoh: 7 cabang (Surabaya, Semarang, Jakarta, Bandung, Yogyakarta, Malang, Kediri), pelanggan korporat, truk, pengemudi, pengiriman berkode KRM001 dan seterusnya.

## Capabilities and Constraints

- Alur utama: pelanggan memesan → admin menjadwalkan ke truk dan pengemudi → pengemudi mencatat perjalanan dan serah terima → admin menerbitkan faktur dan mencatat pembayaran → pelanggan melihat lacakan dan sisa tagihan.
- Web hanya untuk pengguna, bukan sisi developer (keputusan pemilik, 2 Desember 2026): tidak ada halaman yang memberi akses langsung ke database (Konsol query, Laporan SQL, MongoDB, Normalisasi dihapus), tidak ada teks kueri, nama tabel/collection, istilah teknis, atau pesan error mentah di layar. Bukti kueri untuk penilaian ada di laporan dan DataGrip, bukan di web.
- Data dan struktur database tidak berubah karena desain; yang diubah hanya tampilan.
- Fitur baru apa pun harus ditanyakan ke pemilik dulu sebelum ditambahkan.
- Stack: Next.js 16 (App Router), React 19, Tailwind CSS 4, Three.js, Recharts; deploy ke Vercel region sin1.

## Brand Commitments

- Nama: Simpul — SIM-LOG 3D.
- Tampilan dipilih pemilik (2 Desember 2026): sistem informasi standar, dasbor kerja yang rapi dan padat seperti Linear atau Notion; terang; tabel dan formulir menjadi pusat. Visual 3D hanya dipertahankan di satu halaman (peta); halaman lain memakai grafik 2D biasa. Rubah yang mengintip dihapus.

## Evidence on Hand

- Data nyata di database simlog_db (MySQL dan MongoDB); laporan proyek di `Downloads\Laporan Akhir Proyek Basis Data - Simpul.docx` (panduan: `Downloads\Panduan Simpul - menyelesaikan proyek.pdf`).
- Tidak ada testimoni, klien nyata, atau angka bisnis di luar data contoh; jangan dibuat-buat.

## Product Principles

1. Data dulu: tabel, angka, dan formulir menjadi pusat setiap halaman.
2. Terasa seperti sistem informasi biasa yang dipakai sehari-hari, bukan halaman demo.
3. Tidak ada yang ditambahkan tanpa persetujuan pemilik.
4. Bahasa pengguna, bukan bahasa basis data: label, pesan, dan judul memakai istilah operasional.
