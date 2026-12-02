---
version: 1
slug: "app-layout-tsx"
primary_target: "app/layout.tsx"
related_targets: ["app"]
---

# Surface brief: aplikasi Simpul (seluruh shell dan halaman)

Mode: Operate. Seluruh halaman aplikasi (Peta, Hierarki, Armada, Transaksi, Laporan SQL, MongoDB, Analitik, Normalisasi, Konsol) memakai satu shell.

Audiens dan tugas: staf operasional ekspedisi membaca dan mencatat data harian; penguji membuka halaman saat presentasi di proyektor (zoom 125%) dan di ponsel. Konten: data nyata simlog_db, tidak ada fitur baru tanpa izin pemilik. Kendala: data, kueri, dan perilaku tidak berubah; hanya presentasi.

Arah: jalur standar yang dipilih pemilik (sistem informasi biasa, setara Linear/Notion). Belum diputuskan: tidak ada.

## Direction contract

THESIS: Sistem informasi logistik yang terasa seperti alat kerja harian: data operasional (pengiriman, armada, cabang, faktur) memimpin setiap layar; menolak halaman demo bergaya pameran 3D dan judul bergaya cerita.

OWN-WORLD: Dasar putih dan abu sangat terang bernada dingin, garis tipis 1px, teks hampir hitam; satu aksen biru tua untuk aksi, menu aktif, dan seleksi; warna status (hijau selesai, kuning transit, biru perjalanan, abu menunggu, merah gagal) hanya di tempat yang bermakna. Huruf Geist untuk antarmuka, Geist Mono hanya untuk kode, kueri, dan kode data (KRM001). Sudut 6–8px, bayangan nyaris tidak ada.

STORY: Pengguna langsung tahu di halaman mana, data apa yang dilihat, dan dari database mana; kueri tetap bisa dibuka lewat tautan kecil bila penguji memintanya.

FIRST VIEWPORT: Sidebar kiri 240px (logo Simpul, menu berkelompok Operasional, Laporan, Basis data), area kerja: judul halaman 24px dengan sumber data kecil di bawahnya, lalu tabel atau grafik utama memenuhi lebar; di ponsel sidebar menjadi bilah atas dengan menu yang dapat dibuka.

FORM: jalur standar (standing exit) pilihan pemilik, bukan hasil undian.
seed: none (standing exit chosen by owner)
Signature move: kode data (KRM001, CBG003) tampil sebagai chip mono yang konsisten di semua tabel, menjadi benang merah antarhalaman.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
