import type { Metadata } from "next";
import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import { wajib } from "@/lib/auth/sesi";
import { angka, teks, waktu } from "@/lib/format";
import { STATUS_PENGEMUDI } from "@/lib/opsi";
import { catatTiba, ubahStatusKiriman } from "@/server/actions/pengemudi";
import { Kode } from "@/components/DataTable";
import { GagalMuat } from "@/components/KartuData";
import Ikon from "@/components/Ikon";
import Kepala from "@/components/Kepala";
import Memuat from "@/components/Memuat";
import Pesan from "@/components/Pesan";
import Plat from "@/components/Plat";
import RuteWaktu, { type Titik } from "@/components/RuteWaktu";
import Status, { statusKiriman } from "@/components/Status";

export const metadata: Metadata = { title: "Tugas saya" };

type Baris = Record<string, unknown>;
const AKTIF = ["Berjalan", "Dijadwalkan"];
const kota = (v: unknown) => teks(v).replace("Cabang ", "");
const unik = (v: string[]) => [...new Set(v)].join(" / ");

const SQL_TUGAS = `SELECT pa.id_penugasan, pa.waktu_berangkat, pa.waktu_tiba_estimasi, pa.status_penugasan,
    k.plat_nomor, k.jenis_kendaraan, k.kapasitas_berat_kg
FROM PENUGASAN_ARMADA pa JOIN KENDARAAN k ON k.id_kendaraan = pa.id_kendaraan
WHERE pa.id_pengemudi = ?
ORDER BY FIELD(pa.status_penugasan, 'Berjalan', 'Dijadwalkan', 'Selesai', 'Dibatalkan'), pa.waktu_berangkat DESC`;
const SQL_TRANSIT = `SELECT rt.id_transit, rt.id_penugasan, rt.waktu_estimasi_tiba, rt.waktu_aktual_tiba, c.nama_cabang
FROM RUTE_TRANSIT rt
JOIN PENUGASAN_ARMADA pa ON pa.id_penugasan = rt.id_penugasan
JOIN KANTOR_CABANG c ON c.id_cabang = rt.id_cabang
WHERE pa.id_pengemudi = ? ORDER BY rt.id_penugasan, rt.urutan_transit`;
const SQL_MUATAN = `SELECT p.id_pengiriman, p.id_penugasan, p.status_pengiriman, pl.nama_perusahaan,
    a.nama_cabang AS asal, t.nama_cabang AS tujuan, COALESCE(SUM(b.berat_kg), 0) AS berat,
    GROUP_CONCAT(b.deskripsi_barang ORDER BY b.id_barang SEPARATOR ', ') AS barang,
    SUM(b.tingkat_bahaya <> 'Non-B3') AS b3
FROM PENGIRIMAN p
JOIN PENUGASAN_ARMADA pa ON pa.id_penugasan = p.id_penugasan
JOIN PELANGGAN pl ON pl.id_pelanggan = p.id_pelanggan
JOIN KANTOR_CABANG a ON a.id_cabang = p.id_cabang_asal
JOIN KANTOR_CABANG t ON t.id_cabang = p.id_cabang_tujuan
LEFT JOIN DETAIL_BARANG b ON b.id_pengiriman = p.id_pengiriman
WHERE pa.id_pengemudi = ?
GROUP BY p.id_pengiriman, p.id_penugasan, p.status_pengiriman, pl.nama_perusahaan, a.nama_cabang, t.nama_cabang
ORDER BY p.id_pengiriman`;

// rute penugasan = asal kiriman -> titik transit berurutan -> tujuan kiriman
function rute(tugas: Baris, transit: Baris[], muatan: Baris[]): Titik[] {
    const berangkat = tugas.status_penugasan !== "Dijadwalkan" || transit.some((t) => t.waktu_aktual_tiba);
    const semuaTiba = muatan.length > 0 && muatan.every((m) => m.status_pengiriman === "Terkirim");
    return [
        { nama: unik(muatan.map((m) => kota(m.asal))) || "Pool", rencana: tugas.waktu_berangkat, selesai: berangkat, peran: "asal" },
        ...transit.map((t): Titik => ({ id: teks(t.id_transit), nama: kota(t.nama_cabang), rencana: t.waktu_estimasi_tiba,
            aktual: t.waktu_aktual_tiba, selesai: Boolean(t.waktu_aktual_tiba), peran: "transit" })),
        { nama: unik(muatan.map((m) => kota(m.tujuan))) || "Tujuan", rencana: tugas.waktu_tiba_estimasi,
            selesai: semuaTiba || tugas.status_penugasan === "Selesai", peran: "tujuan" },
    ];
}

