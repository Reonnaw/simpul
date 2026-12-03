"use server";
import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2/promise";
import { BAHAYA, KATEGORI, LAYANAN, PRIORITAS, STATUS } from "@/lib/opsi";
import { bacaSesi, wajib } from "@/lib/auth/sesi";
import { antre } from "@/server/services/sinkron";
import { SQL_PASANGAN, perbaruiPenugasan } from "@/server/services/penugasan";
import { sekarangWib } from "@/lib/format";
import { Galat, ambil, angka, catat, kembali, kode, nomorBaru, pilih, simpan, tanggalIsian } from "@/server/services/tulis";

// dipakai admin (memilih pelanggan) dan pelanggan (selalu atas namanya sendiri)
export async function tambahPengiriman(form: FormData) {
    const sesi = await bacaSesi();
    if (!sesi || sesi.peran === "pengemudi") redirect("/keluar");
    const ke = sesi.peran === "pelanggan" ? "/pelanggan" : "/perusahaan/pengiriman";
    const kode_baru: string[] = [];
    kembali(ke, await simpan("tambahPengiriman", async (conn) => {
        const pelanggan = sesi.peran === "pelanggan" ? sesi.pelanggan! : kode(form, "id_pelanggan", "PLG");
        const asal = kode(form, "id_cabang_asal", "CBG");
        const tujuan = kode(form, "id_cabang_tujuan", "CBG");
        if (asal === tujuan) throw new Galat("Cabang asal dan tujuan harus berbeda.");
        const estimasi = tanggalIsian(form, "tanggal_estimasi_tiba");
        const layanan = pilih(form, "jenis_layanan", LAYANAN);
        const prioritas = pilih(form, "prioritas_kiriman", PRIORITAS);
        const barang = [ambil(form, "deskripsi_barang"), pilih(form, "kategori_barang", KATEGORI), angka(form, "berat_kg"),
            angka(form, "volume_m3"), angka(form, "nilai_barang"), pilih(form, "tingkat_bahaya", BAHAYA)];

        // nomor diambil dari NOMOR_URUT yang dikunci FOR UPDATE, di transaksi yang sama dengan INSERT
        const idKirim = await nomorBaru(conn, "KRM");
        const idBarang = await nomorBaru(conn, "BRG");
        await conn.execute(
            `INSERT INTO PENGIRIMAN (id_pengiriman, id_pelanggan, id_cabang_asal, id_cabang_tujuan, id_penugasan,
                tanggal_pesan, tanggal_estimasi_tiba, status_pengiriman, jenis_layanan, prioritas_kiriman)
            VALUES (?, ?, ?, ?, NULL, CURDATE(), ?, 'Menunggu Penjadwalan', ?, ?)`,
            [idKirim, pelanggan, asal, tujuan, estimasi, layanan, prioritas]);
        await conn.execute(
            `INSERT INTO DETAIL_BARANG (id_barang, id_pengiriman, deskripsi_barang, kategori_barang, berat_kg,
                volume_m3, nilai_barang, tingkat_bahaya)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [idBarang, idKirim, ...barang]);
        await antre(conn, "PENGIRIMAN", { id_pengiriman: idKirim });
        await antre(conn, "DETAIL_BARANG", { id_barang: idBarang });
        kode_baru.push(idKirim, idBarang);
        return `Pengiriman ${idKirim} tersimpan.`;
    }, () => catat(sesi, "INSERT", { id_pengiriman: kode_baru[0], id_barang: kode_baru[1] })));
}

export async function ubahStatus(form: FormData) {
    const sesi = await wajib("perusahaan");
    let id = "";
    kembali("/perusahaan/pengiriman", await simpan("ubahStatus", async (conn) => {
        id = kode(form, "id", "KRM");
        const status = pilih(form, "status", STATUS);
        const [ada] = await conn.query<RowDataPacket[]>("SELECT id_penugasan FROM PENGIRIMAN WHERE id_pengiriman = ? FOR UPDATE", [id]);
        if (ada.length === 0) throw new Galat(`Pengiriman ${id} tidak ditemukan.`);
        if (status !== "Menunggu Penjadwalan" && !ada[0].id_penugasan) throw new Galat(`Jadwalkan ${id} ke truk lebih dulu sebelum mengubah statusnya.`);
        await conn.execute("UPDATE PENGIRIMAN SET status_pengiriman = ? WHERE id_pengiriman = ?", [status, id]);
        await antre(conn, "PENGIRIMAN", { id_pengiriman: id });
        if (ada[0].id_penugasan) await perbaruiPenugasan(conn, ada[0].id_penugasan);
        return `Status ${id} diperbarui.`;
    }, () => catat(sesi, "UPDATE", { id_pengiriman: id })));
}

// input datetime-local ("2026-12-05T08:00") menjadi DATETIME MySQL
function waktuIsian(f: FormData, k: string) {
    const v = ambil(f, k, 16);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) throw new Galat("Isi tanggal dan jam dengan lengkap.");
    return `${v.replace("T", " ")}:00`;
}

// Admin menugaskan pesanan yang menunggu ke satu pasangan truk-pengemudi. Rute transit = cabang singgah (bila ada) lalu cabang tujuan.
export async function jadwalkanPengiriman(form: FormData) {
    const sesi = await wajib("perusahaan");
    let id = "", tugas = "";
    kembali("/perusahaan/pengiriman", await simpan("jadwalkanPengiriman", async (conn) => {
        id = kode(form, "id", "KRM");
        const [pengemudi, kendaraan] = ambil(form, "pasangan", 13).split("|");
        if (!/^PGM\d{3}$/.test(pengemudi) || !/^KND\d{3}$/.test(kendaraan ?? "")) throw new Galat("Pilih truk dan pengemudi.");
        const berangkat = waktuIsian(form, "berangkat");
        const tiba = waktuIsian(form, "tiba");
        if (berangkat < sekarangWib()) throw new Galat("Waktu berangkat tidak boleh sudah lewat.");
        if (tiba <= berangkat) throw new Galat("Estimasi tiba harus setelah waktu berangkat.");
        const singgah = String(form.get("singgah") ?? "");
        if (singgah && !/^CBG\d{3}$/.test(singgah)) throw new Galat("Pilihan cabang singgah tidak valid.");
        const uangJalan = form.get("uang_jalan") ? angka(form, "uang_jalan") : null;

        const [kirim] = await conn.query<RowDataPacket[]>(
            `SELECT p.id_cabang_asal, p.id_cabang_tujuan, p.id_penugasan, p.status_pengiriman,
                (SELECT COALESCE(SUM(berat_kg), 0) FROM DETAIL_BARANG b WHERE b.id_pengiriman = p.id_pengiriman) AS berat
             FROM PENGIRIMAN p WHERE p.id_pengiriman = ? FOR UPDATE`, [id]);
        if (kirim.length === 0) throw new Galat(`Pengiriman ${id} tidak ditemukan.`);
        const k = kirim[0];
        if (k.id_penugasan || k.status_pengiriman !== "Menunggu Penjadwalan") throw new Galat(`${id} sudah dijadwalkan atau tidak lagi menunggu.`);
        if (singgah && (singgah === k.id_cabang_asal || singgah === k.id_cabang_tujuan)) throw new Galat("Cabang singgah harus berbeda dari asal dan tujuan.");

        // kunci baris pengemudi dan truk supaya dua admin tidak menjadwalkan pasangan yang sama bersamaan
        await conn.query("SELECT 1 FROM PENGEMUDI WHERE id_pengemudi = ? FOR UPDATE", [pengemudi]);
        await conn.query("SELECT 1 FROM KENDARAAN WHERE id_kendaraan = ? FOR UPDATE", [kendaraan]);
        const [pasangan] = await conn.query<RowDataPacket[]>(`${SQL_PASANGAN} AND o.id_pengemudi = ? AND o.id_kendaraan = ?`,
            [pengemudi, kendaraan]);
        if (pasangan.length === 0) throw new Galat("Truk atau pengemudi itu sudah tidak tersedia. Pilih yang lain.");
        if (Number(k.berat) > Number(pasangan[0].kapasitas_berat_kg)) throw new Galat("Berat barang melebihi kapasitas truk yang dipilih.");
        const [cuti] = await conn.query<RowDataPacket[]>(
            `SELECT 1 FROM JADWAL_CUTI_PENGEMUDI WHERE id_pengemudi = ? AND status_persetujuan = 'Disetujui'
             AND tanggal_mulai_cuti <= DATE(?) AND tanggal_selesai_cuti >= DATE(?)`, [pengemudi, tiba, berangkat]);
        if (cuti.length > 0) throw new Galat(`${pasangan[0].nama_pengemudi} sedang cuti pada tanggal itu.`);

        tugas = await nomorBaru(conn, "TGS");
        await conn.execute(
            `INSERT INTO PENUGASAN_ARMADA (id_penugasan, id_kendaraan, id_pengemudi, waktu_berangkat, waktu_tiba_estimasi, status_penugasan, uang_jalan)
             VALUES (?, ?, ?, ?, ?, 'Dijadwalkan', ?)`, [tugas, kendaraan, pengemudi, berangkat, tiba, uangJalan]);
        await antre(conn, "PENUGASAN_ARMADA", { id_penugasan: tugas });

        // titik singgah diperkirakan di tengah perjalanan
        const tengah = new Date((Date.parse(`${berangkat.replace(" ", "T")}Z`) + Date.parse(`${tiba.replace(" ", "T")}Z`)) / 2)
            .toISOString().slice(0, 19).replace("T", " ");
        const titik: [string, string][] = singgah ? [[singgah, tengah], [k.id_cabang_tujuan, tiba]] : [[k.id_cabang_tujuan, tiba]];
        for (const [urutan, [cabang, perkiraan]] of titik.entries()) {
            const idTransit = await nomorBaru(conn, "TRS");
            await conn.execute(
                "INSERT INTO RUTE_TRANSIT (id_transit, id_penugasan, id_cabang, urutan_transit, waktu_estimasi_tiba) VALUES (?, ?, ?, ?, ?)",
                [idTransit, tugas, cabang, urutan + 1, perkiraan]);
            await antre(conn, "RUTE_TRANSIT", { id_transit: idTransit });
        }

        await conn.execute("UPDATE PENGIRIMAN SET id_penugasan = ?, tanggal_estimasi_tiba = DATE(?) WHERE id_pengiriman = ?", [tugas, tiba, id]);
        await antre(conn, "PENGIRIMAN", { id_pengiriman: id });
        return `${id} dijadwalkan: ${pasangan[0].plat_nomor} bersama ${pasangan[0].nama_pengemudi}.`;
    }, () => catat(sesi, "UPDATE", { id_pengiriman: id, id_penugasan: tugas })));
}

// Pelanggan hanya bisa membatalkan pesanannya sendiri selama belum dijadwalkan ke truk.
export async function batalkanPesanan(form: FormData) {
    const sesi = await wajib("pelanggan");
    let id = "";
    kembali("/pelanggan", await simpan("batalkanPesanan", async (conn) => {
        id = kode(form, "id", "KRM");
        const [p] = await conn.query<RowDataPacket[]>(
            "SELECT status_pengiriman, id_penugasan FROM PENGIRIMAN WHERE id_pengiriman = ? AND id_pelanggan = ? FOR UPDATE", [id, sesi.pelanggan]);
        if (p.length === 0) throw new Galat("Pesanan tidak ditemukan.");
        if (p[0].id_penugasan || p[0].status_pengiriman !== "Menunggu Penjadwalan") {
            throw new Galat(`${id} sudah dijadwalkan sehingga tidak bisa dibatalkan dari sini. Hubungi kantor cabang asal.`);
        }
        await conn.execute("UPDATE PENGIRIMAN SET status_pengiriman = 'Dibatalkan' WHERE id_pengiriman = ?", [id]);
        await antre(conn, "PENGIRIMAN", { id_pengiriman: id });
        return `Pesanan ${id} dibatalkan.`;
    }, () => catat(sesi, "UPDATE", { id_pengiriman: id, status: "Dibatalkan" })));
}

// ON DELETE CASCADE menghapus barang, faktur, pembayaran, dan asuransinya; antrean meniru aturan yang sama di MongoDB
export async function hapusPengiriman(form: FormData) {
    const sesi = await wajib("perusahaan");
    let id = "";
    kembali("/perusahaan/pengiriman", await simpan("hapusPengiriman", async (conn) => {
        id = kode(form, "id", "KRM");
        const [ada] = await conn.query<RowDataPacket[]>("SELECT 1 FROM PENGIRIMAN WHERE id_pengiriman = ? FOR UPDATE", [id]);
        if (ada.length === 0) throw new Galat(`Pengiriman ${id} tidak ditemukan.`);
        await conn.execute("DELETE FROM PENGIRIMAN WHERE id_pengiriman = ?", [id]);
        await antre(conn, "PENGIRIMAN", { id_pengiriman: id }, "hapus");
        return `Pengiriman ${id} dihapus beserta barang, faktur, dan asuransinya.`;
    }, () => catat(sesi, "DELETE", { id_pengiriman: id })));
}
