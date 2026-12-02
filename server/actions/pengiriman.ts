"use server";
import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db/mongo";
import { BAHAYA, KATEGORI, LAYANAN, PRIORITAS, STATUS } from "@/lib/opsi";
import { bacaSesi, wajib } from "@/lib/auth/sesi";
import type { Sesi } from "@/lib/auth/token";
import { antre } from "@/server/services/sinkron";
import { Galat, nomorBaru, simpan } from "@/server/services/tulis";

// --- validasi input (batas kepercayaan: semua data form dicek di server) ---
const TIDAK_VALID = "Isian formulir belum lengkap atau tidak valid. Periksa lagi.";
function ambil(f: FormData, k: string, max = 150) {
    const v = String(f.get(k) ?? "").trim();
    if (!v || v.length > max) throw new Galat(TIDAK_VALID);
    return v;
}
function pilih(f: FormData, k: string, opsi: string[]) {
    const v = ambil(f, k);
    if (!opsi.includes(v)) throw new Galat(TIDAK_VALID);
    return v;
}
function kode(f: FormData, k: string, awalan: string) {
    const v = ambil(f, k, 6);
    if (!new RegExp(`^${awalan}\\d{3}$`).test(v)) throw new Galat(TIDAK_VALID);
    return v;
}
function angka(f: FormData, k: string) {
    const v = Number(f.get(k));
    if (!Number.isFinite(v) || v <= 0) throw new Galat(TIDAK_VALID);
    return v;
}

// log aktivitas hanya ada di MongoDB; ditulis setelah COMMIT agar transaksi yang batal tidak tercatat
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
    const kode_baru: string[] = [];
    kembali(ke, await simpan("tambahPengiriman", async (conn) => {
        const pelanggan = sesi.peran === "pelanggan" ? sesi.pelanggan! : kode(form, "id_pelanggan", "PLG");
        const asal = kode(form, "id_cabang_asal", "CBG");
        const tujuan = kode(form, "id_cabang_tujuan", "CBG");
        if (asal === tujuan) throw new Galat("Cabang asal dan tujuan harus berbeda.");
        const estimasi = ambil(form, "tanggal_estimasi_tiba", 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(estimasi)) throw new Galat(TIDAK_VALID);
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
        const [ada] = await conn.query<RowDataPacket[]>("SELECT 1 FROM PENGIRIMAN WHERE id_pengiriman = ? FOR UPDATE", [id]);
        if (ada.length === 0) throw new Galat(`Pengiriman ${id} tidak ditemukan.`);
        await conn.execute("UPDATE PENGIRIMAN SET status_pengiriman = ? WHERE id_pengiriman = ?", [status, id]);
        await antre(conn, "PENGIRIMAN", { id_pengiriman: id });
        return `Status ${id} diperbarui.`;
    }, () => catat(sesi, "UPDATE", { id_pengiriman: id })));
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
