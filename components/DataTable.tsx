import Status, { adalahStatus } from "./Status";

const ISO = /^\d{4}-\d{2}-\d{2}T/;
const KODE = /^[A-Z]{3}\d{3}$/; // kode data seperti KRM001, CBG003
const tanggal = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const JUDUL: Record<string, string> = { count: "jumlah" };
export const judulKolom = (c: string) => JUDUL[c] ?? c.replace(/_/g, " ");

export function Kode({ k }: { k: string }) {
    return <span className="inline-block rounded bg-raised px-1.5 py-px font-mono text-[12px] text-ink/85">{k}</span>;
}

export function Sel({ v }: { v: unknown }) {
    if (v == null) return <span className="text-muted">–</span>;
    if (adalahStatus(v)) return <Status s={v} />;
    if (typeof v === "number") return <>{v.toLocaleString("id-ID")}</>;
    if (typeof v === "boolean") return <>{v ? "Ya" : "Tidak"}</>;
    if (typeof v === "string" && KODE.test(v)) return <Kode k={v} />;
    if (typeof v === "string" && ISO.test(v)) return <>{tanggal.format(new Date(v))}</>;
    if (Array.isArray(v) && v.every((x) => typeof x !== "object")) {
        if (!v.every((x) => adalahStatus(x) || KODE.test(String(x)))) return <>{v.join(", ")}</>;
        return (
            <span className="flex flex-wrap gap-1">
                {v.map((x, i) => adalahStatus(x) ? <Status key={i} s={x} /> : <Kode key={i} k={String(x)} />)}
            </span>
        );
    }
    // rentang hasil pengelompokan, misalnya { min: 200, max: 2100 }
    if (typeof v === "object" && "min" in v && "max" in v) {
        const { min, max } = v as { min: unknown; max: unknown };
        return <>{Number(min).toLocaleString("id-ID")}–{Number(max).toLocaleString("id-ID")}</>;
    }
    if (typeof v === "object") return <code className="whitespace-normal font-mono text-xs text-muted">{JSON.stringify(v)}</code>;
    return <>{String(v)}</>;
}

export default function DataTable({ rows }: { rows: Record<string, unknown>[] }) {
    if (!rows.length) {
        return <p className="rounded-md border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">Tidak ada data yang cocok.</p>;
    }
    const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const angka = new Set(cols.filter((c) => rows.every((r) => r[c] == null || typeof r[c] === "number")));
    // kolom _id berisi kode (KRM001) atau nama kelompok (Elektronik)
    const judul = (c: string) => c === "_id" ? (rows.every((r) => KODE.test(String(r._id))) ? "kode" : "kelompok") : judulKolom(c);
    return (
        <div className="max-h-[32rem] overflow-auto rounded-md border border-line">
            <table className="w-full text-sm">
                <caption className="sr-only">{rows.length} baris data</caption>
                <thead className="sticky top-0 z-10 bg-raised">
                    <tr>
                        {cols.map((c) => (
                            <th key={c} scope="col" className={`whitespace-nowrap border-b border-line px-3 py-2 text-xs font-medium text-muted capitalize ${angka.has(c) ? "text-right" : "text-left"}`}>
                                {judul(c)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-line">
                    {rows.map((r, i) => (
                        <tr key={i} className="hover:bg-bg">
                            {cols.map((c) => (
                                <td key={c} className={`whitespace-nowrap px-3 py-2 align-top ${angka.has(c) ? "text-right" : ""}`}><Sel v={r[c]} /></td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
