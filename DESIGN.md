---
name: Simpul — SIM-LOG 3D
description: Sistem informasi logistik yang terang dan padat; data operasional memimpin setiap layar.
colors:
  bg: "#f6f7f9"
  surface: "#ffffff"
  raised: "#eff1f4"
  line: "#e1e4e9"
  line-strong: "#c9ced6"
  ink: "#15171c"
  muted: "#59606c"
  aksen: "#2453c7"
  aksen-tua: "#1b4099"
  aksen-muda: "#e9effc"
  info: "#0d6680"
  ok: "#1b7a3a"
  warn: "#9a5b06"
  bad: "#c02f0c"
typography:
  headline:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"cv11\" 1"
  body-sm:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.33
  stat:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.4
    fontFeature: "\"tnum\" 1"
  mono:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  chip: "4px"
  md: "6px"
  kotak: "8px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.aksen}"
    textColor: "{colors.surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.aksen-tua}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  input:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.kotak}"
    padding: "0 12px"
    height: "44px"
  nav-item:
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "40px"
  nav-item-active:
    backgroundColor: "{colors.aksen-muda}"
    textColor: "{colors.aksen-tua}"
  filter-active:
    backgroundColor: "{colors.aksen-muda}"
    textColor: "{colors.aksen-tua}"
    rounded: "{rounded.md}"
    height: "36px"
  kode-chip:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.chip}"
    padding: "1px 6px"
  status-pill:
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.kotak}"
    padding: "16px 20px"
  table-header:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    padding: "8px 12px"
---

# Design System: Simpul — SIM-LOG 3D

## Overview

**Creative North Star: "Buku Kerja Ekspedisi"**

Simpul adalah alat kerja harian, bukan halaman pameran. Setiap layar dibuka dengan judul halaman dan sumber datanya, lalu tabel, formulir, atau grafik langsung memenuhi lebar area kerja. Dunia visualnya dingin dan tenang: dasar abu sangat terang, permukaan putih, garis 1px, teks hampir hitam, dan satu biru tua yang hanya muncul untuk aksi, menu aktif, dan seleksi. Kepadatannya setara Linear atau Notion: teks dasar 15px, tabel 14px, label 12px, tanpa ruang kosong dekoratif.

Benang merah antarhalaman adalah chip kode data: setiap kode seperti KRM001 atau CBG003 tampil sebagai chip mono kecil di atas abu `raised`, di tabel, di bagan hierarki, di daftar armada, dan di daftar rute peta. Kueri di balik setiap angka tetap bisa dibuka, tetapi tersimpan di kaki kartu yang tertutup ("Lihat kueri"), tidak pernah memimpin.

Visual 3D hanya hidup di halaman peta (`/`) dan memakai palet yang sama dengan token CSS. Halaman lain memakai grafik 2D Recharts tanpa animasi. Ikon dan logo adalah SVG garis milik sendiri.

**Key Characteristics:**
- Terang, dingin, padat; tabel dan formulir menjadi pusat.
- Satu aksen biru tua; warna status hanya bila bermakna.
- Geist untuk antarmuka, Geist Mono hanya untuk kode, kueri, dan kode data.
- Sudut 4–8px, garis 1px, bayangan nyaris tidak terlihat.
- Chip kode mono sebagai signature move di semua halaman.

## Colors

Palet abu dingin dengan satu aksen biru tua dan empat warna status; semua pasangan teks lolos WCAG AA di `bg`, `surface`, dan `raised`.

### Primary
- **Biru Simpul** (`aksen`): tombol utama, ikon menu aktif, cincin fokus, caret, batang grafik Recharts, latar logo.
- **Biru Simpul Tua** (`aksen-tua`): hover tombol utama; teks di atas `aksen-muda` (menu aktif, filter aktif, status "Dalam Perjalanan"/"Berjalan").
- **Kabut Biru** (`aksen-muda`): latar menu aktif, filter aktif, simpul akar hierarki, dan `::selection`.

### Secondary
- **Hijau Selesai** (`ok`): status Terkirim, Selesai, Lunas; utilisasi armada di bawah 70%.
- **Kuning Singgah** (`warn`): status Transit; utilisasi 70–90%.
- **Merah Gagal** (`bad`): status Terlambat, pesan gagal kueri, aksi Hapus; utilisasi di atas 90%.
- **Biru Laut Info** (`info`): pemberitahuan netral setelah aksi (kotak `info` 10% dengan garis `info` 40–50%).

### Neutral
- **Dasar Kerja** (`bg`): latar halaman, latar input, blok kueri `pre`, hover baris tabel.
- **Kertas** (`surface`): kartu, sidebar, bilah atas ponsel, menu ponsel.
- **Abu Terangkat** (`raised`): kepala tabel, chip kode, hover menu, kerangka memuat, trek bar utilisasi.
- **Garis** (`line`): semua batas 1px: kartu, tabel, pemisah baris, sidebar.
- **Garis Tegas** (`line-strong`): garis cabang hierarki, kotak kosong putus-putus, scrollbar.
- **Tinta** (`ink`): teks utama.
- **Tinta Redup** (`muted`): sumber data, label kolom, label formulir, keterangan.

