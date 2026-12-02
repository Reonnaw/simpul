import { Suspense } from "react";
import { connection } from "next/server";
import { runPipeline } from "@/lib/db/mongo";
import KartuData, { GagalMuat } from "@/components/KartuData";
import Memuat from "@/components/Memuat";
import Kepala from "@/components/Kepala";
import UtilisasiArmada, { type Util } from "@/components/UtilisasiArmada";

const UTIL = [
    { $lookup: { from: "PENGIRIMAN", localField: "_id", foreignField: "id_penugasan", as: "kirim" } },
    { $lookup: { from: "DETAIL_BARANG", localField: "kirim._id", foreignField: "id_pengiriman", as: "barang" } },
    { $lookup: { from: "KENDARAAN", localField: "id_kendaraan", foreignField: "_id", as: "kendaraan" } },
    { $unwind: "$kendaraan" },
    { $project: {
        plat_nomor: "$kendaraan.plat_nomor", jenis: "$kendaraan.jenis_kendaraan",
        muatan_kg: { $sum: "$barang.berat_kg" }, kapasitas_kg: "$kendaraan.kapasitas_berat_kg",
        utilisasi_persen: { $round: [{ $multiply: [100, { $divide: [{ $sum: "$barang.berat_kg" }, "$kendaraan.kapasitas_berat_kg"] }] }, 1] },
    } },
    { $sort: { utilisasi_persen: -1 } },
];

async function Isi() {
    await connection();
    const u = await runPipeline("PENUGASAN_ARMADA", UTIL);
    return (
        <>
            {u.error ? <GagalMuat /> : <UtilisasiArmada data={u.rows as Util[]} />}
            <KartuData title="Utilisasi per penugasan" rows={u.rows} error={u.error} />
        </>
    );
}

export default function Armada() {
    return (
        <>
            <Kepala judul="Utilisasi armada">
                Seberapa penuh muatan setiap truk dibanding kapasitasnya, per penugasan.
            </Kepala>
            <Suspense fallback={<Memuat apa="data armada" />}><Isi /></Suspense>
        </>
    );
}
