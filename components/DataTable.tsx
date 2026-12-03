import Status from "./Status";
import { angka, rupiah, tanggal } from "@/lib/format";

export type Jenis = "teks" | "angka" | "rupiah" | "tanggal" | "status" | "kode" | "menit";
// [kunci baris, judul kolom untuk pengguna, cara menampilkan]
export type Kolom = [string, string, Jenis?];

const KANAN = new Set<Jenis>(["angka", "rupiah", "menit"]);

export function Kode({ k }: { k: string }) {
    return <span className="inline-block rounded bg-raised px-1.5 py-px font-mono text-[12px] text-ink/85">{k}</span>;
}

function Sel({ v, jenis = "teks" }: { v: unknown; jenis?: Jenis }) {
    if (v == null || v === "") return <span className="text-muted">–</span>;
    switch (jenis) {
        case "angka": return <>{angka(v, 1)}</>;
        case "rupiah": return <>{rupiah(v)}</>;
        case "tanggal": return <>{tanggal(v)}</>;
        case "status": return <Status s={String(v)} />;
        case "kode": return <Kode k={String(v)} />;
        case "menit": {
            const m = Math.round(Number(v));
            return <span className={m > 0 ? "text-warn" : "text-ok"}>{m > 0 ? `${m} menit terlambat` : m < 0 ? `${-m} menit lebih cepat` : "tepat"}</span>;
        }
        default: return <>{String(v)}</>;
    }
}

// Tabel laporan dengan kolom yang ditentukan pemanggil, jadi nama kolom database tidak pernah tampil.
export default function DataTable({ rows, kolom }: { rows: Record<string, unknown>[]; kolom: Kolom[] }) {
    if (!rows.length) {
        return <p className="rounded-md border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">Belum ada data untuk laporan ini.</p>;
    }
    return (
        <div className="max-h-[32rem] overflow-auto rounded-md border border-line">
            <table className="w-full text-sm">
                <thead className="sticky top-0 z-10 bg-raised">
                    <tr>
                        {kolom.map(([k, judul, jenis]) => (
                            <th key={k} scope="col" className={`whitespace-nowrap border-b border-line px-3 py-2 text-xs font-medium text-muted ${jenis && KANAN.has(jenis) ? "text-right" : "text-left"}`}>
                                {judul}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-line">
                    {rows.map((r, i) => (
                        <tr key={i} className="hover:bg-bg">
                            {kolom.map(([k, , jenis]) => (
                                <td key={k} className={`whitespace-nowrap px-3 py-2 align-top ${jenis && KANAN.has(jenis) ? "text-right tabular-nums" : ""}`}><Sel v={r[k]} jenis={jenis} /></td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
