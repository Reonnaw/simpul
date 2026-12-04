# Simpul

Sistem informasi manajemen logistik (SIM-LOG) untuk jaringan cabang di Pulau Jawa.
Data dibaca langsung dari MySQL (TiDB) dan MongoDB Atlas.

Login memakai email dan password, dengan tiga peran:

| Peran | Halaman |
| --- | --- |
| Admin perusahaan | Peta cabang, pengiriman dan penjadwalan, armada, hierarki cabang, pengajuan cuti, faktur & pembayaran, laporan, pelanggan dan akun pengguna |
| Pengemudi | Tugas saya (rute, catat tiba di transit, status kiriman), lisensi & cuti |
| Pelanggan | Pengiriman saya (lacak, batalkan yang belum dijadwalkan), pesan pengiriman, faktur |

Semua peran bisa mengganti password sendiri. Query agregasi MongoDB untuk analisis ada di `db/mongo-4-analitik.js`.

## Menjalankan

Buat `.env.local`:

```
MONGODB_URI=...
MONGODB_DB=simlog_db
MYSQL_HOST=...
MYSQL_PORT=4000
MYSQL_USER=...
MYSQL_PASSWORD=...
MYSQL_DATABASE=...
```

Isi database dengan skrip di `db/` (urut sesuai nomor), lalu:

```bash
npm install
npm run dev
```
