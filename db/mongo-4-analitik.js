// Kumpulan query agregasi MongoDB untuk analisis data (dulu tampil di halaman laporan web).
// Jalankan di mongosh SETELAH mongo-2-tambahan.js. Semua query hanya membaca data.
db = db.getSiblingDB("simlog_db")

// 1. 3 pengiriman non-B3 bernilai di atas Rp100 juta
printjson(db.DETAIL_BARANG.aggregate([
  {
    "$match": {
      "tingkat_bahaya": "Non-B3"
    }
  },
  {
    "$group": {
      "_id": "$id_pengiriman",
      "jumlah_barang": {
        "$sum": 1
      },
      "total_nilai": {
        "$sum": "$nilai_barang"
      }
    }
  },
  {
    "$match": {
      "total_nilai": {
        "$gte": 100000000
      }
    }
  },
  {
    "$project": {
      "_id": 0,
      "id_pengiriman": "$_id",
      "jumlah_barang": 1,
      "total_nilai": 1
    }
  },
  {
    "$sort": {
      "total_nilai": -1
    }
  },
  {
    "$limit": 3
  }
]).toArray())

// 2. Jumlah pengiriman terkirim
printjson(db.PENGIRIMAN.aggregate([
  {
    "$match": {
      "status_pengiriman": "Terkirim"
    }
  },
  {
    "$count": "jumlah_terkirim"
  }
]).toArray())

// 3. Jumlah barang per kategori
printjson(db.DETAIL_BARANG.aggregate([
  {
    "$sortByCount": "$kategori_barang"
  }
]).toArray())

// 4. Barang per rentang nilai
printjson(db.DETAIL_BARANG.aggregate([
  {
    "$bucket": {
      "groupBy": "$nilai_barang",
      "boundaries": [
        0,
        50000000,
        100000000,
        200000000,
        300000000
      ],
      "default": "300 juta ke atas",
      "output": {
        "jumlah": {
          "$sum": 1
        },
        "total_nilai": {
          "$sum": "$nilai_barang"
        },
        "daftar_barang": {
          "$push": "$_id"
        }
      }
    }
  }
]).toArray())

// 5. Barang per kelompok berat
printjson(db.DETAIL_BARANG.aggregate([
  {
    "$bucketAuto": {
      "groupBy": "$berat_kg",
      "buckets": 4,
      "output": {
        "jumlah": {
          "$sum": 1
        },
        "total_berat_kg": {
          "$sum": "$berat_kg"
        }
      }
    }
  }
]).toArray())

// 6. Nilai per kg & kepadatan barang elektronik
printjson(db.DETAIL_BARANG.aggregate([
  {
    "$match": {
      "kategori_barang": "Elektronik"
    }
  },
  {
    "$addFields": {
      "nilai_per_kg": {
        "$round": [
          {
            "$divide": [
              "$nilai_barang",
              "$berat_kg"
            ]
          },
          0
        ]
      },
      "kepadatan_kg_m3": {
        "$round": [
          {
            "$divide": [
              "$berat_kg",
              "$volume_m3"
            ]
          },
          1
        ]
      }
    }
  },
  {
    "$project": {
      "deskripsi_barang": 1,
      "nilai_per_kg": 1,
      "kepadatan_kg_m3": 1
    }
  }
]).toArray())

// 7. Durasi penugasan
printjson(db.PENUGASAN_ARMADA.aggregate([
  {
    "$set": {
      "durasi_jam": {
        "$dateDiff": {
          "startDate": "$waktu_berangkat",
          "endDate": "$waktu_tiba_estimasi",
          "unit": "hour"
        }
      },
      "status_penugasan": {
        "$toUpper": "$status_penugasan"
      }
    }
  },
  {
    "$project": {
      "status_penugasan": 1,
      "durasi_jam": 1
    }
  }
]).toArray())

// 8. Pengemudi cabang Surabaya
printjson(db.PENGEMUDI.aggregate([
  {
    "$match": {
      "id_cabang": "CBG001"
    }
  },
  {
    "$unset": [
      "no_ktp",
      "alamat",
      "tanggal_lahir",
      "no_telepon"
    ]
  }
]).toArray())

// 9. Lisensi per pengemudi
printjson(db.SERTIFIKASI_PENGEMUDI.aggregate([
  {
    "$group": {
      "_id": "$id_pengemudi",
      "jumlah_lisensi": {
        "$sum": 1
      },
      "daftar_lisensi": {
        "$push": "$jenis_lisensi"
      },
      "status_unik": {
        "$addToSet": "$status_verifikasi"
      }
    }
  },
  {
    "$sort": {
      "_id": 1
    }
  }
]).toArray())

