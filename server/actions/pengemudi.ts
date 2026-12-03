"use server";
import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2/promise";
import { wajib } from "@/lib/auth/sesi";
import { hariIniWib, sekarangWib, tanggal } from "@/lib/format";
import { JENIS_CUTI, STATUS_PENGEMUDI } from "@/lib/opsi";
import { antre } from "@/server/services/sinkron";
import { perbaruiPenugasan } from "@/server/services/penugasan";
import { Galat, kembali, simpan } from "@/server/services/tulis";

// Semua aksi pengemudi hanya menyentuh data milik penugasannya sendiri (id_pengemudi dari sesi, bukan dari form).

const isian = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const TUGAS_AKTIF = "pa.status_penugasan IN ('Dijadwalkan','Berjalan')";

async function pengemudiSaya() {
    const sesi = await wajib("pengemudi");
    if (!sesi.pengemudi) redirect("/keluar");
    return sesi.pengemudi;
}

export async function ubahStatusKiriman(form: FormData) {
    const saya = await pengemudiSaya();
    const id = isian(form, "id");
    const status = isian(form, "status");
    kembali("/pengemudi", await simpan("ubahStatusKiriman", async (conn) => {
        if (!/^KRM\d{3}$/.test(id) || !STATUS_PENGEMUDI.includes(status)) throw new Galat("Pilihan status tidak valid.");
        const [milik] = await conn.query<RowDataPacket[]>(
            `SELECT p.id_penugasan FROM PENGIRIMAN p JOIN PENUGASAN_ARMADA pa ON pa.id_penugasan = p.id_penugasan
             WHERE p.id_pengiriman = ? AND pa.id_pengemudi = ? AND ${TUGAS_AKTIF} FOR UPDATE`, [id, saya]);
        if (milik.length === 0) throw new Galat("Kiriman ini tidak ada di tugas aktifmu.");
        await conn.execute("UPDATE PENGIRIMAN SET status_pengiriman = ? WHERE id_pengiriman = ?", [status, id]);
        await antre(conn, "PENGIRIMAN", { id_pengiriman: id });
        await perbaruiPenugasan(conn, milik[0].id_penugasan);
        return `Status ${id} sekarang ${status}.`;
    }));
}

// hanya titik transit berikutnya (urutan terkecil yang belum dicatat) yang boleh dicatat
export async function catatTiba(form: FormData) {
    const saya = await pengemudiSaya();
    const id = isian(form, "id");
    kembali("/pengemudi", await simpan("catatTiba", async (conn) => {
        if (!/^TRS\d{3}$/.test(id)) throw new Galat("Titik transit tidak valid.");
        const [titik] = await conn.query<RowDataPacket[]>(
            `SELECT rt.id_transit FROM RUTE_TRANSIT rt JOIN PENUGASAN_ARMADA pa ON pa.id_penugasan = rt.id_penugasan
             WHERE rt.id_transit = ? AND pa.id_pengemudi = ? AND ${TUGAS_AKTIF} AND rt.waktu_aktual_tiba IS NULL
               AND NOT EXISTS (SELECT 1 FROM RUTE_TRANSIT r2 WHERE r2.id_penugasan = rt.id_penugasan
                               AND r2.urutan_transit < rt.urutan_transit AND r2.waktu_aktual_tiba IS NULL)`, [id, saya]);
        if (titik.length === 0) throw new Galat("Titik ini belum bisa dicatat. Catat titik transit sebelumnya lebih dulu.");
        const jam = sekarangWib();
        await conn.execute("UPDATE RUTE_TRANSIT SET waktu_aktual_tiba = ? WHERE id_transit = ?", [jam, id]);
        await antre(conn, "RUTE_TRANSIT", { id_transit: id });
        return `Tiba di transit tercatat pukul ${jam.slice(11, 16)} WIB.`;
    }));
}

