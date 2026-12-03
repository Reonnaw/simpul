import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import { wajib } from "@/lib/auth/sesi";
import { angka, tanggal, teks } from "@/lib/format";
import { Kode } from "@/components/DataTable";
import { GagalMuat } from "@/components/KartuData";
import Ikon from "@/components/Ikon";
import Kepala from "@/components/Kepala";
import Memuat from "@/components/Memuat";
import Pesan from "@/components/Pesan";
import RuteWaktu, { type Titik } from "@/components/RuteWaktu";
import Status, { statusKiriman } from "@/components/Status";
import TombolYakin from "@/components/TombolYakin";
import { batalkanPesanan } from "@/server/actions/pengiriman";

export const metadata: Metadata = { title: "Pengiriman saya" };

type Baris = Record<string, unknown>;
const kota = (v: unknown) => teks(v).replace("Cabang ", "");

// id_pelanggan selalu dari sesi: pelanggan tidak bisa melihat kiriman pelanggan lain
const SQL_KIRIM = `SELECT p.id_pengiriman, p.id_penugasan, p.tanggal_pesan, p.tanggal_estimasi_tiba, p.status_pengiriman,
    p.jenis_layanan, a.nama_cabang AS asal, t.nama_cabang AS tujuan, pa.waktu_berangkat,
    COUNT(b.id_barang) AS jumlah, COALESCE(SUM(b.berat_kg), 0) AS berat,
    GROUP_CONCAT(b.deskripsi_barang ORDER BY b.id_barang SEPARATOR ', ') AS barang
FROM PENGIRIMAN p
JOIN KANTOR_CABANG a ON a.id_cabang = p.id_cabang_asal
JOIN KANTOR_CABANG t ON t.id_cabang = p.id_cabang_tujuan
LEFT JOIN PENUGASAN_ARMADA pa ON pa.id_penugasan = p.id_penugasan
LEFT JOIN DETAIL_BARANG b ON b.id_pengiriman = p.id_pengiriman
WHERE p.id_pelanggan = ?
GROUP BY p.id_pengiriman, p.id_penugasan, p.tanggal_pesan, p.tanggal_estimasi_tiba, p.status_pengiriman, p.jenis_layanan,
    a.nama_cabang, t.nama_cabang, pa.waktu_berangkat
ORDER BY p.status_pengiriman IN ('Terkirim', 'Dibatalkan'), p.id_pengiriman DESC`;
const SQL_TRANSIT = `SELECT rt.id_penugasan, rt.waktu_estimasi_tiba, rt.waktu_aktual_tiba, c.nama_cabang
FROM RUTE_TRANSIT rt JOIN KANTOR_CABANG c ON c.id_cabang = rt.id_cabang
WHERE rt.id_penugasan IN (SELECT id_penugasan FROM PENGIRIMAN WHERE id_pelanggan = ?)
ORDER BY rt.id_penugasan, rt.urutan_transit`;

const LANGKAH = ["Dipesan", "Dijadwalkan", "Di perjalanan", "Terkirim"];
const JALAN = ["Dalam Perjalanan", "Transit"];

function langkahKe(k: Baris) {
    const s = k.status_pengiriman;
    if (s === "Terkirim") return 3;
    if (JALAN.includes(teks(s))) return 2;
    return k.id_penugasan ? 1 : 0;
}

function Langkah({ ke }: { ke: number }) {
    return (
        <ol className="grid grid-cols-4 gap-1.5" aria-label={`Tahap ${ke + 1} dari 4: ${LANGKAH[ke]}`}>
            {LANGKAH.map((l, i) => (
                <li key={l} className="space-y-1.5">
                    <span aria-hidden="true" className={`block h-1.5 rounded-full ${i <= ke ? (ke === 3 ? "bg-ok" : "bg-aksen") : "bg-raised"}`} />
                    <span className={`block text-xs ${i === ke ? "font-medium text-ink" : "text-muted"}`}>{l}</span>
                </li>
            ))}
        </ol>
    );
}

