import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import KartuData from "@/components/KartuData";
import Memuat from "@/components/Memuat";
import { Kode } from "@/components/DataTable";
import Kepala from "@/components/Kepala";
import { STATUS } from "@/lib/opsi";
import FormPengiriman from "@/components/FormPengiriman";
import Pesan from "@/components/Pesan";
import { hapusPengiriman, ubahStatus } from "@/server/actions/pengiriman";

const LIST_SQL = `SELECT p.id_pengiriman, pl.nama_perusahaan, a.nama_cabang AS asal, t.nama_cabang AS tujuan,
    p.status_pengiriman, p.jenis_layanan, COUNT(b.id_barang) AS jumlah_barang
FROM PENGIRIMAN p
JOIN PELANGGAN pl ON pl.id_pelanggan = p.id_pelanggan
JOIN KANTOR_CABANG a ON a.id_cabang = p.id_cabang_asal
JOIN KANTOR_CABANG t ON t.id_cabang = p.id_cabang_tujuan
LEFT JOIN DETAIL_BARANG b ON b.id_pengiriman = p.id_pengiriman
GROUP BY p.id_pengiriman, pl.nama_perusahaan, a.nama_cabang, t.nama_cabang, p.status_pengiriman, p.jenis_layanan
ORDER BY p.id_pengiriman`;

const s = (v: unknown) => String(v ?? "");

async function Isi({ searchParams }: { searchParams: PageProps<"/perusahaan/pengiriman">["searchParams"] }) {
    const { msg } = await searchParams;
    const [list, pelanggan, cabang] = await Promise.all([
        runSql(LIST_SQL),
        runSql("SELECT id_pelanggan, nama_perusahaan FROM PELANGGAN WHERE status_aktif = TRUE ORDER BY nama_perusahaan"),
        runSql("SELECT id_cabang, nama_cabang FROM KANTOR_CABANG ORDER BY id_cabang"),
    ]);

    return (
        <>
            <Pesan msg={msg} />

            <FormPengiriman judul="Pengiriman baru" pelanggan={pelanggan.rows} cabang={cabang.rows} />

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
                                                <button className="min-h-11 rounded-lg px-2 text-bad hover:underline" aria-label={`Hapus ${s(r.id_pengiriman)}`}>Hapus</button>
                                            </form>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </KartuData>
        </>
    );
}

export default async function Pengiriman(props: PageProps<"/perusahaan/pengiriman">) {
    return (
        <>
            <Kepala judul="Pengiriman">
                Buat pengiriman baru, perbarui statusnya, atau hapus pengiriman yang batal.
            </Kepala>
            <Suspense fallback={<Memuat apa="daftar pengiriman" />}><Isi searchParams={props.searchParams} /></Suspense>
        </>
    );
}
