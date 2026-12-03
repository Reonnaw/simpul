import { Suspense } from "react";
import { connection } from "next/server";
import type { Document } from "mongodb";
import { runPipeline } from "@/lib/db/mongo";
import { rincianBayar } from "@/lib/faktur";
import { hariIniWib } from "@/lib/format";
import KartuData from "@/components/KartuData";
import type { Kolom } from "@/components/DataTable";
import Memuat from "@/components/Memuat";
import Kepala from "@/components/Kepala";
import BarMini from "@/components/BarMini";

// Laporan dibaca dari salinan MongoDB agar tidak membebani database transaksi.
const TOTAL = { $add: ["$total_biaya_dasar", "$biaya_tambahan", "$pajak"] };
const NAMA_PELANGGAN = [
    { $lookup: { from: "PENGIRIMAN", localField: "id_pengiriman", foreignField: "_id", as: "kirim" } },
    { $lookup: { from: "PELANGGAN", localField: "kirim.id_pelanggan", foreignField: "_id", as: "plg" } },
];

const TAGIHAN: Document[] = [
    { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$tanggal_terbit" } }, jumlah: { $sum: 1 }, total: { $sum: TOTAL } } },
    { $sort: { _id: 1 } },
];

const PIUTANG: Document[] = [
    { $lookup: { from: "PEMBAYARAN", localField: "_id", foreignField: "id_faktur", as: "bayar" } },
    ...NAMA_PELANGGAN,
    { $project: { _id: 0, faktur: "$_id", pelanggan: { $first: "$plg.nama_perusahaan" }, jatuh_tempo: 1, status_pembayaran: 1,
        total: TOTAL, dibayar: { $sum: "$bayar.jumlah" } } },
    { $sort: { jatuh_tempo: 1 } },
];

const TRANSIT: Document[] = [
    { $match: { waktu_aktual_tiba: { $type: "date" } } },
    { $lookup: { from: "KANTOR_CABANG", localField: "id_cabang", foreignField: "_id", as: "cabang" } },
    { $set: { selisih: { $dateDiff: { startDate: "$waktu_estimasi_tiba", endDate: "$waktu_aktual_tiba", unit: "minute" } } } },
    { $group: { _id: { $first: "$cabang.kota" }, kedatangan: { $sum: 1 },
        tepat: { $sum: { $cond: [{ $lte: ["$selisih", 0] }, 1, 0] } },
        terlambat: { $sum: { $cond: [{ $gt: ["$selisih", 0] }, 1, 0] } },
        rata: { $avg: "$selisih" } } },
    { $project: { _id: 0, kota: "$_id", kedatangan: 1, tepat: 1, terlambat: 1, rata: 1 } },
    { $sort: { terlambat: -1, kota: 1 } },
];

const PENGEMUDI: Document[] = [
    { $group: { _id: "$id_pengemudi", tugas: { $sum: 1 }, uang_jalan: { $sum: "$uang_jalan" }, bbm: { $sum: "$konsumsi_bbm_liter" } } },
    { $lookup: { from: "PENGEMUDI", localField: "_id", foreignField: "_id", as: "p" } },
    { $project: { _id: 0, nama: { $first: "$p.nama_pengemudi" }, tugas: 1, uang_jalan: 1, bbm: 1 } },
    { $sort: { tugas: -1, nama: 1 } },
];

const LISENSI: Document[] = [
    { $sort: { tanggal_berlaku_hingga: 1 } },
    { $limit: 5 },
    { $lookup: { from: "PENGEMUDI", localField: "id_pengemudi", foreignField: "_id", as: "p" } },
    { $project: { _id: 0, nama: { $first: "$p.nama_pengemudi" }, jenis_lisensi: 1, tanggal_berlaku_hingga: 1, status_verifikasi: 1 } },
];

const BARANG: Document[] = [
    { $group: { _id: "$kategori_barang", jumlah: { $sum: 1 }, berat: { $sum: "$berat_kg" }, nilai: { $sum: "$nilai_barang" } } },
    { $project: { _id: 0, kategori: "$_id", jumlah: 1, berat: 1, nilai: 1 } },
    { $sort: { nilai: -1 } },
];

const K = {
    tagihan: [["bulan", "Bulan"], ["jumlah", "Faktur terbit", "angka"], ["total", "Total tagihan", "rupiah"]],
    piutang: [["faktur", "Faktur", "kode"], ["pelanggan", "Pelanggan"], ["jatuh_tempo", "Jatuh tempo", "tanggal"],
        ["total", "Total", "rupiah"], ["sisa", "Sisa tagihan", "rupiah"], ["label", "Status", "status"]],
    transit: [["kota", "Cabang"], ["kedatangan", "Kedatangan", "angka"], ["tepat", "Tepat / lebih cepat", "angka"],
        ["terlambat", "Terlambat", "angka"], ["rata", "Rata-rata selisih", "menit"]],
    pengemudi: [["nama", "Pengemudi"], ["tugas", "Tugas", "angka"], ["uang_jalan", "Uang jalan", "rupiah"], ["bbm", "BBM (liter)", "angka"]],
    lisensi: [["nama", "Pengemudi"], ["jenis_lisensi", "Lisensi"], ["tanggal_berlaku_hingga", "Berlaku hingga", "tanggal"], ["status_verifikasi", "Verifikasi", "status"]],
    barang: [["kategori", "Kategori"], ["jumlah", "Jumlah barang", "angka"], ["berat", "Total berat (kg)", "angka"], ["nilai", "Total nilai", "rupiah"]],
} satisfies Record<string, Kolom[]>;

const fmtBulan = new Intl.DateTimeFormat("id-ID", { month: "short", year: "numeric", timeZone: "UTC" });

async function Isi() {
    await connection();
    const [tagihan, piutang, transit, pengemudi, lisensi, barang] = await Promise.all([
        runPipeline("FAKTUR", TAGIHAN), runPipeline("FAKTUR", PIUTANG), runPipeline("RUTE_TRANSIT", TRANSIT),
        runPipeline("PENUGASAN_ARMADA", PENGEMUDI), runPipeline("SERTIFIKASI_PENGEMUDI", LISENSI), runPipeline("DETAIL_BARANG", BARANG)]);

    const perBulan = tagihan.rows.map((r) => ({ ...r, bulan: fmtBulan.format(new Date(`${r._id}-01T00:00:00Z`)) }));
    const hariIni = hariIniWib();
    const belumLunas = piutang.rows
        .map((f) => ({ ...f, ...rincianBayar(f as Parameters<typeof rincianBayar>[0], hariIni) }))
        .filter((f) => f.sisa > 0);

    return (
        <>
            <KartuData title="Tagihan per bulan" note="Total faktur yang terbit setiap bulan, termasuk biaya tambahan dan PPN."
                rows={perBulan} kolom={K.tagihan} error={tagihan.error}>
                {!tagihan.error && perBulan.length > 0 && <BarMini data={perBulan} x="bulan" y="total" />}
            </KartuData>
            <KartuData title="Piutang belum lunas" note="Faktur yang masih punya sisa tagihan, diurutkan dari jatuh tempo terdekat."
                rows={belumLunas} kolom={K.piutang} error={piutang.error} />
            <KartuData title="Ketepatan waktu di cabang transit" note="Perbandingan jam tiba truk dengan jadwal di setiap cabang yang dilewati."
                rows={transit.rows} kolom={K.transit} error={transit.error} />
            <KartuData title="Kinerja pengemudi" note="Jumlah tugas, uang jalan, dan konsumsi BBM dari semua penugasan."
                rows={pengemudi.rows} kolom={K.pengemudi} error={pengemudi.error} />
            <KartuData title="Lisensi yang paling dekat habis" note="Perpanjang lisensi sebelum tanggalnya lewat agar pengemudi tetap bisa ditugaskan."
                rows={lisensi.rows} kolom={K.lisensi} error={lisensi.error} />
            <KartuData title="Barang per kategori" note="Jumlah, berat, dan nilai barang yang pernah dikirim."
                rows={barang.rows} kolom={K.barang} error={barang.error} />
        </>
    );
}

export default function Analitik() {
    return (
        <>
            <Kepala judul="Laporan & analitik">
                Ringkasan tagihan, piutang, ketepatan waktu, pengemudi, dan barang dari data terbaru.
            </Kepala>
            <Suspense fallback={<Memuat apa="laporan" />}><Isi /></Suspense>
        </>
    );
}
