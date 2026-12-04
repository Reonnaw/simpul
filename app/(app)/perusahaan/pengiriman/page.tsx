import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import KartuData from "@/components/KartuData";
import Memuat from "@/components/Memuat";
import { Kode } from "@/components/DataTable";
import Kepala from "@/components/Kepala";
import { STATUS } from "@/lib/opsi";
import FormPengiriman from "@/components/FormPengiriman";
import Pesan from "@/components/Pesan";
import TombolYakin from "@/components/TombolYakin";
import { hapusPengiriman, jadwalkanPengiriman, ubahStatus } from "@/server/actions/pengiriman";
import { SQL_PASANGAN } from "@/server/services/penugasan";
import { angka, sekarangWib, tanggal } from "@/lib/format";

const LIST_SQL = `SELECT p.id_pengiriman, pl.nama_perusahaan, a.nama_cabang AS asal, t.nama_cabang AS tujuan,
    p.status_pengiriman, p.jenis_layanan, COUNT(b.id_barang) AS jumlah_barang
FROM PENGIRIMAN p
JOIN PELANGGAN pl ON pl.id_pelanggan = p.id_pelanggan
JOIN KANTOR_CABANG a ON a.id_cabang = p.id_cabang_asal
JOIN KANTOR_CABANG t ON t.id_cabang = p.id_cabang_tujuan
LEFT JOIN DETAIL_BARANG b ON b.id_pengiriman = p.id_pengiriman
GROUP BY p.id_pengiriman, pl.nama_perusahaan, a.nama_cabang, t.nama_cabang, p.status_pengiriman, p.jenis_layanan
ORDER BY p.id_pengiriman`;

const MENUNGGU_SQL = `SELECT p.id_pengiriman, p.id_cabang_asal, p.id_cabang_tujuan, pl.nama_perusahaan, a.nama_cabang AS asal,
    t.nama_cabang AS tujuan, p.tanggal_estimasi_tiba, p.jenis_layanan, p.prioritas_kiriman, COALESCE(SUM(b.berat_kg), 0) AS berat
FROM PENGIRIMAN p
JOIN PELANGGAN pl ON pl.id_pelanggan = p.id_pelanggan
JOIN KANTOR_CABANG a ON a.id_cabang = p.id_cabang_asal
JOIN KANTOR_CABANG t ON t.id_cabang = p.id_cabang_tujuan
LEFT JOIN DETAIL_BARANG b ON b.id_pengiriman = p.id_pengiriman
WHERE p.status_pengiriman = 'Menunggu Penjadwalan' AND p.id_penugasan IS NULL
GROUP BY p.id_pengiriman, p.id_cabang_asal, p.id_cabang_tujuan, pl.nama_perusahaan, a.nama_cabang, t.nama_cabang,
    p.tanggal_estimasi_tiba, p.jenis_layanan, p.prioritas_kiriman
ORDER BY FIELD(p.prioritas_kiriman, 'Tinggi', 'Sedang', 'Rendah'), p.id_pengiriman`;

const s = (v: unknown) => String(v ?? "");
const kota = (v: unknown) => s(v).replace("Cabang ", "");
const isian = "min-h-10 w-full rounded-md border border-line bg-bg px-2.5 text-sm hover:border-line-strong";

type Baris = Record<string, unknown>;

function FormJadwal({ k, pasangan, cabang }: { k: Baris; pasangan: Baris[]; cabang: Baris[] }) {
    const id = s(k.id_pengiriman);
    const muat = pasangan.filter((p) => Number(p.kapasitas_berat_kg) >= Number(k.berat));
    const kini = sekarangWib().slice(0, 16).replace(" ", "T");
    const singgah = cabang.filter((c) => c.id_cabang !== k.id_cabang_asal && c.id_cabang !== k.id_cabang_tujuan);
    if (muat.length === 0) {
        return <p className="text-sm text-muted">Belum ada truk dan pengemudi tersedia yang sanggup membawa {angka(k.berat, 1)} kg.</p>;
    }
    return (
        <form action={jadwalkanPengiriman} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={id} />
            <label className="space-y-1 text-sm sm:col-span-2">
                <span className="text-muted">Truk dan pengemudi</span>
                <select name="pasangan" required className={isian}>
                    {muat.map((p) => (
                        <option key={`${s(p.id_pengemudi)}|${s(p.id_kendaraan)}`} value={`${s(p.id_pengemudi)}|${s(p.id_kendaraan)}`}>
                            {s(p.plat_nomor)} · {s(p.jenis_kendaraan)} {angka(p.kapasitas_berat_kg)} kg · {s(p.nama_pengemudi)} (pool {kota(p.pool)})
                        </option>
                    ))}
                </select>
            </label>
            <label className="space-y-1 text-sm">
                <span className="text-muted">Berangkat</span>
                <input type="datetime-local" name="berangkat" min={kini} required className={isian} />
            </label>
            <label className="space-y-1 text-sm">
                <span className="text-muted">Estimasi tiba</span>
                <input type="datetime-local" name="tiba" min={kini} required className={isian} />
            </label>
            <label className="space-y-1 text-sm">
                <span className="text-muted">Singgah di cabang (opsional)</span>
                <select name="singgah" className={isian}>
                    <option value="">Langsung ke tujuan</option>
                    {singgah.map((c) => <option key={s(c.id_cabang)} value={s(c.id_cabang)}>{kota(c.nama_cabang)}</option>)}
                </select>
            </label>
            <label className="space-y-1 text-sm">
                <span className="text-muted">Uang jalan (Rp, opsional)</span>
                <input type="number" name="uang_jalan" min="1000" step="1000" className={isian} />
            </label>
            <div className="flex justify-end sm:col-span-2">
                <button className="min-h-10 rounded-md bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua">Jadwalkan</button>
            </div>
        </form>
    );
}

