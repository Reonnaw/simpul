import type { Metadata } from "next";
import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import { tanggal, teks } from "@/lib/format";
import { putuskanCuti } from "@/server/actions/pengemudi";
import { Kode } from "@/components/DataTable";
import { GagalMuat } from "@/components/KartuData";
import Kepala from "@/components/Kepala";
import Memuat from "@/components/Memuat";
import Pesan from "@/components/Pesan";
import Status from "@/components/Status";

export const metadata: Metadata = { title: "Pengajuan cuti" };

const SQL = `SELECT c.id_pengemudi, p.nama_pengemudi, k.nama_cabang, c.tanggal_mulai_cuti, c.tanggal_selesai_cuti,
    DATEDIFF(c.tanggal_selesai_cuti, c.tanggal_mulai_cuti) + 1 AS hari, c.jenis_cuti, c.alasan_cuti,
    c.tanggal_pengajuan, c.status_persetujuan, c.disetujui_oleh
FROM JADWAL_CUTI_PENGEMUDI c
JOIN PENGEMUDI p ON p.id_pengemudi = c.id_pengemudi
JOIN KANTOR_CABANG k ON k.id_cabang = p.id_cabang
ORDER BY c.status_persetujuan = 'Diajukan' DESC, c.tanggal_mulai_cuti DESC`;

function Putuskan({ id, mulai }: { id: string; mulai: string }) {
    return (
        <form action={putuskanCuti} className="flex gap-2">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="mulai" value={mulai} />
            <button name="keputusan" value="Disetujui" className="min-h-10 rounded-md bg-aksen px-3.5 text-sm font-medium text-white hover:bg-aksen-tua">Setujui</button>
            <button name="keputusan" value="Ditolak" className="min-h-10 rounded-md border border-line px-3.5 text-sm font-medium text-bad hover:border-bad/50">Tolak</button>
        </form>
    );
}

async function Isi({ searchParams }: { searchParams: PageProps<"/perusahaan/cuti">["searchParams"] }) {
    const { msg } = await searchParams;
    const { rows, error } = await runSql(SQL);
    if (error) {
        console.error("[cuti]", error);
        return <GagalMuat />;
    }
    const tunggu = rows.filter((r) => r.status_persetujuan === "Diajukan");
    const lain = rows.filter((r) => r.status_persetujuan !== "Diajukan");

    return (
        <>
            <Pesan msg={msg} />
            <section className="space-y-3">
                <h2 className="text-base font-semibold">Menunggu keputusan <span className="ml-1 rounded-full bg-warn/10 px-2 py-0.5 text-xs font-medium text-warn tabular-nums">{tunggu.length}</span></h2>
                {tunggu.length === 0 ? <p className="text-sm text-muted">Tidak ada pengajuan yang menunggu.</p> : (
                    <ul className="grid gap-3 md:grid-cols-2">
                        {tunggu.map((c) => (
                            <li key={`${teks(c.id_pengemudi)}-${teks(c.tanggal_mulai_cuti)}`} className="space-y-3 rounded-kotak border border-line bg-surface p-4 shadow-kotak">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="flex items-center gap-2 font-medium"><Kode k={teks(c.id_pengemudi)} />{teks(c.nama_pengemudi)}</p>
                                    <span className="text-xs text-muted">{teks(c.nama_cabang)}</span>
                                </div>
                                <div className="text-sm">
                                    <p className="tabular-nums"><span className="font-medium">{tanggal(c.tanggal_mulai_cuti)} – {tanggal(c.tanggal_selesai_cuti)}</span> · {teks(c.hari)} hari</p>
                                    <p className="text-muted">{teks(c.jenis_cuti)} · {teks(c.alasan_cuti) || "tanpa alasan"}</p>
                                    <p className="mt-1 text-xs text-muted">Diajukan {tanggal(c.tanggal_pengajuan)}</p>
                                </div>
                                <Putuskan id={teks(c.id_pengemudi)} mulai={teks(c.tanggal_mulai_cuti)} />
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {lain.length > 0 && (
                <section className="space-y-3">
                    <h2 className="text-base font-semibold">Sudah diputuskan</h2>
                    <div className="overflow-x-auto rounded-kotak border border-line bg-surface">
                        <table className="w-full text-sm">
                            <thead className="bg-raised text-left text-muted">
                                <tr>{["Pengemudi", "Tanggal", "Jenis", "Status", "Oleh"].map((h) => <th key={h} scope="col" className="whitespace-nowrap px-3 py-2 font-medium">{h}</th>)}</tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {lain.map((c) => (
                                    <tr key={`${teks(c.id_pengemudi)}-${teks(c.tanggal_mulai_cuti)}`}>
                                        <td className="whitespace-nowrap px-3 py-2"><span className="flex items-center gap-2"><Kode k={teks(c.id_pengemudi)} />{teks(c.nama_pengemudi)}</span></td>
                                        <td className="whitespace-nowrap px-3 py-2 tabular-nums">{tanggal(c.tanggal_mulai_cuti)} – {tanggal(c.tanggal_selesai_cuti)}</td>
                                        <td className="whitespace-nowrap px-3 py-2">{teks(c.jenis_cuti)}</td>
                                        <td className="px-3 py-2"><Status s={teks(c.status_persetujuan)} /></td>
                                        <td className="whitespace-nowrap px-3 py-2 text-muted">{teks(c.disetujui_oleh) || "–"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </>
    );
}

export default function PengajuanCuti(props: PageProps<"/perusahaan/cuti">) {
    return (
        <>
            <Kepala judul="Pengajuan cuti">Setujui atau tolak cuti yang diajukan pengemudi dari aplikasinya.</Kepala>
            <Suspense fallback={<Memuat apa="pengajuan cuti" />}><Isi searchParams={props.searchParams} /></Suspense>
        </>
    );
}
