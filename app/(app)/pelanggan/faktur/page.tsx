import type { Metadata } from "next";
import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import { wajib } from "@/lib/auth/sesi";
import { rincianBayar } from "@/lib/faktur";
import { hariIniWib, rupiah, tanggal, teks } from "@/lib/format";
import { Kode } from "@/components/DataTable";
import { GagalMuat } from "@/components/KartuData";
import Kepala from "@/components/Kepala";
import Memuat from "@/components/Memuat";
import Status from "@/components/Status";

export const metadata: Metadata = { title: "Faktur" };

const SQL = `SELECT f.id_faktur, f.id_pengiriman, f.tanggal_terbit, f.jatuh_tempo, f.status_pembayaran, f.metode_pembayaran,
    f.total_biaya_dasar + COALESCE(f.biaya_tambahan, 0) + COALESCE(f.pajak, 0) AS total,
    (SELECT COALESCE(SUM(b.jumlah), 0) FROM PEMBAYARAN b WHERE b.id_faktur = f.id_faktur) AS dibayar,
    a.nama_cabang AS asal, t.nama_cabang AS tujuan
FROM FAKTUR f
JOIN PENGIRIMAN p ON p.id_pengiriman = f.id_pengiriman
JOIN KANTOR_CABANG a ON a.id_cabang = p.id_cabang_asal
JOIN KANTOR_CABANG t ON t.id_cabang = p.id_cabang_tujuan
WHERE p.id_pelanggan = ?
ORDER BY f.status_pembayaran = 'Lunas', f.jatuh_tempo`;

const kota = (v: unknown) => teks(v).replace("Cabang ", "");

async function Isi() {
    const pelanggan = (await wajib("pelanggan")).pelanggan!;
    const { rows, error } = await runSql(SQL, [pelanggan]);
    if (error) {
        console.error("[faktur]", error);
        return <GagalMuat />;
    }
    const hariIni = hariIniWib();
    const daftar = rows.map((f) => ({ f, ...rincianBayar(f as Parameters<typeof rincianBayar>[0], hariIni) }));
    const belum = daftar.filter((d) => d.sisa > 0);
    const tagihan = belum.reduce((n, d) => n + d.sisa, 0);

    return (
        <>
            <div className="grid gap-3 sm:grid-cols-3">
                {[["Belum dibayar", rupiah(tagihan), `${belum.length} faktur`], ["Faktur lunas", String(daftar.length - belum.length), "faktur"], ["Total faktur", String(rows.length), "sejak awal kerja sama"]].map(([l, v, k]) => (
                    <div key={l} className="rounded-kotak border border-line bg-surface p-4 shadow-kotak">
                        <p className="text-sm text-muted">{l}</p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums">{v}</p>
                        <p className="text-xs text-muted">{k}</p>
                    </div>
                ))}
            </div>
            {daftar.length === 0 ? <p className="text-sm text-muted">Belum ada faktur. Faktur diterbitkan kantor setelah pengiriman diproses.</p> : (
                <div className="overflow-x-auto rounded-kotak border border-line bg-surface">
                    <table className="w-full text-sm">
                        <thead className="bg-raised text-left text-muted">
                            <tr>{["Faktur", "Pengiriman", "Terbit", "Jatuh tempo", "Total", "Sisa", "Status", "Metode"].map((h) => (
                                <th key={h} scope="col" className={`whitespace-nowrap px-3 py-2 font-medium ${h === "Total" || h === "Sisa" ? "text-right" : ""}`}>{h}</th>
                            ))}</tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {daftar.map(({ f, total, sisa, label }) => (
                                <tr key={teks(f.id_faktur)}>
                                    <td className="px-3 py-2.5"><Kode k={teks(f.id_faktur)} /></td>
                                    <td className="whitespace-nowrap px-3 py-2.5"><span className="flex items-center gap-2"><Kode k={teks(f.id_pengiriman)} /><span className="text-muted">{kota(f.asal)} → {kota(f.tujuan)}</span></span></td>
                                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{tanggal(f.tanggal_terbit)}</td>
                                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{tanggal(f.jatuh_tempo)}</td>
                                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums">{rupiah(total)}</td>
                                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{sisa > 0 ? rupiah(sisa) : "–"}</td>
                                    <td className="px-3 py-2.5"><Status s={label} /></td>
                                    <td className="whitespace-nowrap px-3 py-2.5 text-muted">{teks(f.metode_pembayaran) || "–"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    );
}

export default function Faktur() {
    return (
        <>
            <Kepala judul="Faktur">Tagihan setiap pengiriman beserta jatuh temponya. Untuk pembayaran, hubungi bagian keuangan cabang asal.</Kepala>
            <Suspense fallback={<Memuat apa="faktur" />}><Isi /></Suspense>
        </>
    );
}
