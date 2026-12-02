export type Tbl = { tabel: string; jumlah_kolom: number };
export type Rel = { dari: string; kolom: string; ke: string };

function Nama({ t }: { t: string }) {
    return <span className="inline-block rounded bg-raised px-1.5 py-px font-mono text-[12px]">{t}</span>;
}

// Peta relasi 2D: setiap tabel dengan tabel yang dirujuknya (foreign key) dan tabel yang merujuknya.
export default function RelasiSkema({ tabel, relasi }: { tabel: Tbl[]; relasi: Rel[] }) {
    return (
        <section aria-label="Relasi antartabel" className="rounded-kotak border border-line bg-surface shadow-kotak">
            <div className="border-b border-line px-4 py-3 sm:px-5">
                <h2 className="text-base font-semibold">Relasi antartabel</h2>
                <p className="mt-0.5 text-sm text-muted">{tabel.length} tabel dan {relasi.length} foreign key, dibaca langsung dari database.</p>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-raised text-xs text-muted">
                        <tr>
                            <th scope="col" className="px-4 py-2 text-left font-medium sm:px-5">Tabel</th>
                            <th scope="col" className="px-3 py-2 text-right font-medium">Kolom</th>
                            <th scope="col" className="px-3 py-2 text-left font-medium">Merujuk ke</th>
                            <th scope="col" className="px-3 py-2 text-left font-medium">Dirujuk oleh</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {tabel.map((t) => {
                            const keluar = relasi.filter((r) => r.dari === t.tabel);
                            const masuk = [...new Set(relasi.filter((r) => r.ke === t.tabel && r.dari !== t.tabel).map((r) => r.dari))];
                            return (
                                <tr key={t.tabel} className="align-top hover:bg-bg">
                                    <th scope="row" className="px-4 py-2.5 text-left font-medium sm:px-5"><Nama t={t.tabel} /></th>
                                    <td className="px-3 py-2.5 text-right">{t.jumlah_kolom}</td>
                                    <td className="px-3 py-2.5">
                                        {keluar.length === 0 ? <span className="text-muted">–</span> : (
                                            <ul className="space-y-1">
                                                {keluar.map((r) => (
                                                    <li key={r.kolom} className="flex items-center gap-1.5 whitespace-nowrap">
                                                        <Nama t={r.ke} /> <span className="text-xs text-muted">lewat {r.kolom}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </td>
                                    <td className="px-3 py-2.5">
                                        {masuk.length === 0 ? <span className="text-muted">–</span>
                                            : <span className="flex flex-wrap gap-1">{masuk.map((m) => <Nama key={m} t={m} />)}</span>}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