function Muatan({ m, aktif }: { m: Baris; aktif: boolean }) {
    const id = teks(m.id_pengiriman);
    const kini = teks(m.status_pengiriman);
    return (
        <li className="space-y-2.5 py-3 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2"><Kode k={id} /><Status s={statusKiriman(kini, m.id_penugasan)} /></p>
                <p className="text-sm font-medium tabular-nums">{angka(m.berat, 1)} kg</p>
            </div>
            <div className="text-sm">
                <p className="font-medium">{teks(m.nama_perusahaan)}</p>
                <p className="text-muted">{kota(m.asal)} → {kota(m.tujuan)} · {teks(m.barang) || "Barang belum dirinci"}</p>
                {Number(m.b3) > 0 && (
                    <p className="mt-1.5 inline-flex rounded bg-bad/10 px-1.5 py-0.5 text-xs font-medium text-bad">Bahan berbahaya (B3): ikuti prosedur muat khusus</p>
                )}
            </div>
            {aktif && (
                <form action={ubahStatusKiriman} className="flex gap-2">
                    <input type="hidden" name="id" value={id} />
                    <select name="status" aria-label={`Status baru ${id}`} defaultValue={STATUS_PENGEMUDI.includes(kini) ? kini : STATUS_PENGEMUDI[0]}
                        className="min-h-10 min-w-0 flex-1 rounded-md border border-line bg-bg px-2 text-sm hover:border-line-strong">
                        {STATUS_PENGEMUDI.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <button className="min-h-10 rounded-md border border-line bg-surface px-3 text-sm font-medium hover:border-aksen hover:text-aksen-tua">Perbarui</button>
                </form>
            )}
        </li>
    );
}

function KartuTugas({ tugas, transit, muatan }: { tugas: Baris; transit: Baris[]; muatan: Baris[] }) {
    const id = teks(tugas.id_penugasan);
    const aktif = AKTIF.includes(teks(tugas.status_penugasan));
    const titik = rute(tugas, transit, muatan);
    const berat = muatan.reduce((n, m) => n + Number(m.berat), 0);
    const kapasitas = Number(tugas.kapasitas_berat_kg) || 1;
    const persen = Math.min(100, Math.round((berat / kapasitas) * 100));
    return (
        <section aria-labelledby={`tugas-${id}`} className="overflow-hidden rounded-kotak border border-line bg-surface shadow-kotak">
            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-4 sm:p-5">
                <div className="min-w-0 space-y-2">
                    <p className="flex items-center gap-2"><Kode k={id} /><Status s={teks(tugas.status_penugasan)} /></p>
                    <h2 id={`tugas-${id}`} className="text-lg font-semibold text-balance">{titik[0].nama} → {titik[titik.length - 1].nama}</h2>
                    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                        <span className="inline-flex items-center gap-1.5"><Ikon nama="jam" className="size-4" />Berangkat {waktu(tugas.waktu_berangkat)}</span>
                        <span>Estimasi tiba {waktu(tugas.waktu_tiba_estimasi)}</span>
                    </p>
                </div>
                <div className="space-y-1 sm:text-right">
                    <Plat nomor={teks(tugas.plat_nomor)} />
                    <p className="text-xs text-muted">{teks(tugas.jenis_kendaraan)}</p>
                </div>
            </header>
            <div className="grid divide-y divide-line lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:divide-x lg:divide-y-0">
                <div className="space-y-4 p-4 sm:p-5">
                    <h3 className="text-sm font-semibold">Rute</h3>
                    <RuteWaktu titik={titik} aksi={aktif ? (t) => t.id && (
                        <form action={catatTiba} className="pt-1.5">
                            <input type="hidden" name="id" value={t.id} />
                            <button className="inline-flex min-h-10 items-center gap-2 rounded-md bg-aksen px-3.5 text-sm font-medium text-white hover:bg-aksen-tua">
                                <Ikon nama="pin" className="size-4" />Catat tiba sekarang
                            </button>
                        </form>
                    ) : undefined} />
                </div>
                <div className="space-y-4 p-4 sm:p-5">
                    <div className="space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                            <h3 className="text-sm font-semibold">Muatan · {muatan.length} kiriman</h3>
                            <p className="text-xs text-muted tabular-nums">{angka(berat, 1)} / {angka(kapasitas)} kg</p>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-raised" role="img" aria-label={`Muatan ${persen}% dari kapasitas truk`}>
                            <div className="h-full rounded-full bg-aksen" style={{ width: `${persen}%` }} />
                        </div>
                    </div>
                    {muatan.length === 0 ? <p className="text-sm text-muted">Belum ada kiriman di tugas ini.</p> : (
                        <ul className="divide-y divide-line">{muatan.map((m) => <Muatan key={teks(m.id_pengiriman)} m={m} aktif={aktif} />)}</ul>
                    )}
                </div>
            </div>
        </section>
    );
}

async function Isi({ searchParams }: { searchParams: PageProps<"/pengemudi">["searchParams"] }) {
    const pengemudi = (await wajib("pengemudi")).pengemudi!;
    const { msg } = await searchParams;
    const [tugas, transit, muatan] = await Promise.all([
        runSql(SQL_TUGAS, [pengemudi]), runSql(SQL_TRANSIT, [pengemudi]), runSql(SQL_MUATAN, [pengemudi])]);
    const galat = tugas.error ?? transit.error ?? muatan.error;
    if (galat) {
        console.error("[pengemudi]", galat);
        return <GagalMuat />;
    }
    const milik = (rows: Baris[], id: unknown) => rows.filter((r) => r.id_penugasan === id);
    const aktif = tugas.rows.filter((t) => AKTIF.includes(teks(t.status_penugasan)));
    const riwayat = tugas.rows.filter((t) => !AKTIF.includes(teks(t.status_penugasan)));

    return (
        <>
            <Pesan msg={msg} />
            {aktif.length === 0 ? (
                <div className="rounded-kotak border border-dashed border-line-strong bg-surface p-6 text-center">
                    <Ikon nama="truk" className="mx-auto size-8 text-muted" />
                    <p className="mt-2 font-medium">Belum ada tugas aktif</p>
                    <p className="text-sm text-muted">Tugas baru dari kantor cabang akan muncul di sini.</p>
                </div>
            ) : aktif.map((t) => (
                <KartuTugas key={teks(t.id_penugasan)} tugas={t} transit={milik(transit.rows, t.id_penugasan)} muatan={milik(muatan.rows, t.id_penugasan)} />
            ))}

            {riwayat.length > 0 && (
                <section className="space-y-3">
                    <h2 className="text-base font-semibold">Riwayat tugas</h2>
                    <ul className="divide-y divide-line rounded-kotak border border-line bg-surface">
                        {riwayat.map((t) => {
                            const m = milik(muatan.rows, t.id_penugasan);
                            return (
                                <li key={teks(t.id_penugasan)} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
                                    <Kode k={teks(t.id_penugasan)} />
                                    <span className="min-w-0 flex-1">{unik(m.map((r) => kota(r.asal))) || "–"} → {unik(m.map((r) => kota(r.tujuan))) || "–"}</span>
                                    <span className="text-muted tabular-nums">{waktu(t.waktu_berangkat)}</span>
                                    <Plat nomor={teks(t.plat_nomor)} />
                                    <Status s={teks(t.status_penugasan)} />
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
        </>
    );
}

export default function TugasSaya(props: PageProps<"/pengemudi">) {
    return (
        <>
            <Kepala judul="Tugas saya">
                Tugas, rute, dan muatan truk yang kamu bawa. Catat tiba di setiap titik transit, lalu perbarui status kiriman saat barang diserahkan.
            </Kepala>
            <Suspense fallback={<Memuat apa="tugas" />}><Isi searchParams={props.searchParams} /></Suspense>
        </>
    );
}
