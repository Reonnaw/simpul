import Ikon from "./Ikon";

// fallback <Suspense> selama data dari database dimuat
export default function Memuat({ apa = "data" }: { apa?: string }) {
    return (
        <div role="status" className="space-y-3 rounded-kotak border border-line bg-surface p-5">
            <p className="flex items-center gap-2 text-sm text-muted">
                <Ikon nama="muat" className="size-4 animate-spin motion-reduce:animate-none" />
                Memuat {apa}…
            </p>
            <div aria-hidden="true" className="space-y-2">
                {[92, 78, 85].map((w) => <div key={w} className="h-3 rounded bg-raised" style={{ width: `${w}%` }} />)}
            </div>
        </div>
    );
}
