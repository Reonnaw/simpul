import Link from "next/link";
import DataTable from "./DataTable";
import Ikon from "./Ikon";

type Props = {
    title: string;
    materi: string;
    query: unknown; // teks SQL atau array pipeline
    rows?: Record<string, unknown>[];
    error?: string | null;
    note?: string;
    coba?: string; // link ke /konsol dengan query ini terisi (lib/konsol: cobaSql, cobaMongo)
    children?: React.ReactNode;
};

export function GagalQuery({ error }: { error: string }) {
    return (
        <div role="alert" className="rounded-md border border-bad/30 bg-bad/5 px-3 py-2.5 text-sm">
            <p className="font-medium text-bad">Data gagal diambil dari database.</p>
            <p className="mt-0.5 text-muted">Muat ulang halaman. Bila tetap gagal, periksa koneksi database. Pesan: <span className="font-mono text-xs">{error}</span></p>
        </div>
    );
}

// Kartu data: judul dan data di depan; kueri yang menghasilkannya tersedia di kaki kartu bila diminta.
export default function QueryCard({ title, materi, query, rows, error, note, coba, children }: Props) {
    const text = typeof query === "string" ? query : JSON.stringify(query, null, 2);
    return (
        <section className="rounded-kotak border border-line bg-surface shadow-kotak">
            <header className="px-4 pt-4 sm:px-5">
                <h2 className="text-base font-semibold">{title}</h2>
                {note && <p className="mt-0.5 max-w-3xl text-sm text-muted">{note}</p>}
            </header>
            <div className="space-y-4 px-4 py-4 sm:px-5">
                {children}
                {error ? <GagalQuery error={error} /> : rows && <DataTable rows={rows} />}
            </div>
            <details className="group border-t border-line">
                <summary className="flex min-h-10 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-4 text-xs text-muted hover:text-ink sm:px-5 [&::-webkit-details-marker]:hidden">
                    <span className="inline-flex items-center gap-1.5">
                        <Ikon nama="kanan" className="size-3.5 transition-transform group-open:rotate-90" />
                        Lihat kueri
                    </span>
                    <span className="font-mono">{materi}</span>
                </summary>
                <div className="space-y-3 px-4 pb-4 sm:px-5">
                    <pre className="max-h-96 overflow-auto rounded-md border border-line bg-bg p-3 font-mono text-xs leading-relaxed">{text}</pre>
                    {coba && (
                        <Link href={coba} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line px-3 text-xs font-medium hover:border-aksen hover:text-aksen">
                            Jalankan di konsol
                            <Ikon nama="panah" className="size-3.5" />
                        </Link>
                    )}
                </div>
            </details>
        </section>
    );
}
