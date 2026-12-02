import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import FormPengiriman from "@/components/FormPengiriman";
import { GagalMuat } from "@/components/KartuData";
import Kepala from "@/components/Kepala";
import Memuat from "@/components/Memuat";

export const metadata: Metadata = { title: "Pesan pengiriman" };

async function Isi() {
    await connection();
    const cabang = await runSql("SELECT id_cabang, nama_cabang FROM KANTOR_CABANG ORDER BY id_cabang");
    if (cabang.error) {
        console.error("[pesan]", cabang.error);
        return <GagalMuat />;
    }
    // tanpa daftar pelanggan: server memakai akun pelanggan yang sedang masuk
    return <FormPengiriman judul="Data pengiriman" cabang={cabang.rows} />;
}

export default function PesanPengiriman() {
    return (
        <>
            <Kepala judul="Pesan pengiriman">Pilih cabang asal dan tujuan, lalu isi rincian barang. Kantor cabang akan menjadwalkan truknya.</Kepala>
            <Suspense fallback={<Memuat apa="formulir" />}><Isi /></Suspense>
        </>
    );
}
