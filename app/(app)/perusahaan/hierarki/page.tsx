import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { runPipeline } from "@/lib/db/mongo";
import { GagalMuat } from "@/components/KartuData";
import Memuat from "@/components/Memuat";
import Kepala from "@/components/Kepala";
import PohonCabang, { type Simpul } from "@/components/PohonCabang";

const KEDALAMAN: [string, string | null][] = [["Semua tingkat", null], ["Bawahan langsung", "0"], ["Sampai dua tingkat", "1"]];

async function Isi({ searchParams }: { searchParams: PageProps<"/perusahaan/hierarki">["searchParams"] }) {
    await connection(); // driver MongoDB memakai waktu saat ini, jadi wajib dirender per request
    const { depth } = await searchParams;
    const d = typeof depth === "string" ? Math.min(Math.max(Number(depth) || 0, 0), 5) : null;

    const bawahan = [
        { $match: { _id: "CBG003" } },
        { $graphLookup: { from: "KANTOR_CABANG", startWith: "$_id", connectFromField: "_id", connectToField: "id_cabang_induk",
            as: "bawahan", depthField: "tingkat", ...(d !== null && { maxDepth: d }) } },
        { $unwind: "$bawahan" },
        { $project: { _id: 0, kode: "$bawahan._id", cabang: "$bawahan.nama_cabang", induk: "$bawahan.id_cabang_induk", tingkat: "$bawahan.tingkat" } },
        { $sort: { tingkat: 1, kode: 1 } },
    ];
    const b = await runPipeline("KANTOR_CABANG", bawahan);
    if (b.error) console.error("[hierarki]", b.error);

    return (
        <>
            <nav aria-label="Tingkat yang ditampilkan" className="flex flex-wrap gap-2">
                {KEDALAMAN.map(([label, v]) => (
                    <Link key={label} href={v === null ? "/perusahaan/hierarki" : `/perusahaan/hierarki?depth=${v}`} aria-current={String(d) === String(v) ? "page" : undefined}
                        className={`flex min-h-9 items-center rounded-md border px-3 text-sm ${String(d) === String(v) ? "border-aksen bg-aksen-muda font-medium text-aksen-tua" : "border-line bg-surface hover:border-line-strong"}`}>
                        {label}
                    </Link>
                ))}
            </nav>
            {b.error ? <GagalMuat /> : <PohonCabang nodes={b.rows as Simpul[]} />}
        </>
    );
}

export default function Hierarki(props: PageProps<"/perusahaan/hierarki">) {
    return (
        <>
            <Kepala judul="Hierarki cabang">
                Struktur cabang dari kantor pusat Jakarta sampai cabang di bawahnya.
            </Kepala>
            <Suspense fallback={<Memuat apa="hierarki cabang" />}><Isi searchParams={props.searchParams} /></Suspense>
        </>
    );
}
