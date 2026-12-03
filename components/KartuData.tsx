import DataTable, { type Kolom } from "./DataTable";

type Props = {
    title: string;
    rows?: Record<string, unknown>[];
    kolom?: Kolom[];
    error?: string | null;
    note?: string;
    children?: React.ReactNode;
};

// Pesan teknis dari database tidak ditampilkan ke pengguna.
export function GagalMuat() {
    return (
        <div role="alert" className="rounded-md border border-bad/30 bg-bad/5 px-3 py-2.5 text-sm">
            <p className="font-medium text-bad">Data belum bisa dimuat.</p>
            <p className="mt-0.5 text-muted">Muat ulang halaman. Bila masih gagal, hubungi admin.</p>
        </div>
    );
}

export default function KartuData({ title, rows, kolom, error, note, children }: Props) {
    if (error) console.error(`[${title}]`, error); // detail teknis hanya di log server
    return (
        <section className="rounded-kotak border border-line bg-surface shadow-kotak">
            <header className="px-4 pt-4 sm:px-5">
                <h2 className="text-base font-semibold">{title}</h2>
                {note && <p className="mt-0.5 max-w-3xl text-sm text-muted">{note}</p>}
            </header>
            <div className="space-y-4 px-4 py-4 sm:px-5">
                {children}
                {error ? <GagalMuat /> : rows && kolom && <DataTable rows={rows} kolom={kolom} />}
            </div>
        </section>
    );
}
