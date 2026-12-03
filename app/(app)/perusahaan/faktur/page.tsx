import type { Metadata } from "next";
import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import { wajib } from "@/lib/auth/sesi";
import { METODE_BAYAR, PPN, rincianBayar } from "@/lib/faktur";
import { hariIniWib, rupiah, tanggal, teks } from "@/lib/format";
import { Kode } from "@/components/DataTable";
import KartuData, { GagalMuat } from "@/components/KartuData";
import Ikon from "@/components/Ikon";
import Kepala from "@/components/Kepala";
import Memuat from "@/components/Memuat";
import Pesan from "@/components/Pesan";
import Status from "@/components/Status";
import { catatPembayaran, terbitkanFaktur } from "@/server/actions/faktur";

export const metadata: Metadata = { title: "Faktur & pembayaran" };

const RUTE = `JOIN PELANGGAN pl ON pl.id_pelanggan = p.id_pelanggan
JOIN KANTOR_CABANG a ON a.id_cabang = p.id_cabang_asal
JOIN KANTOR_CABANG t ON t.id_cabang = p.id_cabang_tujuan`;

const SQL_FAKTUR = `SELECT f.id_faktur, f.id_pengiriman, f.tanggal_terbit, f.jatuh_tempo, f.status_pembayaran,
    f.total_biaya_dasar + COALESCE(f.biaya_tambahan, 0) + COALESCE(f.pajak, 0) AS total,
    (SELECT COALESCE(SUM(b.jumlah), 0) FROM PEMBAYARAN b WHERE b.id_faktur = f.id_faktur) AS dibayar,
    pl.nama_perusahaan, a.nama_cabang AS asal, t.nama_cabang AS tujuan
FROM FAKTUR f JOIN PENGIRIMAN p ON p.id_pengiriman = f.id_pengiriman
${RUTE}
ORDER BY f.status_pembayaran = 'Lunas', f.jatuh_tempo, f.id_faktur`;

const SQL_BELUM = `SELECT p.id_pengiriman, p.jenis_layanan, pl.nama_perusahaan,
    a.nama_cabang AS asal, t.nama_cabang AS tujuan
FROM PENGIRIMAN p ${RUTE}
WHERE p.status_pengiriman <> 'Dibatalkan' AND NOT EXISTS (SELECT 1 FROM FAKTUR f WHERE f.id_pengiriman = p.id_pengiriman)
ORDER BY p.id_pengiriman`;

const SQL_BAYAR = "SELECT id_faktur, tanggal_bayar, jumlah, metode_pembayaran FROM PEMBAYARAN ORDER BY tanggal_bayar, id_pembayaran";

const kota = (v: unknown) => teks(v).replace("Cabang ", "");
const isian = "min-h-10 w-full rounded-md border border-line bg-surface px-2.5 text-sm hover:border-line-strong";
const tombol = "min-h-10 rounded-md bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua";