### Named Rules
**The Satu Suara Rule.** `aksen` hanya untuk aksi, posisi aktif, fokus, dan seleksi. Tidak untuk dekorasi, judul, atau latar besar.

**The Warna Bermakna Rule.** `ok`, `warn`, `bad`, dan `info` hanya muncul ketika membawa arti (status, ambang utilisasi, galat, pemberitahuan), selalu sebagai teks penuh di atas latar warna yang sama pada 10%, ditemani titik 6px.

**The Satu Palet Rule.** Kanvas three.js dan Recharts memakai nilai heksa yang sama dengan token CSS (objek `W` di `components/three/Dunia.tsx`, warna di `BarMini.tsx`). Ubah token, ubah juga cerminnya.

## Typography

**Display Font:** tidak ada; judul memakai Geist.
**Body Font:** Geist (via `next/font`, variabel `--font-geist`, fallback sans sistem)
**Label/Mono Font:** Geist Mono (variabel `--font-geist-mono`)

**Character:** Satu keluarga grotesk netral untuk semua antarmuka; mono hanya untuk hal yang memang kode, sehingga kode data langsung terbaca sebagai identitas.

### Hierarchy
- **Headline** (600, 24px, tracking rapat): judul halaman di `Kepala`, satu per halaman.
- **Title** (600, 16px): judul kartu data. Judul blok formulir boleh 18px.
- **Stat** (600, 20px, angka tabular): angka ringkasan di strip statistik peta; utilisasi armada 18px.
- **Body** (400, 15px): teks dasar `body`. Paragraf penjelas di bawah judul 14px `muted`, maksimal `max-w-3xl`.
- **Body kecil** (400, 14px): isi tabel, formulir, menu, tombol.
- **Label** (500, 12px, kapital kalimat): kepala kolom, nama grup menu, sumber data, legenda, status.
- **Mono** (400, 12px): chip kode, kolom kode (`mono` di `DataTable`), blok kueri, nama operator di kaki kartu.

### Named Rules
**The Mono Berarti Kode Rule.** Geist Mono hanya untuk kode data, kueri, dan nilai teknis. Label, angka biasa, dan judul tetap Geist.

**The Angka Sejajar Rule.** Sel tabel, `dd`, dan semua angka statistik memakai angka tabular, rata kanan bila kolomnya numerik.

## Layout

Shell dua kolom pada `lg` (1024px): sidebar tetap 240px di kiri (`surface`, garis kanan, tinggi layar, lengket), area kerja maksimal 1280px dengan padding 40px horizontal dan 32px vertikal. Di bawah `lg`, sidebar menjadi bilah atas 56px yang lengket dengan tombol menu 40px; menu terbuka penuh di bawahnya. Padding area kerja 16px di ponsel, 24px dari `sm` (640px).

Ritme vertikal: 24px antarbagian halaman, 16px di dalam kartu, 20px padding kartu dari `sm` (16px di ponsel). Sel tabel 12px horizontal × 8px vertikal. Menu dikelompokkan (Operasional, Laporan, Basis data) dengan jarak 20px antar grup.

Tabel tidak pernah membungkus sel: konten `nowrap`, kontainer menggulir horizontal dan vertikal (tinggi maksimal 512px) dengan kepala lengket; pada tabel lebar kolom ID ikut lengket di kiri. Formulir memakai grid label-di-atas-isian.

## Elevation & Depth

Datar dengan garis. Kedalaman datang dari tiga nada (`bg` → `surface` → `raised`) dan garis 1px; satu-satunya bayangan adalah bayangan rambut di kartu.

### Shadow Vocabulary
- **Kotak** (`box-shadow: 0 1px 2px rgb(21 23 28 / 0.05)`): kartu data, strip statistik, tombol mengambang di atas peta.

### Named Rules
**The Garis Dulu Rule.** Pisahkan dengan garis 1px atau perubahan nada, bukan bayangan. Tidak ada bayangan bertingkat, tidak ada kartu di dalam kartu.

## Shapes

Sudut lembut dan kecil: 4px untuk chip kode dan kerangka memuat, 6px untuk tombol, menu, filter, simpul hierarki, dan bingkai tabel, 8px (`kotak`) untuk kartu dan input, penuh untuk pil status, titik status, dan bar utilisasi. Semua batas 1px. Garis cabang hierarki memakai siku 1px `line-strong`. Logo: persegi biru bersudut 8px dengan tiga cabang yang bertemu di satu simpul putih.

## Components

### Buttons
Tegas dan kecil.
- **Shape:** sudut 6px.
- **Primary:** latar `aksen`, teks putih 14px medium, tinggi 40px, padding 16–20px.
- **Hover / Focus:** latar berganti ke `aksen-tua`; fokus memakai cincin global 2px `aksen` dengan jarak 2px.
- **Secondary:** garis `line`, tanpa latar, teks 12–14px; hover menggeser garis (dan teks) ke `aksen`. Aksi merusak (Hapus) adalah teks `bad` tanpa bingkai.