export async function ajukanCuti(form: FormData) {
    const saya = await pengemudiSaya();
    const mulai = isian(form, "mulai");
    const selesai = isian(form, "selesai");
    const jenis = isian(form, "jenis");
    const alasan = isian(form, "alasan");
    kembali("/pengemudi/lisensi", await simpan("ajukanCuti", async (conn) => {
        const tgl = /^\d{4}-\d{2}-\d{2}$/;
        if (!tgl.test(mulai) || !tgl.test(selesai)) throw new Galat("Isi tanggal mulai dan selesai.");
        if (mulai < hariIniWib()) throw new Galat("Tanggal mulai tidak boleh sebelum hari ini.");
        if (selesai < mulai) throw new Galat("Tanggal selesai harus sama atau setelah tanggal mulai.");
        if (!JENIS_CUTI.includes(jenis)) throw new Galat("Pilih jenis cuti.");
        if (!alasan || alasan.length > 255) throw new Galat("Tulis alasan cuti (maksimal 255 karakter).");
        const [bentrok] = await conn.query<RowDataPacket[]>(
            `SELECT 1 FROM JADWAL_CUTI_PENGEMUDI WHERE id_pengemudi = ?
             AND ((tanggal_mulai_cuti <= ? AND tanggal_selesai_cuti >= ? AND status_persetujuan <> 'Ditolak') OR tanggal_mulai_cuti = ?)`,
            [saya, selesai, mulai, mulai]);
        if (bentrok.length > 0) throw new Galat("Tanggal itu bertabrakan dengan pengajuan cuti lain.");
        await conn.execute(
            `INSERT INTO JADWAL_CUTI_PENGEMUDI (id_pengemudi, tanggal_mulai_cuti, tanggal_selesai_cuti, jenis_cuti, alasan_cuti,
                tanggal_pengajuan, status_persetujuan) VALUES (?, ?, ?, ?, ?, ?, 'Diajukan')`,
            [saya, mulai, selesai, jenis, alasan, hariIniWib()]);
        await antre(conn, "JADWAL_CUTI_PENGEMUDI", { id_pengemudi: saya, tanggal_mulai_cuti: mulai });
        return "Pengajuan cuti terkirim. Admin perusahaan akan memeriksanya.";
    }));
}

// dipakai admin perusahaan di halaman Pengajuan cuti
export async function putuskanCuti(form: FormData) {
    const sesi = await wajib("perusahaan");
    const id = isian(form, "id");
    const mulai = isian(form, "mulai");
    const keputusan = isian(form, "keputusan");
    kembali("/perusahaan/cuti", await simpan("putuskanCuti", async (conn) => {
        if (!/^PGM\d{3}$/.test(id) || !/^\d{4}-\d{2}-\d{2}$/.test(mulai) || !["Disetujui", "Ditolak"].includes(keputusan)) {
            throw new Galat("Pilihan tidak valid.");
        }
        const [ada] = await conn.query<RowDataPacket[]>(
            `SELECT p.nama_pengemudi FROM JADWAL_CUTI_PENGEMUDI c JOIN PENGEMUDI p ON p.id_pengemudi = c.id_pengemudi
             WHERE c.id_pengemudi = ? AND c.tanggal_mulai_cuti = ? AND c.status_persetujuan = 'Diajukan' FOR UPDATE`,
            [id, mulai]);
        if (ada.length === 0) throw new Galat("Pengajuan ini sudah diputuskan sebelumnya.");
        await conn.execute(
            "UPDATE JADWAL_CUTI_PENGEMUDI SET status_persetujuan = ?, disetujui_oleh = ? WHERE id_pengemudi = ? AND tanggal_mulai_cuti = ?",
            [keputusan, sesi.nama.slice(0, 100), id, mulai]);
        await antre(conn, "JADWAL_CUTI_PENGEMUDI", { id_pengemudi: id, tanggal_mulai_cuti: mulai });
        return `Cuti ${ada[0].nama_pengemudi} mulai ${tanggal(mulai)} ${keputusan.toLowerCase()}.`;
    }));
}
