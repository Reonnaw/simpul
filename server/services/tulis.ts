// Pola tulis untuk aksi pengguna: satu transaksi MySQL (termasuk catatan ANTREAN_SINKRON), lalu antrean diterapkan ke MongoDB.
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { pool } from "../../lib/db/mysql.ts";
import { prosesAntrean } from "./sinkron.ts";

// galat yang pesannya aman ditampilkan ke pengguna; galat lain hanya masuk log server
export class Galat extends Error {}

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