### Chips
- **Kode (signature):** chip mono 12px di atas `raised`, teks `ink` 85%, sudut 4px, padding 1px × 6px. Dipakai untuk setiap nilai berpola `AAA000`, otomatis oleh `Sel`.
- **Status:** pil penuh, 12px medium, titik 6px berwarna penuh di depan, latar nada 10% (lihat Warna Bermakna). Menunggu dan Dijadwalkan memakai `raised`/`muted`.

### Cards / Containers
- **Corner Style:** 8px (`kotak`).
- **Background:** `surface` di atas `bg`.
- **Shadow Strategy:** Kotak (lihat Elevation & Depth).
- **Border:** 1px `line`.
- **Internal Padding:** 16px, 20px dari `sm`.
- **Kartu data:** judul 16px dan catatan `muted`, lalu isi; kaki kartu bergaris atas berisi tautan tertutup "Lihat kueri" (12px `muted`, chevron berputar 90° saat dibuka) dengan nama operator dalam mono; isinya blok `pre` di atas `bg` dan tombol sekunder "Jalankan di konsol".

### Inputs / Fields
- **Style:** latar `bg`, garis 1px `line`, sudut 8px, tinggi 44px, teks 14px; label 14px `muted` di atas.
- **Focus:** hover menggeser garis ke `muted`; fokus memakai cincin global `aksen`. Caret dan kontrol bawaan berwarna `aksen`.
- **Error:** kotak `bad` 5% dengan garis `bad` 30%, kalimat pertama medium `bad`, pesan teknis dalam mono.

### Navigation
- **Sidebar:** merek (logo 32px, "Simpul" 15px semibold, subjudul 12px `muted`), grup berlabel 12px `muted`, item 40px dengan ikon 18px. Default `ink` 80%, hover latar `raised`; aktif latar `aksen-muda`, teks `aksen-tua` medium, ikon `aksen`, `aria-current="page"`. Kaki sidebar menyebut basis data dalam 12px `muted`.
- **Ponsel:** bilah atas 56px lengket, tombol menu/tutup 40px, menu memenuhi layar di bawah bilah.

### Kepala halaman
Judul 24px, baris sumber data 12px `muted` dengan ikon database 14px, paragraf penjelas opsional, ditutup garis bawah `line` dan jarak 20px.

### Tabel data
Bingkai 1px sudut 6px, kepala lengket `raised` dengan label 12px `muted`, baris dipisah garis `line`, hover baris `bg`. Kolom angka rata kanan, tanggal diformat `id-ID` WIB, kosong ditulis "–", kolom kode bisa dipaksa mono. Keadaan kosong: kotak garis putus-putus `line-strong` dengan kalimat `muted` di tengah.

### Bar utilisasi
Trek 8px `raised` berujung bulat, isi `ok`/`warn`/`bad` menurut ambang 70% dan 90%, persentase tebal berwarna sama di kanan, legenda titik di kepala kartu. Bar kapasitas di peta memakai isi `muted` netral.

### Ikon
Set milik sendiri: SVG garis 24px, stroke 1.75, ujung dan sambungan bulat, `currentColor`. Ukuran pakai 14, 16, 18, atau 20px.

### Memuat
Kartu dengan ikon putar 16px (berhenti pada `prefers-reduced-motion`), kalimat "Memuat …", dan tiga bilah kerangka 12px `raised`.

## Do's and Don'ts

### Do:
- **Do** buka setiap halaman dengan `Kepala`: judul 24px dan sumber data (tabel atau collection) di bawahnya.
- **Do** tampilkan setiap kode data `AAA000` sebagai chip Kode mono di atas `raised`, di mana pun ia muncul.
- **Do** simpan teks kueri di kaki kartu yang tertutup ("Lihat kueri"), bukan di badan kartu.
- **Do** pakai pil Status untuk nilai status, dengan pemetaan warna yang sudah ada.
- **Do** cerminkan setiap perubahan token di objek `W` three.js dan warna Recharts.
- **Do** pakai ikon dari `Ikon` (garis 24px, stroke 1.75); tambah jalur baru dengan gaya yang sama.
- **Do** matikan animasi grafik dan hormati `prefers-reduced-motion`.

### Don't:
- **Don't** pakai `aksen` untuk dekorasi, judul, atau latar luas.
- **Don't** letakkan kartu di dalam kartu; bagian di dalam kartu dipisah garis atau jarak.
- **Don't** pakai bayangan selain Kotak.
- **Don't** tambah adegan 3D di luar halaman peta; halaman lain memakai grafik 2D.
- **Don't** pakai mono untuk label, judul, atau angka biasa.
- **Don't** bungkus isi sel tabel; biarkan kontainer menggulir.
- **Don't** pakai pustaka ikon atau glif pengganti ikon.
