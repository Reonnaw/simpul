import { BAHAYA, KATEGORI, LAYANAN, PRIORITAS } from "@/lib/opsi";
import { tambahPengiriman } from "@/server/actions/pengiriman";

type Baris = Record<string, unknown>;
const s = (v: unknown) => String(v ?? "");
const inp = "min-h-11 w-full rounded-lg border border-line bg-bg px-3 text-sm hover:border-muted";

function F({ label, children }: { label: string; children: React.ReactNode }) {
    return <label className="block space-y-1 text-sm"><span className="text-muted">{label}</span>{children}</label>;
}

function Pilihan({ name, opsi }: { name: string; opsi: string[] }) {
    return <select name={name} className={inp}>{opsi.map((v) => <option key={v}>{v}</option>)}</select>;
}

// Formulir pengiriman baru. Admin memilih pelanggan; pelanggan tidak (server memakai akunnya sendiri).
export default function FormPengiriman({ judul, pelanggan, cabang }: { judul: string; pelanggan?: Baris[]; cabang: Baris[] }) {
    const opsiCabang = cabang.map((r) => <option key={s(r.id_cabang)} value={s(r.id_cabang)}>{s(r.nama_cabang)}</option>);
    return (
        <form action={tambahPengiriman} className="space-y-5 rounded-kotak border border-line bg-surface p-4 sm:p-5">
            <div className="space-y-1">
                <h2 className="text-lg font-semibold">{judul}</h2>
                <p className="text-sm text-muted">Isi data rute dan barang yang dikirim. Pengiriman baru berstatus Menunggu Penjadwalan.</p>
            </div>
            <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-2 text-sm font-medium">Rute & layanan</legend>
                {pelanggan && (
                    <F label="Pelanggan">
                        <select name="id_pelanggan" className={inp} required>
                            {pelanggan.map((r) => <option key={s(r.id_pelanggan)} value={s(r.id_pelanggan)}>{s(r.nama_perusahaan)}</option>)}
                        </select>
                    </F>
                )}
                <F label="Estimasi tiba"><input type="date" name="tanggal_estimasi_tiba" className={inp} required /></F>
                <F label="Cabang asal"><select name="id_cabang_asal" className={inp}>{opsiCabang}</select></F>
                <F label="Cabang tujuan"><select name="id_cabang_tujuan" className={inp}>{opsiCabang}</select></F>
                <F label="Jenis layanan"><Pilihan name="jenis_layanan" opsi={LAYANAN} /></F>
                <F label="Prioritas"><Pilihan name="prioritas_kiriman" opsi={PRIORITAS} /></F>
            </fieldset>
            <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-2 text-sm font-medium">Barang</legend>
                <F label="Deskripsi barang"><input name="deskripsi_barang" maxLength={150} className={inp} required /></F>
                <F label="Kategori"><Pilihan name="kategori_barang" opsi={KATEGORI} /></F>
                <F label="Berat (kg)"><input type="number" name="berat_kg" min="0.01" step="any" className={inp} required /></F>
                <F label="Volume (m³)"><input type="number" name="volume_m3" min="0.01" step="any" className={inp} required /></F>
                <F label="Nilai barang (Rp)"><input type="number" name="nilai_barang" min="1" step="1" className={inp} required /></F>
                <F label="Tingkat bahaya"><Pilihan name="tingkat_bahaya" opsi={BAHAYA} /></F>
            </fieldset>
            <div className="flex justify-end border-t border-line pt-4">
                <button className="min-h-10 rounded-md bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua">Simpan pengiriman</button>
            </div>
        </form>
    );
}