// 10. Transit pertama & terakhir
printjson(db.RUTE_TRANSIT.aggregate([
  {
    "$sort": {
      "id_penugasan": 1,
      "urutan_transit": 1
    }
  },
  {
    "$group": {
      "_id": "$id_penugasan",
      "jumlah_transit": {
        "$sum": 1
      },
      "transit_pertama": {
        "$first": "$id_cabang"
      },
      "transit_terakhir": {
        "$last": "$id_cabang"
      }
    }
  },
  {
    "$sort": {
      "_id": 1
    }
  }
]).toArray())

// 11. Faktur beserta nama pelanggan
printjson(db.FAKTUR.aggregate([
  {
    "$lookup": {
      "from": "PENGIRIMAN",
      "localField": "id_pengiriman",
      "foreignField": "_id",
      "as": "kirim"
    }
  },
  {
    "$unwind": "$kirim"
  },
  {
    "$lookup": {
      "from": "PELANGGAN",
      "localField": "kirim.id_pelanggan",
      "foreignField": "_id",
      "as": "pelanggan"
    }
  },
  {
    "$unwind": "$pelanggan"
  },
  {
    "$project": {
      "id_pengiriman": 1,
      "pelanggan": "$pelanggan.nama_perusahaan",
      "status_pembayaran": 1,
      "total_tagihan": {
        "$add": [
          "$total_biaya_dasar",
          "$biaya_tambahan",
          "$pajak"
        ]
      }
    }
  }
]).toArray())

// 12. Pengemudi per cabang
printjson(db.KANTOR_CABANG.aggregate([
  {
    "$lookup": {
      "from": "PENGEMUDI",
      "localField": "_id",
      "foreignField": "id_cabang",
      "as": "pengemudi"
    }
  },
  {
    "$unwind": {
      "path": "$pengemudi",
      "preserveNullAndEmptyArrays": true
    }
  },
  {
    "$project": {
      "_id": 1,
      "nama": "$pengemudi.nama_pengemudi"
    }
  }
]).toArray())

// 13. Total berat & nilai per pengiriman
printjson(db.PENGIRIMAN.aggregate([
  {
    "$lookup": {
      "from": "DETAIL_BARANG",
      "let": {
        "kode_kirim": "$_id"
      },
      "as": "ringkasan",
      "pipeline": [
        {
          "$match": {
            "$expr": {
              "$eq": [
                "$id_pengiriman",
                "$$kode_kirim"
              ]
            }
          }
        },
        {
          "$group": {
            "_id": null,
            "total_berat_kg": {
              "$sum": "$berat_kg"
            },
            "total_nilai": {
              "$sum": "$nilai_barang"
            }
          }
        }
      ]
    }
  },
  {
    "$unwind": "$ringkasan"
  },
  {
    "$project": {
      "total_berat_kg": "$ringkasan.total_berat_kg",
      "total_nilai": "$ringkasan.total_nilai"
    }
  }
]).toArray())

// 14. Kesesuaian nilai pertanggungan asuransi
printjson(db.ASURANSI.aggregate([
  {
    "$lookup": {
      "from": "DETAIL_BARANG",
      "localField": "id_pengiriman",
      "foreignField": "id_pengiriman",
      "as": "barang"
    }
  },
  {
    "$project": {
      "id_pengiriman": 1,
      "nilai_pertanggungan": 1,
      "total_nilai_barang": {
        "$sum": "$barang.nilai_barang"
      },
      "keterangan": {
        "$cond": [
          {
            "$eq": [
              "$nilai_pertanggungan",
              {
                "$sum": "$barang.nilai_barang"
              }
            ]
          },
          "Sesuai",
          "Tidak sesuai"
        ]
      }
    }
  }
]).toArray())

// 15. Ketepatan waktu transit
printjson(db.RUTE_TRANSIT.aggregate([
  {
    "$match": {
      "waktu_aktual_tiba": {
        "$exists": true
      }
    }
  },
  {
    "$lookup": {
      "from": "KANTOR_CABANG",
      "localField": "id_cabang",
      "foreignField": "_id",
      "as": "cabang"
    }
  },
  {
    "$set": {
      "cabang": {
        "$first": "$cabang.nama_cabang"
      },
      "selisih_menit": {
        "$dateDiff": {
          "startDate": "$waktu_estimasi_tiba",
          "endDate": "$waktu_aktual_tiba",
          "unit": "minute"
        }
      }
    }
  },
  {
    "$set": {
      "keterangan": {
        "$switch": {
          "branches": [
            {
              "case": {
                "$gt": [
                  "$selisih_menit",
                  0
                ]
              },
              "then": "Terlambat"
            },
            {
              "case": {
                "$lt": [
                  "$selisih_menit",
                  0
                ]
              },
              "then": "Lebih Cepat"
            }
          ],
          "default": "Tepat Waktu"
        }
      }
    }
  },
  {
    "$project": {
      "id_penugasan": 1,
      "cabang": 1,
      "selisih_menit": 1,
      "keterangan": 1
    }
  }
]).toArray())

