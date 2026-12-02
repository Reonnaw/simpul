"use client";

export default function HalamanError({ error, retry }: { error: unknown; retry: () => void }) {
    const pesan = error instanceof Error ? error.message : String(error);
    return (
        <div className="max-w-xl space-y-3 rounded-kotak border border-bad/30 bg-surface p-6">
            <h1 className="text-xl font-semibold">Halaman ini gagal dimuat</h1>
            <p className="text-sm text-muted">Biasanya karena koneksi ke database terputus. Coba muat ulang; bila tetap gagal, periksa koneksi database. Pesan aslinya:</p>
            <pre className="overflow-x-auto rounded-md bg-bg p-3 font-mono text-xs">{pesan}</pre>
            <button onClick={() => retry()} className="min-h-10 rounded-md bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua">
                Muat ulang halaman
            </button>
        </div>
    );
}
