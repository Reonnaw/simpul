// Pola tulis untuk aksi pengguna: satu transaksi MySQL (termasuk catatan ANTREAN_SINKRON), lalu antrean diterapkan ke MongoDB.
import type { PoolConnection } from "mysql2/promise";
import { pool } from "../../lib/db/mysql.ts";
import { prosesAntrean } from "./sinkron.ts";

// galat yang pesannya aman ditampilkan ke pengguna; galat lain hanya masuk log server
export class Galat extends Error {}

export async function simpan(nama: string, kerja: (conn: PoolConnection) => Promise<string>): Promise<string> {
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
        return "Perubahan gagal disimpan. Tidak ada data yang berubah; coba lagi.";
    } finally {
        conn.release();
    }
    // MySQL sudah tersimpan; bila MongoDB gagal, catatannya tetap di antrean dan diterapkan pada perubahan berikutnya
    await prosesAntrean().catch((e) => console.error("[sinkron]", e));
    return pesan;
}
