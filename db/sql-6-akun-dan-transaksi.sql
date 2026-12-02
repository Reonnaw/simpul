-- BAGIAN 6: akun pengguna, nomor urut, pembayaran, antrean sinkron, dan koordinat cabang
-- Jalankan SETELAH sql-4-tambahan-app.sql. Semua perintah di sini hanya menambah, tidak mengubah data lama.
USE simlog_db;

-- Tiga peran: perusahaan (admin), pelanggan (terhubung ke PELANGGAN), pengemudi (terhubung ke PENGEMUDI).
-- CHECK chk_akun_peran memakai id_pelanggan dan id_pengemudi, jadi kedua FK-nya harus RESTRICT:
-- MySQL menolak CHECK pada kolom FK yang memakai aksi CASCADE atau SET NULL.
CREATE TABLE AKUN_PENGGUNA (
    id_akun        INT AUTO_INCREMENT PRIMARY KEY,
    email          VARCHAR(100) NOT NULL UNIQUE,
    password_hash  CHAR(60)     NOT NULL,
    peran          VARCHAR(10)  NOT NULL CHECK (peran IN ('perusahaan','pelanggan','pengemudi')),
    id_pelanggan   CHAR(6),
    id_pengemudi   CHAR(6),
    aktif          BOOLEAN      NOT NULL DEFAULT FALSE,
    dibuat_pada    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    login_terakhir DATETIME,
    CONSTRAINT fk_akun_pelanggan FOREIGN KEY (id_pelanggan)
        REFERENCES PELANGGAN(id_pelanggan) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_akun_pengemudi FOREIGN KEY (id_pengemudi)
        REFERENCES PENGEMUDI(id_pengemudi) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT uq_akun_pengemudi UNIQUE (id_pengemudi),
    CONSTRAINT chk_akun_peran CHECK ((peran = 'pelanggan') = (id_pelanggan IS NOT NULL)
                                 AND (peran = 'pengemudi') = (id_pengemudi IS NOT NULL))
);

-- Pengganti MAX + 1: baris awalan dikunci dengan SELECT ... FOR UPDATE di dalam transaksi INSERT,
-- sehingga dua pengguna yang menyimpan bersamaan mendapat nomor berbeda.
CREATE TABLE NOMOR_URUT (
    awalan CHAR(3) PRIMARY KEY,
    nilai  INT NOT NULL CHECK (nilai BETWEEN 0 AND 999)
);

INSERT INTO NOMOR_URUT (awalan, nilai)
SELECT 'CBG', COALESCE(MAX(CAST(SUBSTRING(id_cabang, 4) AS UNSIGNED)), 0) FROM KANTOR_CABANG
UNION ALL SELECT 'PLG', COALESCE(MAX(CAST(SUBSTRING(id_pelanggan, 4) AS UNSIGNED)), 0) FROM PELANGGAN
UNION ALL SELECT 'KND', COALESCE(MAX(CAST(SUBSTRING(id_kendaraan, 4) AS UNSIGNED)), 0) FROM KENDARAAN
UNION ALL SELECT 'PGM', COALESCE(MAX(CAST(SUBSTRING(id_pengemudi, 4) AS UNSIGNED)), 0) FROM PENGEMUDI
UNION ALL SELECT 'TGS', COALESCE(MAX(CAST(SUBSTRING(id_penugasan, 4) AS UNSIGNED)), 0) FROM PENUGASAN_ARMADA
UNION ALL SELECT 'KRM', COALESCE(MAX(CAST(SUBSTRING(id_pengiriman, 4) AS UNSIGNED)), 0) FROM PENGIRIMAN
UNION ALL SELECT 'BRG', COALESCE(MAX(CAST(SUBSTRING(id_barang, 4) AS UNSIGNED)), 0) FROM DETAIL_BARANG
UNION ALL SELECT 'TRS', COALESCE(MAX(CAST(SUBSTRING(id_transit, 4) AS UNSIGNED)), 0) FROM RUTE_TRANSIT
UNION ALL SELECT 'FKT', COALESCE(MAX(CAST(SUBSTRING(id_faktur, 4) AS UNSIGNED)), 0) FROM FAKTUR
UNION ALL SELECT 'ASR', COALESCE(MAX(CAST(SUBSTRING(id_asuransi, 4) AS UNSIGNED)), 0) FROM ASURANSI
UNION ALL SELECT 'BYR', 0;

-- Satu faktur bisa dibayar beberapa kali; status Sebagian/Lunas dihitung dari SUM(jumlah).
CREATE TABLE PEMBAYARAN (
    id_pembayaran     CHAR(6) PRIMARY KEY,
    id_faktur         CHAR(6)       NOT NULL,
    tanggal_bayar     DATE          NOT NULL,
    jumlah            DECIMAL(14,2) NOT NULL CHECK (jumlah > 0),
    metode_pembayaran VARCHAR(30)   NOT NULL,
    dicatat_oleh      INT,
    CONSTRAINT fk_pembayaran_faktur FOREIGN KEY (id_faktur)
        REFERENCES FAKTUR(id_faktur) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_pembayaran_akun FOREIGN KEY (dicatat_oleh)
        REFERENCES AKUN_PENGGUNA(id_akun) ON DELETE SET NULL ON UPDATE CASCADE
);

-- Outbox: diisi di transaksi yang sama dengan perubahan data. Kalau MongoDB gagal setelah COMMIT,
-- barisnya tetap tertunda (selesai_pada NULL) dan bisa diproses ulang.
CREATE TABLE ANTREAN_SINKRON (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    tabel          VARCHAR(40) NOT NULL,
    kunci          JSON        NOT NULL,
    operasi        VARCHAR(10) NOT NULL CHECK (operasi IN ('upsert','hapus')),
    dibuat_pada    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    selesai_pada   DATETIME,
    percobaan      INT         NOT NULL DEFAULT 0,
    error_terakhir VARCHAR(255)
);
CREATE INDEX idx_antrean_tertunda ON ANTREAN_SINKRON(selesai_pada);

CREATE INDEX idx_pengiriman_pelanggan ON PENGIRIMAN(id_pelanggan, status_pengiriman);

-- Koordinat cabang disimpan di MySQL; sinkronisasi mengubahnya menjadi GeoJSON "lokasi" di MongoDB.
ALTER TABLE KANTOR_CABANG ADD COLUMN latitude DECIMAL(9,6);
ALTER TABLE KANTOR_CABANG ADD COLUMN longitude DECIMAL(9,6);
UPDATE KANTOR_CABANG SET latitude = -7.330500, longitude = 112.766300 WHERE id_cabang = 'CBG001';
UPDATE KANTOR_CABANG SET latitude = -6.955100, longitude = 110.460900 WHERE id_cabang = 'CBG002';
UPDATE KANTOR_CABANG SET latitude = -6.171500, longitude = 106.940600 WHERE id_cabang = 'CBG003';
UPDATE KANTOR_CABANG SET latitude = -6.941600, longitude = 107.630900 WHERE id_cabang = 'CBG004';
UPDATE KANTOR_CABANG SET latitude = -7.760100, longitude = 110.408700 WHERE id_cabang = 'CBG005';
UPDATE KANTOR_CABANG SET latitude = -7.908600, longitude = 112.642700 WHERE id_cabang = 'CBG006';
UPDATE KANTOR_CABANG SET latitude = -7.816600, longitude = 112.016100 WHERE id_cabang = 'CBG007';
