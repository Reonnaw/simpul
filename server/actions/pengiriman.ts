"use server";
import { redirect } from "next/navigation";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "@/lib/db/mysql";
import { getDb } from "@/lib/db/mongo";
import { BAHAYA, KATEGORI, LAYANAN, PRIORITAS, STATUS } from "@/lib/opsi";
import { bacaSesi, wajib } from "@/lib/auth/sesi";
import type { Sesi } from "@/lib/auth/token";

// dokumen Mongo di proyek ini memakai _id berupa kode teks (KRM001), bukan ObjectId
type Dok = { _id: string; [kolom: string]: unknown };

// --- validasi input (batas kepercayaan: semua data form dicek di server) ---
function ambil(f: FormData, k: string, max = 150) {
    const v = String(f.get(k) ?? "").trim();
    if (!v || v.length > max) throw new Error(`Kolom ${k} wajib diisi (maks ${max} karakter)`);
    return v;
}
function pilih(f: FormData, k: string, opsi: string[]) {
    const v = ambil(f, k);
    if (!opsi.includes(v)) throw new Error(`Nilai ${k} tidak valid`);
    return v;
}
function kode(f: FormData, k: string, awalan: string) {
    const v = ambil(f, k, 6);
    if (!new RegExp(`^${awalan}\\d{3}$`).test(v)) throw new Error(`Kode ${k} tidak valid`);
    return v;
}
function angka(f: FormData, k: string) {
    const v = Number(f.get(k));
    if (!Number.isFinite(v) || v <= 0) throw new Error(`${k} harus angka lebih dari 0`);
    return v;
}

// shortcut: ID berikutnya = MAX + 1 dari MySQL dan MongoDB; dua user bersamaan bisa bentrok PK (transaksi gagal, aman). Ganti dengan sequence kalau multi-user.
async function idBerikut(conn: PoolConnection, tabel: string, kolom: string, awalan: string) {
    const [rows] = await conn.query<RowDataPacket[]>(`SELECT MAX(${kolom}) AS m FROM ${tabel}`);
    const [doc] = await (await getDb()).collection<Dok>(tabel)
        .find({}, { projection: { _id: 1 } }).sort({ _id: -1 }).limit(1).toArray();
    const angkaId = [rows[0].m, doc?._id].filter(Boolean).map((v) => Number(String(v).slice(3)));
    return awalan + String(Math.max(0, ...angkaId) + 1).padStart(3, "0");
}

async function catat(sesi: Sesi, aksi: string, detail: object) {
    await (await getDb()).collection("LOG_AKTIVITAS").insertOne({
        aksi, detail, aktor: { id_akun: sesi.id, peran: sesi.peran }, waktu: new Date(), dibaca: false });
}

const kembali = (ke: string, pesan: string) => redirect(`${ke}?msg=${encodeURIComponent(pesan)}`);

