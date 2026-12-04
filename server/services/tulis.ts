// Pola tulis untuk aksi pengguna: satu transaksi MySQL (termasuk catatan ANTREAN_SINKRON), lalu antrean diterapkan ke MongoDB.
import { redirect } from "next/navigation";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import type { Sesi } from "../../lib/auth/token.ts";
import { getDb } from "../../lib/db/mongo.ts";
import { pool } from "../../lib/db/mysql.ts";
import { prosesAntrean } from "./sinkron.ts";

// galat yang pesannya aman ditampilkan ke pengguna; galat lain hanya masuk log server
export class Galat extends Error {}

// --- validasi input (batas kepercayaan: semua data form dicek di server) ---
const TIDAK_VALID = "Isian formulir belum lengkap atau tidak valid. Periksa lagi.";
export function ambil(f: FormData, k: string, max = 150) {
    const v = String(f.get(k) ?? "").trim();
    if (!v || v.length > max) throw new Galat(TIDAK_VALID);
    return v;
}
// isian yang boleh kosong: kosong menjadi NULL, terlalu panjang tetap ditolak
export function opsional(f: FormData, k: string, max: number) {
    const v = String(f.get(k) ?? "").trim();
    if (v.length > max) throw new Galat(TIDAK_VALID);
    return v || null;
}
export function pilih(f: FormData, k: string, opsi: string[]) {
    const v = ambil(f, k);
    if (!opsi.includes(v)) throw new Galat(TIDAK_VALID);
    return v;
}
export function kode(f: FormData, k: string, awalan: string) {
    const v = ambil(f, k, 6);
    if (!new RegExp(`^${awalan}\\d{3}$`).test(v)) throw new Galat(TIDAK_VALID);
    return v;
}
export function angka(f: FormData, k: string) {
    const v = Number(f.get(k));
    if (!Number.isFinite(v) || v <= 0) throw new Galat(TIDAK_VALID);
    return v;
}
export function tanggalIsian(f: FormData, k: string) {
    const v = ambil(f, k, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Galat(TIDAK_VALID);
    return v;
}

// log aktivitas hanya ada di MongoDB; ditulis setelah COMMIT agar transaksi yang batal tidak tercatat
export async function catat(sesi: Sesi, aksi: string, detail: object) {
    await (await getDb()).collection("LOG_AKTIVITAS").insertOne({
        aksi, detail, aktor: { id_akun: sesi.id, peran: sesi.peran }, waktu: new Date(), dibaca: false });
}

export const kembali = (ke: string, pesan: string) => redirect(`${ke}?msg=${encodeURIComponent(pesan)}`);

// pengganti MAX() + 1: baris awalan dikunci sampai transaksi selesai, jadi dua penyimpanan bersamaan tidak dapat nomor sama
export async function nomorBaru(conn: PoolConnection, awalan: string) {
    const [baris] = await conn.query<RowDataPacket[]>("SELECT nilai FROM NOMOR_URUT WHERE awalan = ? FOR UPDATE", [awalan]);
    if (baris.length === 0) throw new Error(`Awalan ${awalan} belum ada di NOMOR_URUT`);
    const nilai = Number(baris[0].nilai) + 1;
    await conn.execute("UPDATE NOMOR_URUT SET nilai = ? WHERE awalan = ?", [nilai, awalan]);
    return awalan + String(nilai).padStart(3, "0");
}

// `setelah` dijalankan hanya bila COMMIT berhasil (mis. menulis log aktivitas)
export async function simpan(nama: string, kerja: (conn: PoolConnection) => Promise<string>, setelah?: () => Promise<unknown>): Promise<string> {
    const conn = await pool.getConnection();
    let pesan: string;
    try {
        await conn.beginTransaction();
        pesan = await kerja(conn);
        await conn.commit();
    } catch (e) {
        await conn.rollback().catch(() => {});
        if (e instanceof Galat) return e.message;
        console.error(`[${nama}]`, e);
        if ((e as { errno?: number }).errno === 1451) return "Data ini tidak bisa dihapus karena masih dipakai data lain.";
        return "Perubahan gagal disimpan. Tidak ada data yang berubah; coba lagi.";
    } finally {
        conn.release();
    }
    // MySQL sudah tersimpan; bila MongoDB gagal, catatannya tetap di antrean dan diterapkan pada perubahan berikutnya
    await prosesAntrean().catch((e) => console.error("[sinkron]", e));
    await setelah?.().catch((e) => console.error(`[${nama}] setelah commit`, e));
    return pesan;
}
