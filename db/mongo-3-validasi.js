// BAGIAN 3 MongoDB: validasi $jsonSchema dan index untuk aplikasi v2.
// Jalankan di mongosh SETELAH `npm run db:sinkron`, dengan user yang punya role dbAdmin pada simlog_db
// (role "Read and write to any database" tidak boleh menjalankan collMod).
db = db.getSiblingDB("simlog_db") // sama dengan "use simlog_db"

const kode = (awalan) => ({ bsonType: "string", pattern: "^" + awalan + "[0-9]{3}$" })
const angka = { bsonType: "number", minimum: 0 }
const angkaPositif = { bsonType: "number", minimum: 0, exclusiveMinimum: true }
const teks = { bsonType: "string" }
const tanggal = { bsonType: "date" }

// moderate: dokumen lama yang belum sesuai tetap boleh dibaca, tapi setiap tulisan baru wajib lolos skema
function pasangValidasi(nama, required, properties) {
  const opsi = { validator: { $jsonSchema: { bsonType: "object", required, properties } },
                 validationLevel: "moderate", validationAction: "error" }
  if (db.getCollectionNames().includes(nama)) db.runCommand({ collMod: nama, ...opsi })
  else db.createCollection(nama, opsi)
}

pasangValidasi("KANTOR_CABANG", ["_id", "nama_cabang", "alamat", "kota", "kapasitas_gudang_ton"], {
  _id: kode("CBG"), nama_cabang: teks, alamat: teks, kota: teks, kapasitas_gudang_ton: angka,
  id_cabang_induk: kode("CBG"),
  lokasi: { bsonType: "object", required: ["type", "coordinates"], properties: {
    type: { enum: ["Point"] },
    coordinates: { bsonType: "array", minItems: 2, maxItems: 2, items: { bsonType: "number" } } } }
})

pasangValidasi("PELANGGAN", ["_id", "nama_perusahaan", "penanggung_jawab"], {
  _id: kode("PLG"), nama_perusahaan: teks, penanggung_jawab: teks, email: teks, status_aktif: { bsonType: "bool" }
})

pasangValidasi("PENGIRIMAN", ["_id", "id_pelanggan", "id_cabang_asal", "id_cabang_tujuan", "tanggal_pesan", "status_pengiriman"], {
  _id: kode("KRM"), id_pelanggan: kode("PLG"), id_cabang_asal: kode("CBG"), id_cabang_tujuan: kode("CBG"),
  id_penugasan: kode("TGS"), tanggal_pesan: tanggal, tanggal_estimasi_tiba: tanggal,
  status_pengiriman: { enum: ["Menunggu Penjadwalan", "Dalam Perjalanan", "Transit", "Terkirim", "Dibatalkan"] },
  jenis_layanan: teks, prioritas_kiriman: { enum: ["Rendah", "Sedang", "Tinggi"] }
})

pasangValidasi("DETAIL_BARANG", ["_id", "id_pengiriman", "deskripsi_barang", "berat_kg"], {
  _id: kode("BRG"), id_pengiriman: kode("KRM"), deskripsi_barang: teks, kategori_barang: teks,
  berat_kg: angkaPositif, volume_m3: angka, nilai_barang: angka, tingkat_bahaya: teks
})

pasangValidasi("FAKTUR", ["_id", "id_pengiriman", "tanggal_terbit", "total_biaya_dasar", "status_pembayaran"], {
  _id: kode("FKT"), id_pengiriman: kode("KRM"), tanggal_terbit: tanggal, jatuh_tempo: tanggal,
  total_biaya_dasar: angka, biaya_tambahan: angka, pajak: angka,
  status_pembayaran: { enum: ["Belum Lunas", "Lunas", "Sebagian", "Terlambat"] }
})

pasangValidasi("ASURANSI", ["_id", "id_pengiriman", "nama_penyedia", "nomor_polis"], {
  _id: kode("ASR"), id_pengiriman: kode("KRM"), nama_penyedia: teks, nomor_polis: teks,
  nilai_premi: angka, nilai_pertanggungan: angka,
  status_klaim: { enum: ["Tidak Ada Klaim", "Diajukan", "Disetujui", "Ditolak"] }
})

pasangValidasi("PEMBAYARAN", ["_id", "id_faktur", "tanggal_bayar", "jumlah", "metode_pembayaran"], {
  _id: kode("BYR"), id_faktur: kode("FKT"), tanggal_bayar: tanggal, jumlah: angkaPositif, metode_pembayaran: teks
})

pasangValidasi("LOG_AKTIVITAS", ["aksi", "waktu"], {
  aksi: teks, waktu: tanggal, dibaca: { bsonType: "bool" }, entitas: teks, id_entitas: teks,
  aktor: { bsonType: "object", required: ["id_akun", "peran"], properties: {
    id_akun: { bsonType: "number" }, peran: { enum: ["perusahaan", "pelanggan"] }, email: teks } }
})

db.PENGIRIMAN.createIndex({ id_pelanggan: 1, tanggal_pesan: -1 })
db.DETAIL_BARANG.createIndex({ id_pengiriman: 1 })
db.FAKTUR.createIndex({ id_pengiriman: 1 }, { unique: true })
db.PEMBAYARAN.createIndex({ id_faktur: 1 })
db.LOG_AKTIVITAS.createIndex({ "aktor.id_akun": 1, waktu: -1 })

// Cek: setiap collection di atas harus menampilkan validationLevel "moderate"
db.getCollectionInfos({ "options.validator": { $exists: true } })
  .forEach(c => print(c.name.padEnd(16), c.options.validationLevel, Object.keys(c.options.validator.$jsonSchema.properties).length + " field"))

// Uji: dokumen yang salah bentuk harus ditolak dengan "Document failed validation"
try { db.PENGIRIMAN.insertOne({ _id: "SALAH1", status_pengiriman: "Hilang" }) }
catch (e) { print("Uji validasi:", e.message) }