// dipakai admin (memilih pelanggan) dan pelanggan (selalu atas namanya sendiri)
export async function tambahPengiriman(form: FormData) {
    const sesi = await bacaSesi();
    if (!sesi || sesi.peran === "pengemudi") redirect("/masuk");
    const ke = sesi.peran === "pelanggan" ? "/pelanggan" : "/perusahaan/pengiriman";
    let pesan = "";
    let committed = false;
    const conn = await pool.getConnection();
    try {
        const pelanggan = sesi.peran === "pelanggan" ? sesi.pelanggan! : kode(form, "id_pelanggan", "PLG");
        const asal = kode(form, "id_cabang_asal", "CBG");
        const tujuan = kode(form, "id_cabang_tujuan", "CBG");
        if (asal === tujuan) throw new Error("Cabang asal dan tujuan harus berbeda");
        const estimasi = ambil(form, "tanggal_estimasi_tiba", 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(estimasi)) throw new Error("Tanggal tidak valid");
        const layanan = pilih(form, "jenis_layanan", LAYANAN);
        const prioritas = pilih(form, "prioritas_kiriman", PRIORITAS);
        const barang = {
            deskripsi_barang: ambil(form, "deskripsi_barang"),
            kategori_barang: pilih(form, "kategori_barang", KATEGORI),
            berat_kg: angka(form, "berat_kg"),
            volume_m3: angka(form, "volume_m3"),
            nilai_barang: angka(form, "nilai_barang"),
            tingkat_bahaya: pilih(form, "tingkat_bahaya", BAHAYA),
        };

        await conn.beginTransaction();
        const idKirim = await idBerikut(conn, "PENGIRIMAN", "id_pengiriman", "KRM");
        const idBarang = await idBerikut(conn, "DETAIL_BARANG", "id_barang", "BRG");
        await conn.execute(
            `INSERT INTO PENGIRIMAN (id_pengiriman, id_pelanggan, id_cabang_asal, id_cabang_tujuan, id_penugasan,
                tanggal_pesan, tanggal_estimasi_tiba, status_pengiriman, jenis_layanan, prioritas_kiriman)
            VALUES (?, ?, ?, ?, NULL, CURDATE(), ?, 'Menunggu Penjadwalan', ?, ?)`,
            [idKirim, pelanggan, asal, tujuan, estimasi, layanan, prioritas]);
        await conn.execute(
            `INSERT INTO DETAIL_BARANG (id_barang, id_pengiriman, deskripsi_barang, kategori_barang, berat_kg,
                volume_m3, nilai_barang, tingkat_bahaya)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [idBarang, idKirim, barang.deskripsi_barang, barang.kategori_barang, barang.berat_kg, barang.volume_m3,
                barang.nilai_barang, barang.tingkat_bahaya]);
        await conn.commit();
        committed = true;

        // shortcut: dual-write tanpa transaksi lintas database; kalau MongoDB gagal, data MySQL tetap tersimpan
        const db = await getDb();
        await db.collection<Dok>("PENGIRIMAN").insertOne({
            _id: idKirim, id_pelanggan: pelanggan, id_cabang_asal: asal, id_cabang_tujuan: tujuan,
            tanggal_pesan: new Date(), tanggal_estimasi_tiba: new Date(estimasi),
            status_pengiriman: "Menunggu Penjadwalan", jenis_layanan: layanan, prioritas_kiriman: prioritas });
        await db.collection<Dok>("DETAIL_BARANG").insertOne({ _id: idBarang, id_pengiriman: idKirim, ...barang });
        await catat(sesi, "INSERT", { id_pengiriman: idKirim, id_barang: idBarang });
        pesan = `Pengiriman ${idKirim} tersimpan.`;
    } catch (e) {
        if (!committed) await conn.rollback().catch(() => {});
        console.error("[tambahPengiriman]", e);
        pesan = committed ? "Pengiriman tersimpan, tetapi sebagian data belum diperbarui. Hubungi admin." : "Pengiriman gagal disimpan. Tidak ada data yang berubah; coba lagi.";
    } finally {
        conn.release();
    }
    kembali(ke, pesan);
}

export async function ubahStatus(form: FormData) {
    const sesi = await wajib("perusahaan");
    let pesan = "";
    try {
        const id = kode(form, "id", "KRM");
        const status = pilih(form, "status", STATUS);
        const [res] = await pool.execute<ResultSetHeader>(
            "UPDATE PENGIRIMAN SET status_pengiriman = ? WHERE id_pengiriman = ?", [status, id]);
        await (await getDb()).collection<Dok>("PENGIRIMAN").updateOne({ _id: id }, { $set: { status_pengiriman: status } });
        await catat(sesi, "UPDATE", { id_pengiriman: id, status });
        pesan = res.affectedRows ? `Status ${id} diperbarui.` : `Pengiriman ${id} tidak ditemukan.`;
    } catch (e) {
        console.error("[ubahStatus]", e);
        pesan = "Status gagal diperbarui. Coba lagi.";
    }
    kembali("/perusahaan/pengiriman", pesan);
}

export async function hapusPengiriman(form: FormData) {
    const sesi = await wajib("perusahaan");
    let pesan = "";
    try {
        const id = kode(form, "id", "KRM");
        const [res] = await pool.execute<ResultSetHeader>("DELETE FROM PENGIRIMAN WHERE id_pengiriman = ?", [id]);
        const db = await getDb();
        await db.collection<Dok>("PENGIRIMAN").deleteOne({ _id: id });
        for (const c of ["DETAIL_BARANG", "FAKTUR", "ASURANSI"]) await db.collection(c).deleteMany({ id_pengiriman: id });
        await catat(sesi, "DELETE", { id_pengiriman: id });
        pesan = res.affectedRows ? `Pengiriman ${id} dihapus beserta barang, faktur, dan asuransinya.` : `Pengiriman ${id} tidak ditemukan.`;
    } catch (e) {
        const err = e as { errno?: number; message: string };
        console.error("[hapusPengiriman]", e);
        pesan = err.errno === 1451 ? "Pengiriman ini tidak bisa dihapus karena masih dipakai data lain." : "Pengiriman gagal dihapus. Coba lagi.";
    }
    kembali("/perusahaan/pengiriman", pesan);
}