// jatuh tempo bawaan 30 hari dari hari ini
function tigaPuluhHari(hariIni: string) {
    const d = new Date(`${hariIni}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 30);
    return d.toISOString().slice(0, 10);
}

async function Isi({ searchParams }: { searchParams: PageProps<"/perusahaan/faktur">["searchParams"] }) {
    await wajib("perusahaan");
    const { msg } = await searchParams;
    const [faktur, belum, bayar] = await Promise.all([runSql(SQL_FAKTUR), runSql(SQL_BELUM), runSql(SQL_BAYAR)]);
    if (faktur.error || belum.error || bayar.error) {
        console.error("[faktur]", faktur.error ?? belum.error ?? bayar.error);
        return <GagalMuat />;
    }
    const hariIni = hariIniWib();
    const daftar = faktur.rows.map((f) => ({ f, ...rincianBayar(f as Parameters<typeof rincianBayar>[0], hariIni) }));
    const piutang = daftar.reduce((n, d) => n + d.sisa, 0);
    const telat = daftar.filter((d) => d.label === "Terlambat");

    return (
        <>
            <Pesan msg={msg} />
            <dl className="grid grid-cols-1 overflow-hidden rounded-kotak border border-line bg-line shadow-kotak sm:grid-cols-3" style={{ gap: 1 }}>
                {[
                    ["Piutang", rupiah(piutang), `${daftar.filter((d) => d.sisa > 0).length} faktur belum lunas`],
                    ["Lewat jatuh tempo", rupiah(telat.reduce((n, d) => n + d.sisa, 0)), `${telat.length} faktur`],
                    ["Belum ditagih", String(belum.rows.length), "pengiriman tanpa faktur"],
                ].map(([k, v, sub]) => (
                    <div key={k} className="bg-surface px-4 py-3">
                        <dt className="text-xs text-muted">{k}</dt>
                        <dd className="mt-0.5 text-xl font-semibold tabular-nums">{v}</dd>
                        <dd className="text-xs text-muted">{sub}</dd>
                    </div>
                ))}
            </dl>

            <KartuData title="Belum ditagih" note={`Terbitkan faktur untuk pengiriman yang belum ditagih. PPN ${PPN * 100}% dihitung otomatis dari biaya dasar dan biaya tambahan.`}>
                {belum.rows.length === 0 ? <p className="text-sm text-muted">Semua pengiriman sudah punya faktur.</p> : (
                    <ul className="divide-y divide-line rounded-md border border-line">
                        {belum.rows.map((p) => (
                            <li key={teks(p.id_pengiriman)}>
                                <details className="group">
                                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-bg">
                                        <Kode k={teks(p.id_pengiriman)} />
                                        <span className="min-w-0 flex-1">
                                            <span className="font-medium">{teks(p.nama_perusahaan)}</span>
                                            <span className="text-muted"> · {kota(p.asal)} → {kota(p.tujuan)} · {teks(p.jenis_layanan)}</span>
                                        </span>
                                        <span className="text-sm font-medium text-aksen group-open:hidden">Terbitkan faktur</span>
                                    </summary>
                                    <form action={terbitkanFaktur} className="grid gap-3 border-t border-line bg-bg/60 px-4 py-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
                                        <input type="hidden" name="id" value={teks(p.id_pengiriman)} />
                                        <label className="space-y-1 text-sm"><span className="text-muted">Biaya dasar (Rp)</span>
                                            <input type="number" name="biaya_dasar" min="1" step="1" required className={isian} /></label>
                                        <label className="space-y-1 text-sm"><span className="text-muted">Biaya tambahan (Rp, opsional)</span>
                                            <input type="number" name="biaya_tambahan" min="1" step="1" className={isian} /></label>
                                        <label className="space-y-1 text-sm"><span className="text-muted">Jatuh tempo</span>
                                            <input type="date" name="jatuh_tempo" min={hariIni} defaultValue={tigaPuluhHari(hariIni)} required className={isian} /></label>
                                        <button className={tombol}>Terbitkan</button>
                                    </form>
                                </details>
                            </li>
                        ))}
                    </ul>
                )}
            </KartuData>

            <KartuData title="Daftar faktur" note="Buka faktur untuk melihat riwayat pembayaran atau mencatat pembayaran baru. Pembayaran boleh dicicil.">
                {daftar.length === 0 ? <p className="text-sm text-muted">Belum ada faktur.</p> : (
                    <ul className="divide-y divide-line rounded-md border border-line">
                        {daftar.map(({ f, total, terbayar, sisa, label }) => {
                            const id = teks(f.id_faktur);
                            const riwayat = bayar.rows.filter((b) => b.id_faktur === id);
                            return (
                                <li key={id}>
                                    <details className="group">
                                        <summary className="grid cursor-pointer list-none gap-x-4 gap-y-1 px-4 py-3 hover:bg-bg sm:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] sm:items-center">
                                            <Kode k={id} />
                                            <span className="min-w-0">
                                                <span className="block truncate font-medium">{teks(f.nama_perusahaan)}</span>
                                                <span className="block text-xs text-muted">{teks(f.id_pengiriman)} · {kota(f.asal)} → {kota(f.tujuan)} · jatuh tempo {tanggal(f.jatuh_tempo)}</span>
                                            </span>
                                            <span className="text-sm tabular-nums sm:text-right">
                                                <span className="block font-medium">{rupiah(total)}</span>
                                                {sisa > 0 && sisa < total && <span className="block text-xs text-muted">sisa {rupiah(sisa)}</span>}
                                            </span>
                                            <Status s={label} />
                                            <Ikon nama="bawah" className="hidden size-4 text-muted transition-transform group-open:rotate-180 sm:block" />
                                        </summary>
                                        <div className="space-y-4 border-t border-line bg-bg/60 px-4 py-4">
                                            <dl className="grid grid-cols-3 gap-3 text-sm">
                                                <div><dt className="text-xs text-muted">Terbit</dt><dd className="tabular-nums">{tanggal(f.tanggal_terbit)}</dd></div>
                                                <div><dt className="text-xs text-muted">Terbayar</dt><dd className="tabular-nums">{rupiah(terbayar)}</dd></div>
                                                <div><dt className="text-xs text-muted">Sisa</dt><dd className="font-medium tabular-nums">{rupiah(sisa)}</dd></div>
                                            </dl>
                                            {riwayat.length > 0 && (
                                                <ul className="space-y-1 text-sm">
                                                    {riwayat.map((b, i) => (
                                                        <li key={i} className="flex justify-between gap-3 tabular-nums">
                                                            <span className="text-muted">{tanggal(b.tanggal_bayar)} · {teks(b.metode_pembayaran)}</span>
                                                            <span>{rupiah(b.jumlah)}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                            {sisa > 0 && (
                                                <form action={catatPembayaran} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                                                    <input type="hidden" name="id" value={id} />
                                                    <label className="space-y-1 text-sm"><span className="text-muted">Jumlah dibayar (Rp)</span>
                                                        <input type="number" name="jumlah" min="1" max={sisa} step="1" defaultValue={sisa} required className={isian} /></label>
                                                    <label className="space-y-1 text-sm"><span className="text-muted">Metode</span>
                                                        <select name="metode" className={isian}>{METODE_BAYAR.map((m) => <option key={m}>{m}</option>)}</select></label>
                                                    <button className={tombol}>Catat pembayaran</button>
                                                </form>
                                            )}
                                        </div>
                                    </details>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </KartuData>
        </>
    );
}

export default function FakturPerusahaan(props: PageProps<"/perusahaan/faktur">) {
    return (
        <>
            <Kepala judul="Faktur & pembayaran">Terbitkan faktur untuk setiap pengiriman, catat pembayaran yang masuk, dan pantau tagihan yang lewat jatuh tempo.</Kepala>
            <Suspense fallback={<Memuat apa="faktur" />}><Isi searchParams={props.searchParams} /></Suspense>
        </>
    );
}
