import Ikon from "./Ikon";

// Judul halaman. Sumber data ditulis di bawah judul agar pembaca tahu tabel/collection yang sedang dilihat.
export default function Kepala({ judul, sumber, children }: { judul: string; sumber: string; children?: React.ReactNode }) {
    return (
        <div className="space-y-1.5 border-b border-line pb-5">
            <h1 className="text-2xl font-semibold tracking-tight text-balance">{judul}</h1>
            <p className="flex items-center gap-1.5 text-xs text-muted">
                <Ikon nama="database" className="size-3.5" />
                {sumber}
            </p>
            {children && <div className="max-w-3xl pt-1 text-sm leading-relaxed text-muted">{children}</div>}
        </div>
    );
}
