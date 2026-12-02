"use client";

// Detail teknis error tidak ditampilkan ke pengguna; kode digest bisa dicocokkan dengan log server.
export default function HalamanError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
    return (
        <div className="max-w-xl space-y-3 rounded-kotak border border-bad/30 bg-surface p-6">
            <h1 className="text-xl font-semibold">Halaman ini gagal dimuat</h1>
            <p className="text-sm text-muted">Coba muat ulang. Bila masih gagal, hubungi admin{error.digest ? <> dengan kode <span className="font-mono">{error.digest}</span></> : null}.</p>
            <button onClick={() => retry()} className="min-h-10 rounded-md bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua">
                Muat ulang halaman
            </button>
        </div>
    );
}