async function Isi({ searchParams }: { searchParams: PageProps<"/perusahaan/pengiriman">["searchParams"] }) {
    const { msg } = await searchParams;
    const [list, pelanggan, cabang, menunggu, pasangan] = await Promise.all([
        runSql(LIST_SQL),
        runSql("SELECT id_pelanggan, nama_perusahaan FROM PELANGGAN WHERE status_aktif = TRUE ORDER BY nama_perusahaan"),
        runSql("SELECT id_cabang, nama_cabang FROM KANTOR_CABANG ORDER BY id_cabang"),
        runSql(MENUNGGU_SQL),
        runSql(`${SQL_PASANGAN} ORDER BY k.kapasitas_berat_kg, pg.nama_pengemudi`),
    ]);

    return (
        <>
            <Pesan msg={msg} />

            <KartuData title="Menunggu penjadwalan" error={menunggu.error ?? pasangan.error}
                note="Pesanan yang belum punya truk. Setelah dijadwalkan, tugasnya muncul di akun pengemudi dan pelanggan bisa melacaknya.">
                {!menunggu.error && !pasangan.error && (menunggu.rows.length === 0 ? (
                    <p className="text-sm text-muted">Semua pesanan sudah dijadwalkan.</p>
                ) : (
                    <ul className="divide-y divide-line rounded-md border border-line">
                        {menunggu.rows.map((k) => (
                            <li key={s(k.id_pengiriman)}>
                                <details className="group">
                                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-bg">
                                        <Kode k={s(k.id_pengiriman)} />
                                        <span className="min-w-0 flex-1">
                                            <span className="font-medium">{kota(k.asal)} → {kota(k.tujuan)}</span>
                                            <span className="text-muted"> · {s(k.nama_perusahaan)}</span>
                                        </span>
                                        <span className="text-sm tabular-nums text-muted">{angka(k.berat, 1)} kg · {s(k.jenis_layanan)} · diminta tiba {tanggal(k.tanggal_estimasi_tiba)}</span>
                                        {k.prioritas_kiriman === "Tinggi" && <span className="rounded bg-warn/10 px-1.5 py-0.5 text-xs font-medium text-warn">Prioritas tinggi</span>}
                                        <span className="text-sm font-medium text-aksen group-open:hidden">Jadwalkan</span>
                                    </summary>
                                    <div className="border-t border-line bg-bg/60 px-4 py-4">
                                        <FormJadwal k={k} pasangan={pasangan.rows} cabang={cabang.rows} />
                                    </div>
                                </details>
                            </li>
                        ))}
                    </ul>
                ))}
            </KartuData>

            <KartuData title="Daftar pengiriman" error={list.error}>
                {!list.error && (
                    <div className="overflow-x-auto rounded-lg border border-line">
                        <table className="w-full text-sm">
                            <thead className="bg-raised text-left text-muted">
                                <tr>
                                    {["ID", "Pelanggan", "Rute", "Barang", "Status", "Aksi"].map((h) => (
                                        <th key={h} scope="col" className={`whitespace-nowrap px-3 py-2 font-medium ${h === "ID" ? "sticky left-0 bg-raised" : ""}`}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {list.rows.length === 0 && (
                                    <tr><td colSpan={6} className="p-4 text-muted">Belum ada pengiriman. Isi formulir di atas untuk membuat yang pertama.</td></tr>
                                )}
                                {list.rows.map((r) => (
                                    <tr key={s(r.id_pengiriman)} className="hover:bg-bg">
                                        <td className="sticky left-0 bg-surface px-3 py-2"><Kode k={s(r.id_pengiriman)} /></td>
                                        <td className="whitespace-nowrap px-3 py-2">{s(r.nama_perusahaan)}</td>
                                        <td className="whitespace-nowrap px-3 py-2">{s(r.asal).replace("Cabang ", "")} → {s(r.tujuan).replace("Cabang ", "")}</td>
                                        <td className="px-3 py-2 tabular-nums">{s(r.jumlah_barang)}</td>
                                        <td className="px-3 py-2">
                                            <form action={ubahStatus} className="flex gap-1">
                                                <input type="hidden" name="id" value={s(r.id_pengiriman)} />
                                                <select name="status" defaultValue={s(r.status_pengiriman)} aria-label={`Status ${s(r.id_pengiriman)}`}
                                                    className="min-h-11 rounded-lg border border-line bg-bg px-2">
                                                    {STATUS.map((v) => <option key={v}>{v}</option>)}
                                                </select>
                                                <button className="min-h-11 rounded-lg border border-line px-3 hover:border-aksen">Ubah</button>
                                            </form>
                                        </td>
                                        <td className="px-3 py-2">
                                            <form action={hapusPengiriman}>
                                                <input type="hidden" name="id" value={s(r.id_pengiriman)} />
                                                <TombolYakin label="Hapus" tanya={`Hapus ${s(r.id_pengiriman)} beserta barang dan fakturnya?`} ya="Ya, hapus" />
                                            </form>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </KartuData>

            <FormPengiriman judul="Pengiriman baru" pelanggan={pelanggan.rows} cabang={cabang.rows} />
        </>
    );
}

export default async function Pengiriman(props: PageProps<"/perusahaan/pengiriman">) {
    return (
        <>
            <Kepala judul="Pengiriman">
                Jadwalkan pesanan yang masuk ke truk, buat pengiriman baru, dan pantau statusnya.
            </Kepala>
            <Suspense fallback={<Memuat apa="daftar pengiriman" />}><Isi searchParams={props.searchParams} /></Suspense>
        </>
    );
}
