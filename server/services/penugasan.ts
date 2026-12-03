// Penugasan truk: pasangan truk-pengemudi yang boleh dijadwalkan, dan status penugasan yang mengikuti kirimannya.
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { antre } from "./sinkron.ts";

// Pengemudi hanya boleh membawa truk yang otorisasinya aktif; keduanya harus tersedia dan tidak sedang punya tugas lain.
export const SQL_PASANGAN = `SELECT DISTINCT o.id_pengemudi, o.id_kendaraan, pg.nama_pengemudi, k.plat_nomor, k.jenis_kendaraan,
    k.kapasitas_berat_kg, c.nama_cabang AS pool
FROM OTORISASI_OPERASIONAL o
JOIN PENGEMUDI pg ON pg.id_pengemudi = o.id_pengemudi
JOIN KENDARAAN k ON k.id_kendaraan = o.id_kendaraan
JOIN KANTOR_CABANG c ON c.id_cabang = k.id_cabang_pool
WHERE o.status_otorisasi = 'Aktif' AND (o.tanggal_kedaluwarsa IS NULL OR o.tanggal_kedaluwarsa >= CURDATE())
  AND pg.status_ketersediaan = 'Tersedia' AND k.status_kendaraan = 'Tersedia'
  AND NOT EXISTS (SELECT 1 FROM PENUGASAN_ARMADA pa WHERE pa.status_penugasan IN ('Dijadwalkan', 'Berjalan')
                  AND (pa.id_pengemudi = o.id_pengemudi OR pa.id_kendaraan = o.id_kendaraan))`;

type StatusTugas = "Dijadwalkan" | "Berjalan" | "Selesai";
const TUNTAS = ["Terkirim", "Dibatalkan"];
const JALAN = ["Dalam Perjalanan", "Transit", "Terkirim"];

export function statusPenugasan(statusKiriman: string[]): StatusTugas {
    if (statusKiriman.length > 0 && statusKiriman.every((s) => TUNTAS.includes(s))) return "Selesai";
    if (statusKiriman.some((s) => JALAN.includes(s))) return "Berjalan";
    return "Dijadwalkan";
}

// [status pengemudi, status kendaraan] untuk setiap status penugasan
const IKUTAN: Record<StatusTugas, [string, string]> = {
    Dijadwalkan: ["Tersedia", "Tersedia"],
    Berjalan: ["Bertugas", "Dalam Perjalanan"],
    Selesai: ["Tersedia", "Tersedia"],
};

// Dipanggil di transaksi yang sama setiap kali status kiriman berubah.
export async function perbaruiPenugasan(conn: PoolConnection, idPenugasan: string) {
    const [tugas] = await conn.query<RowDataPacket[]>(
        "SELECT status_penugasan, id_pengemudi, id_kendaraan FROM PENUGASAN_ARMADA WHERE id_penugasan = ? FOR UPDATE", [idPenugasan]);
    if (tugas.length === 0 || tugas[0].status_penugasan === "Dibatalkan") return;
    const [kiriman] = await conn.query<RowDataPacket[]>("SELECT status_pengiriman FROM PENGIRIMAN WHERE id_penugasan = ?", [idPenugasan]);
    const baru = statusPenugasan(kiriman.map((k) => String(k.status_pengiriman)));
    if (baru === tugas[0].status_penugasan) return;

    const { id_pengemudi, id_kendaraan } = tugas[0];
    const [pengemudi, kendaraan] = IKUTAN[baru];
    await conn.execute("UPDATE PENUGASAN_ARMADA SET status_penugasan = ? WHERE id_penugasan = ?", [baru, idPenugasan]);
    await conn.execute("UPDATE PENGEMUDI SET status_ketersediaan = ? WHERE id_pengemudi = ?", [pengemudi, id_pengemudi]);
    await conn.execute("UPDATE KENDARAAN SET status_kendaraan = ? WHERE id_kendaraan = ?", [kendaraan, id_kendaraan]);
    await antre(conn, "PENUGASAN_ARMADA", { id_penugasan: idPenugasan });
    await antre(conn, "PENGEMUDI", { id_pengemudi });
    await antre(conn, "KENDARAAN", { id_kendaraan });
}
