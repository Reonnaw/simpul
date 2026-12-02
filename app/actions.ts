"use server";
import { runPipeline } from "@/lib/db/mongo";
import { wajib } from "@/lib/auth/sesi";

export async function cariTerdekat(lng: number, lat: number, radiusKm: number) {
    await wajib("perusahaan");
    const valid = [lng, lat, radiusKm].every(Number.isFinite) && Math.abs(lng) <= 180 && Math.abs(lat) <= 90
        && radiusKm > 0 && radiusKm <= 2000;
    if (!valid) return { query: [], rows: [], error: "Input tidak valid" };
    const query = [
        { $geoNear: {
            near: { type: "Point", coordinates: [lng, lat] }, distanceField: "jarak_km",
            distanceMultiplier: 0.001, maxDistance: radiusKm * 1000, spherical: true } },
        { $project: { nama_cabang: 1, kapasitas_gudang_ton: 1, jarak_km: { $round: ["$jarak_km", 1] } } },
    ];
    return { query, ...(await runPipeline("KANTOR_CABANG", query)) };
}
