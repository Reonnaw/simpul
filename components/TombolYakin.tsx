"use client";
import { useState } from "react";

// Tombol untuk aksi yang tidak bisa dibatalkan: klik pertama meminta konfirmasi, klik kedua mengirim formulir induknya.
export default function TombolYakin({ label, tanya, ya }: { label: string; tanya: string; ya: string }) {
    const [yakin, setYakin] = useState(false);
    if (!yakin) {
        return <button type="button" onClick={() => setYakin(true)} className="min-h-10 rounded-md px-2 text-sm text-bad hover:underline">{label}</button>;
    }
    return (
        <span role="group" aria-label={tanya} className="inline-flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">{tanya}</span>
            <button type="submit" className="min-h-10 rounded-md bg-bad px-3 font-medium text-white hover:bg-bad/90">{ya}</button>
            <button type="button" onClick={() => setYakin(false)} autoFocus className="min-h-10 rounded-md border border-line px-3 hover:border-line-strong">Tidak</button>
        </span>
    );
}
