"use server";
import type { RowDataPacket } from "mysql2/promise";
import { wajib } from "@/lib/auth/sesi";
import { METODE_BAYAR, pajakDari, statusBayar } from "@/lib/faktur";
import { hariIniWib, rupiah } from "@/lib/format";
import { antre } from "@/server/services/sinkron";
import { Galat, angka, catat, kembali, kode, nomorBaru, pilih, simpan, tanggalIsian } from "@/server/services/tulis";

const KE = "/perusahaan/faktur";

export async function terbitkanFaktur(form: FormData) {
    const sesi = await wajib("perusahaan");
    let id = "";
    kembali(KE, await simpan("terbitkanFaktur", async (conn) => {
        const kirim = kode(form, "id", "KRM");
        const dasar = angka(form, "biaya_dasar");
        const tambahan = form.get("biaya_tambahan") ? angka(form, "biaya_tambahan") : 0;
        const jatuhTempo = tanggalIsian(form, "jatuh_tempo");
        if (jatuhTempo < hariIniWib()) throw new Galat("Jatuh tempo tidak boleh sebelum hari ini.");

        const [p] = await conn.query<RowDataPacket[]>(
            `SELECT p.status_pengiriman, (SELECT COUNT(*) FROM FAKTUR f WHERE f.id_pengiriman = p.id_pengiriman) AS ada
             FROM PENGIRIMAN p WHERE p.id_pengiriman = ? FOR UPDATE`, [kirim]);
        if (p.length === 0) throw new Galat(`Pengiriman ${kirim} tidak ditemukan.`);
        if (Number(p[0].ada) > 0) throw new Galat(`Pengiriman ${kirim} sudah punya faktur.`);
        if (p[0].status_pengiriman === "Dibatalkan") throw new Galat("Pengiriman yang dibatalkan tidak ditagih.");

        id = await nomorBaru(conn, "FKT");
        const pajak = pajakDari(dasar, tambahan);
        await conn.execute(
            `INSERT INTO FAKTUR (id_faktur, id_pengiriman, tanggal_terbit, jatuh_tempo, total_biaya_dasar, biaya_tambahan, pajak, status_pembayaran)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Belum Lunas')`, [id, kirim, hariIniWib(), jatuhTempo, dasar, tambahan, pajak]);
        await antre(conn, "FAKTUR", { id_faktur: id });
        return `Faktur ${id} terbit sebesar ${rupiah(dasar + tambahan + pajak)}.`;
    }, () => catat(sesi, "INSERT", { id_faktur: id })));
}

// Pembayaran bisa dicicil; status faktur dihitung ulang dari seluruh pembayarannya.
export async function catatPembayaran(form: FormData) {
    const sesi = await wajib("perusahaan");
    let id = "", bayar = "";
    kembali(KE, await simpan("catatPembayaran", async (conn) => {
        id = kode(form, "id", "FKT");
        const jumlah = angka(form, "jumlah");
        const metode = pilih(form, "metode", METODE_BAYAR);

        const [f] = await conn.query<RowDataPacket[]>(
            `SELECT status_pembayaran, total_biaya_dasar + COALESCE(biaya_tambahan, 0) + COALESCE(pajak, 0) AS total,
                (SELECT COALESCE(SUM(jumlah), 0) FROM PEMBAYARAN b WHERE b.id_faktur = f.id_faktur) AS dibayar
             FROM FAKTUR f WHERE id_faktur = ? FOR UPDATE`, [id]);
        if (f.length === 0) throw new Galat(`Faktur ${id} tidak ditemukan.`);
        if (f[0].status_pembayaran === "Lunas") throw new Galat(`Faktur ${id} sudah lunas.`);
        const total = Number(f[0].total), sudah = Number(f[0].dibayar);
        if (jumlah > total - sudah) throw new Galat(`Jumlah melebihi sisa tagihan ${rupiah(total - sudah)}.`);

        bayar = await nomorBaru(conn, "BYR");
        await conn.execute(
            "INSERT INTO PEMBAYARAN (id_pembayaran, id_faktur, tanggal_bayar, jumlah, metode_pembayaran, dicatat_oleh) VALUES (?, ?, ?, ?, ?, ?)",
            [bayar, id, hariIniWib(), jumlah, metode, sesi.id]);
        const status = statusBayar(total, sudah + jumlah);
        await conn.execute("UPDATE FAKTUR SET status_pembayaran = ?, metode_pembayaran = ? WHERE id_faktur = ?", [status, metode, id]);
        await antre(conn, "PEMBAYARAN", { id_pembayaran: bayar });
        await antre(conn, "FAKTUR", { id_faktur: id });
        return `Pembayaran ${rupiah(jumlah)} untuk ${id} tercatat. Status: ${status}.`;
    }, () => catat(sesi, "INSERT", { id_faktur: id, id_pembayaran: bayar })));
}
