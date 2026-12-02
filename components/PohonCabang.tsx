import { Kode } from "./DataTable";

export type Simpul = { kode: string; cabang: string; induk: string; tingkat: number };
const AKAR = "CBG003";

// Bagan organisasi cabang dari hasil $graphLookup: setiap cabang di bawah induknya, bertingkat.
function Cabang({ kode, nama, anak, peta }: { kode: string; nama: string; anak: Simpul[]; peta: Map<string, Simpul[]> }) {
    return (
        <li className="relative pt-2 pl-7 before:absolute before:left-3 before:top-0 before:bottom-0 before:border-l before:border-line-strong after:absolute after:left-3 after:top-6 after:w-3 after:border-t after:border-line-strong last:before:bottom-auto last:before:h-6">
            <div className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm">
                <span className="font-medium">{nama}</span>
                <Kode k={kode} />
            </div>
            {anak.length > 0 && (
                <ul>
                    {anak.map((a) => <Cabang key={a.kode} kode={a.kode} nama={a.cabang} anak={peta.get(a.kode) ?? []} peta={peta} />)}
                </ul>
            )}
        </li>
    );
}

export default function PohonCabang({ nodes }: { nodes: Simpul[] }) {
    const peta = new Map<string, Simpul[]>();
    for (const n of nodes) peta.set(n.induk, [...(peta.get(n.induk) ?? []), n]);
    const anakAkar = peta.get(AKAR) ?? [];
    return (
        <section aria-label="Bagan hierarki cabang" className="rounded-kotak border border-line bg-surface p-4 shadow-kotak sm:p-5">
            <div className="inline-flex items-center gap-2 rounded-md border border-aksen/40 bg-aksen-muda px-2.5 py-1.5 text-sm">
                <span className="font-semibold text-aksen-tua">Kantor pusat Jakarta</span>
                <Kode k={AKAR} />
            </div>
            {anakAkar.length === 0
                ? <p className="mt-3 text-sm text-muted">Tidak ada cabang bawahan pada kedalaman ini.</p>
                : <ul>
                    {anakAkar.map((a) => <Cabang key={a.kode} kode={a.kode} nama={a.cabang} anak={peta.get(a.kode) ?? []} peta={peta} />)}
                </ul>}
        </section>
    );
}