function KartuKiriman({ k, transit }: { k: Baris; transit: Baris[] }) {
    const id = teks(k.id_pengiriman);
    const batal = k.status_pengiriman === "Dibatalkan";
    const jalan = JALAN.includes(teks(k.status_pengiriman)) || k.status_pengiriman === "Terkirim";
    const singgah = transit.filter((t) => kota(t.nama_cabang) !== kota(k.tujuan)).length; // transit terakhir biasanya cabang tujuan
    const titik: Titik[] = [
        { nama: kota(k.asal), rencana: k.waktu_berangkat, selesai: jalan, peran: "asal" },
        ...transit.map((t): Titik => ({ nama: kota(t.nama_cabang), rencana: t.waktu_estimasi_tiba, aktual: t.waktu_aktual_tiba, selesai: Boolean(t.waktu_aktual_tiba), peran: "transit" })),
        { nama: kota(k.tujuan), rencana: k.tanggal_estimasi_tiba, selesai: k.status_pengiriman === "Terkirim", peran: "tujuan" },
    ];
    return (
        <li className="space-y-4 rounded-kotak border border-line bg-surface p-4 shadow-kotak sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                    <p className="flex items-center gap-2"><Kode k={id} /><Status s={statusKiriman(k.status_pengiriman, k.id_penugasan)} /></p>
                    <h2 className="text-lg font-semibold">{kota(k.asal)} → {kota(k.tujuan)}</h2>
                    <p className="text-sm text-muted">{teks(k.barang) || "Barang belum dirinci"} · {angka(k.berat, 1)} kg · {teks(k.jenis_layanan)}</p>
                </div>
                <dl className="grid grid-cols-2 gap-x-5 text-sm sm:text-right">
                    <div><dt className="text-xs text-muted">Dipesan</dt><dd className="tabular-nums">{tanggal(k.tanggal_pesan)}</dd></div>
                    <div><dt className="text-xs text-muted">Estimasi tiba</dt><dd className="font-medium tabular-nums">{tanggal(k.tanggal_estimasi_tiba)}</dd></div>
                </dl>
            </div>
            {batal ? <p className="text-sm text-bad">Pengiriman ini dibatalkan.</p> : <Langkah ke={langkahKe(k)} />}
            {k.status_pengiriman === "Menunggu Penjadwalan" && !k.id_penugasan && (
                <form action={batalkanPesanan} className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                    <input type="hidden" name="id" value={id} />
                    <p className="text-sm text-muted">Belum dijadwalkan ke truk, jadi masih bisa dibatalkan.</p>
                    <TombolYakin label="Batalkan pesanan" tanya="Batalkan pesanan ini?" ya="Ya, batalkan" />
                </form>
            )}
            {!batal && (
                <details className="group rounded-md border border-line">
                    <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between px-3 text-sm font-medium hover:bg-raised">
                        Lacak rute{singgah > 0 ? ` · ${singgah} titik transit` : ""}
                        <Ikon nama="bawah" className="size-4 text-muted transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="border-t border-line p-4"><RuteWaktu titik={titik} /></div>
                </details>
            )}
        </li>
    );
}

async function Isi({ searchParams }: { searchParams: PageProps<"/pelanggan">["searchParams"] }) {
    const pelanggan = (await wajib("pelanggan")).pelanggan!;
    const { msg } = await searchParams;
    const [kirim, transit] = await Promise.all([runSql(SQL_KIRIM, [pelanggan]), runSql(SQL_TRANSIT, [pelanggan])]);
    if (kirim.error || transit.error) {
        console.error("[pelanggan]", kirim.error ?? transit.error);
        return <GagalMuat />;
    }
    const aktif = kirim.rows.filter((k) => !["Terkirim", "Dibatalkan"].includes(teks(k.status_pengiriman))).length;

    return (
        <>
            <Pesan msg={msg} />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">
                    <span className="font-medium text-ink tabular-nums">{aktif}</span> sedang diproses ·{" "}
                    <span className="font-medium text-ink tabular-nums">{kirim.rows.length - aktif}</span> selesai
                </p>
                <Link href="/pelanggan/pesan" className="inline-flex min-h-10 items-center gap-2 rounded-md bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua">
                    <Ikon nama="tambah" className="size-4" />Pesan pengiriman
                </Link>
            </div>
            {kirim.rows.length === 0 ? (
                <div className="rounded-kotak border border-dashed border-line-strong bg-surface p-6 text-center">
                    <Ikon nama="paket" className="mx-auto size-8 text-muted" />
                    <p className="mt-2 font-medium">Belum ada pengiriman</p>
                    <p className="text-sm text-muted">Pesan pengiriman pertamamu, lalu lacak posisinya dari halaman ini.</p>
                </div>
            ) : (
                <ul className="space-y-4">
                    {kirim.rows.map((k) => (
                        <KartuKiriman key={teks(k.id_pengiriman)} k={k} transit={k.id_penugasan ? transit.rows.filter((t) => t.id_penugasan === k.id_penugasan) : []} />
                    ))}
                </ul>
            )}
        </>
    );
}

export default function PengirimanSaya(props: PageProps<"/pelanggan">) {
    return (
        <>
            <Kepala judul="Pengiriman saya">Lacak setiap kiriman, dari dipesan sampai diterima di cabang tujuan.</Kepala>
            <Suspense fallback={<Memuat apa="pengiriman" />}><Isi searchParams={props.searchParams} /></Suspense>
        </>
    );
}
