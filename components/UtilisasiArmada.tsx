import { Kode } from "./DataTable";

export type Util = { _id: string; plat_nomor: string; jenis: string; muatan_kg: number; kapasitas_kg: number; utilisasi_persen: number };

// hijau di bawah 70%, kuning 70 sampai 90%, merah di atas 90%
const nada = (p: number) => (p > 90 ? ["bg-bad", "text-bad"] : p >= 70 ? ["bg-warn", "text-warn"] : ["bg-ok", "text-ok"]);
const kg = (n: number) => n.toLocaleString("id-ID") + " kg";

export default function UtilisasiArmada({ data }: { data: Util[] }) {
    return (
        <section aria-label="Utilisasi muatan per truk" className="rounded-kotak border border-line bg-surface shadow-kotak">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
                <h2 className="text-base font-semibold">Muatan per truk</h2>
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    {[["bg-ok", "di bawah 70%"], ["bg-warn", "70–90%"], ["bg-bad", "di atas 90%"]].map(([w, t]) => (
                        <li key={t} className="flex items-center gap-1.5"><span aria-hidden="true" className={`size-2 rounded-full ${w}`} />{t}</li>
                    ))}
                </ul>
            </div>
            {data.length === 0 && <p className="px-5 py-6 text-center text-sm text-muted">Belum ada penugasan armada.</p>}
            <ul className="divide-y divide-line">
                {data.map((u) => {
                    const [bar, teks] = nada(u.utilisasi_persen);
                    return (
                        <li key={u._id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[14rem_1fr_5rem] sm:gap-5 sm:px-5">
                            <div className="min-w-0">
                                <p className="font-medium">{u.plat_nomor}</p>
                                <p className="flex items-center gap-1.5 text-xs text-muted"><Kode k={u._id} /> {u.jenis}</p>
                            </div>
                            <div className="order-last col-span-2 space-y-1 sm:order-none sm:col-span-1">
                                <div className="h-2 overflow-hidden rounded-full bg-raised" role="img" aria-label={`${u.utilisasi_persen}% dari kapasitas`}>
                                    <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.min(u.utilisasi_persen, 100)}%` }} />
                                </div>
                                <p className="text-xs text-muted tabular-nums">{kg(u.muatan_kg)} dari {kg(u.kapasitas_kg)}</p>
                            </div>
                            <p className={`text-right text-lg font-semibold tabular-nums ${teks}`}>{u.utilisasi_persen.toLocaleString("id-ID")}%</p>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
