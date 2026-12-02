// Pelat nomor kendaraan, ditampilkan seperti pelat aslinya agar mudah dicocokkan di pool.
export default function Plat({ nomor }: { nomor: string }) {
    return (
        <span className="inline-flex whitespace-nowrap rounded-[5px] border-2 border-ink bg-surface px-2 py-0.5 font-mono text-sm font-semibold tracking-wider">
            {nomor}
        </span>
    );
}
