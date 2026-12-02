// Judul halaman dan keterangan singkat untuk pengguna.
export default function Kepala({ judul, children }: { judul: string; children?: React.ReactNode }) {
    return (
        <div className="space-y-1.5 border-b border-line pb-5">
            <h1 className="text-2xl font-semibold tracking-tight text-balance">{judul}</h1>
            {children && <div className="max-w-3xl text-sm leading-relaxed text-muted">{children}</div>}
        </div>
    );
}