// 16. Rekap kinerja pengemudi
printjson(db.PENUGASAN_ARMADA.aggregate([
  {
    "$group": {
      "_id": "$id_pengemudi",
      "jumlah_tugas": {
        "$sum": 1
      },
      "total_uang_jalan": {
        "$sum": "$uang_jalan"
      },
      "total_bbm_liter": {
        "$sum": "$konsumsi_bbm_liter"
      }
    }
  },
  {
    "$lookup": {
      "from": "PENGEMUDI",
      "localField": "_id",
      "foreignField": "_id",
      "as": "p"
    }
  },
  {
    "$project": {
      "nama": {
        "$first": "$p.nama_pengemudi"
      },
      "jumlah_tugas": 1,
      "total_uang_jalan": 1,
      "total_bbm_liter": 1
    }
  },
  {
    "$sort": {
      "total_uang_jalan": -1
    }
  }
]).toArray())

// 17. Lisensi yang paling dekat kedaluwarsa
printjson(db.SERTIFIKASI_PENGEMUDI.aggregate([
  {
    "$group": {
      "_id": "$id_pengemudi",
      "jumlah_lisensi": {
        "$sum": 1
      },
      "lisensi_kedaluwarsa": {
        "$sum": {
          "$cond": [
            {
              "$lt": [
                "$tanggal_berlaku_hingga",
                "$$NOW"
              ]
            },
            1,
            0
          ]
        }
      },
      "berakhir_terdekat": {
        "$min": "$tanggal_berlaku_hingga"
      }
    }
  },
  {
    "$sort": {
      "berakhir_terdekat": 1
    }
  },
  {
    "$limit": 3
  }
]).toArray())

// 18. Tagihan per bulan
printjson(db.FAKTUR.aggregate([
  {
    "$group": {
      "_id": {
        "$dateToString": {
          "format": "%Y-%m",
          "date": "$tanggal_terbit"
        }
      },
      "jumlah_faktur": {
        "$sum": 1
      },
      "total_tagihan": {
        "$sum": {
          "$add": [
            "$total_biaya_dasar",
            "$biaya_tambahan",
            "$pajak"
          ]
        }
      }
    }
  },
  {
    "$sort": {
      "_id": 1
    }
  }
]).toArray())

// 19. Tagihan kumulatif
printjson(db.FAKTUR.aggregate([
  {
    "$set": {
      "total_tagihan": {
        "$add": [
          "$total_biaya_dasar",
          "$biaya_tambahan",
          "$pajak"
        ]
      }
    }
  },
  {
    "$setWindowFields": {
      "sortBy": {
        "tanggal_terbit": 1,
        "_id": 1
      },
      "output": {
        "tagihan_kumulatif": {
          "$sum": "$total_tagihan",
          "window": {
            "documents": [
              "unbounded",
              "current"
            ]
          }
        }
      }
    }
  },
  {
    "$project": {
      "tanggal_terbit": 1,
      "total_tagihan": 1,
      "tagihan_kumulatif": 1
    }
  }
]).toArray())

// 20. Rantai atasan setiap cabang ($graphLookup ke arah induk)
printjson(db.KANTOR_CABANG.aggregate([
  { $graphLookup: { from: "KANTOR_CABANG", startWith: "$id_cabang_induk", connectFromField: "id_cabang_induk", connectToField: "_id", as: "rantai_induk", depthField: "tingkat" } },
  { $project: { nama_cabang: 1, rantai_induk: { $map: {
      input: { $sortArray: { input: "$rantai_induk", sortBy: { tingkat: 1 } } }, as: "c",
      in: { $concat: ["$$c._id", " (tingkat ", { $toString: "$$c.tingkat" }, ")"] } } } } }
]).toArray())

// 21. Cabang yang terjangkau dari Semarang lewat rute pengiriman
printjson(db.KANTOR_CABANG.aggregate([
  { $match: { _id: "CBG002" } },
  { $graphLookup: { from: "PENGIRIMAN", startWith: "$_id", connectFromField: "id_cabang_tujuan", connectToField: "id_cabang_asal", as: "jalur", depthField: "langkah" } },
  { $unwind: "$jalur" },
  { $group: { _id: "$jalur.id_cabang_tujuan", langkah_minimum: { $min: "$jalur.langkah" }, jumlah_pengiriman: { $sum: 1 } } },
  { $sort: { langkah_minimum: 1, _id: 1 } }
]).toArray())
