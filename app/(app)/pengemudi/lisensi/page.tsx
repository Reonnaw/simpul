import type { Metadata } from "next";
import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import { wajib } from "@/lib/auth/sesi";
import { hariIniWib, tanggal, teks } from "@/lib/format";
import { JENIS_CUTI } from "@/lib/opsi";
import { ajukanCuti } from "@/server/actions/pengemudi";
import { GagalMuat } from "@/components/KartuData";
import Ikon from "@/components/Ikon";
import Kepala from "@/components/Kepala";
import Memuat from "@/components/Memuat";
import Pesan from "@/components/Pesan";
import Status from "@/components/Status";

export const metadata: Metadata = { title: "Lisensi & cuti" };

const isian = "min-h-11 w-full rounded-lg border border-line bg-bg px-3 text-sm hover:border-line-strong";
const HARI = 86400e3;

// sisa hari sebelum lisensi habis; negatif = sudah lewat
const sisaHari = (v: unknown) => Math.round((Date.parse(`${teks(v)}T00:00:00Z`) - Date.parse(`${hariIniWib()}T00:00:00Z`)) / HARI);

function Masa({ hingga }: { hingga: unknown }) {
    if (!hingga) return <span className="text-sm text-muted">Tanpa batas</span>;
    const sisa = sisaHari(hingga);
    const [nada, label] = sisa < 0 ? ["text-bad", "Sudah habis"] : sisa <= 60 ? ["text-warn", `Habis dalam ${sisa} hari`] : ["text-ok", "Masih berlaku"];
    return (
        <span className="text-sm">
            <span className="tabular-nums">{tanggal(hingga)}</span>
            <span className={`block text-xs font-medium ${nada}`}>{label}</span>
        </span>
    );
}

async function Isi({ searchParams }: { searchParams: PageProps<"/pengemudi/lisensi">["searchParams"] }) {
    const pengemudi = (await wajib("pengemudi")).pengemudi!;
    const { msg } = await searchParams;
    const [lisensi, cuti] = await Promise.all([
        runSql(`SELECT jenis_lisensi, no_lisensi, instansi_penerbit, tanggal_berlaku_hingga, status_verifikasi
                FROM SERTIFIKASI_PENGEMUDI WHERE id_pengemudi = ? ORDER BY tanggal_berlaku_hingga`, [pengemudi]),
        runSql(`SELECT tanggal_mulai_cuti, tanggal_selesai_cuti, jenis_cuti, alasan_cuti, tanggal_pengajuan, status_persetujuan
                FROM JADWAL_CUTI_PENGEMUDI WHERE id_pengemudi = ? ORDER BY tanggal_mulai_cuti DESC`, [pengemudi]),
    ]);
    if (lisensi.error || cuti.error) {
        console.error("[lisensi]", lisensi.error ?? cuti.error);
        return <GagalMuat />;
    }
    const hariIni = hariIniWib();

    return (
        <>
            <Pesan msg={msg} />
            <section className="space-y-3">
                <h2 className="text-base font-semibold">Lisensi dan sertifikat</h2>
                {lisensi.rows.length === 0 ? <p className="text-sm text-muted">Belum ada lisensi tercatat. Serahkan salinannya ke kantor cabang.</p> : (
                    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {lisensi.rows.map((l) => (
                            <li key={teks(l.jenis_lisensi)} className="space-y-3 rounded-kotak border border-line bg-surface p-4 shadow-kotak">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="flex items-center gap-2 font-medium"><Ikon nama="lisensi" className="size-[18px] text-aksen" />{teks(l.jenis_lisensi)}</p>
                                    <Status s={teks(l.status_verifikasi)} />
                                </div>
                                <dl className="grid grid-cols-2 gap-3 text-sm">
                                    <div><dt className="text-xs text-muted">Nomor</dt><dd className="font-mono text-[13px]">{teks(l.no_lisensi)}</dd></div>
                                    <div><dt className="text-xs text-muted">Berlaku hingga</dt><dd><Masa hingga={l.tanggal_berlaku_hingga} /></dd></div>
                                    <div className="col-span-2"><dt className="text-xs text-muted">Penerbit</dt><dd>{teks(l.instansi_penerbit) || "–"}</dd></div>
                                </dl>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                <form action={ajukanCuti} className="space-y-4 rounded-kotak border border-line bg-surface p-4 shadow-kotak sm:p-5">
                    <div className="space-y-1">
                        <h2 className="text-base font-semibold">Ajukan cuti</h2>
                        <p className="text-sm text-muted">Admin perusahaan akan menyetujui atau menolak pengajuanmu.</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block space-y-1 text-sm"><span className="text-muted">Mulai</span>
                            <input type="date" name="mulai" min={hariIni} required className={isian} /></label>
                        <label className="block space-y-1 text-sm"><span className="text-muted">Selesai</span>
                            <input type="date" name="selesai" min={hariIni} required className={isian} /></label>
                    </div>
                    <label className="block space-y-1 text-sm"><span className="text-muted">Jenis cuti</span>
                        <select name="jenis" className={isian}>{JENIS_CUTI.map((j) => <option key={j}>{j}</option>)}</select></label>
                    <label className="block space-y-1 text-sm"><span className="text-muted">Alasan</span>
                        <textarea name="alasan" required maxLength={255} rows={3} className={`${isian} py-2`} /></label>
                    <button className="min-h-10 rounded-md bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua">Kirim pengajuan</button>
                </form>

                <section className="space-y-3">
                    <h2 className="text-base font-semibold">Riwayat cuti</h2>
                    {cuti.rows.length === 0 ? <p className="text-sm text-muted">Belum pernah mengajukan cuti.</p> : (
                        <ul className="divide-y divide-line rounded-kotak border border-line bg-surface">
                            {cuti.rows.map((c) => (
                                <li key={teks(c.tanggal_mulai_cuti)} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5 px-4 py-3">
                                    <div className="min-w-0 text-sm">
                                        <p className="font-medium tabular-nums">{tanggal(c.tanggal_mulai_cuti)} – {tanggal(c.tanggal_selesai_cuti)}</p>
                                        <p className="text-muted">{teks(c.jenis_cuti)}{c.alasan_cuti ? ` · ${teks(c.alasan_cuti)}` : ""}</p>
                                    </div>
                                    <Status s={teks(c.status_persetujuan)} />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}

export default function LisensiCuti(props: PageProps<"/pengemudi/lisensi">) {
    return (
        <>
            <Kepala judul="Lisensi & cuti">Pantau masa berlaku SIM dan sertifikatmu, dan ajukan cuti tanpa harus datang ke kantor.</Kepala>
            <Suspense fallback={<Memuat apa="lisensi dan cuti" />}><Isi searchParams={props.searchParams} /></Suspense>
        </>
    );
}
