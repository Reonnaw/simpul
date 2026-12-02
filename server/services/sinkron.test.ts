import type { FieldPacket } from "mysql2/promise";
import { describe, expect, it } from "vitest";
import { filterKunci, keDokumen } from "./sinkron.ts";

const kolom = (name: string, columnType: number, columnLength = 0) => ({ name, columnType, columnLength }) as FieldPacket;

describe("keDokumen", () => {
    it("memindahkan kunci tunggal ke _id, membuang NULL, dan mengubah tanggal", () => {
        const dok = keDokumen("PENUGASAN_ARMADA",
            { id_penugasan: "TGS003", waktu_berangkat: "2026-10-06 05:00:00", konsumsi_bbm_liter: null, uang_jalan: 1750000 },
            [kolom("id_penugasan", 254), kolom("waktu_berangkat", 12), kolom("konsumsi_bbm_liter", 246), kolom("uang_jalan", 246)]);
        expect(dok).toEqual({ _id: "TGS003", waktu_berangkat: new Date("2026-10-06T05:00:00Z"), uang_jalan: 1750000 });
    });

    it("mengubah TINYINT(1) menjadi boolean dan koordinat menjadi GeoJSON", () => {
        const dok = keDokumen("KANTOR_CABANG",
            { id_cabang: "CBG001", latitude: -7.3305, longitude: 112.7663 },
            [kolom("id_cabang", 254), kolom("latitude", 246), kolom("longitude", 246)]);
        expect(dok).toEqual({ _id: "CBG001", lokasi: { type: "Point", coordinates: [112.7663, -7.3305] } });
        expect(keDokumen("PELANGGAN", { id_pelanggan: "PLG001", status_aktif: 0 },
            [kolom("id_pelanggan", 254), kolom("status_aktif", 1, 1)]).status_aktif).toBe(false);
    });

    it("tidak menyalin kolom yang merujuk AKUN_PENGGUNA", () => {
        const dok = keDokumen("PEMBAYARAN", { id_pembayaran: "BYR001", dicatat_oleh: 1 },
            [kolom("id_pembayaran", 254), kolom("dicatat_oleh", 3)]);
        expect(dok).toEqual({ _id: "BYR001" });
    });

    it("mempertahankan kolom kunci gabungan sebagai field biasa", () => {
        const dok = keDokumen("JADWAL_CUTI_PENGEMUDI", { id_pengemudi: "PGM002", tanggal_mulai_cuti: "2026-10-12" },
            [kolom("id_pengemudi", 254), kolom("tanggal_mulai_cuti", 10)]);
        expect(dok).toEqual({ id_pengemudi: "PGM002", tanggal_mulai_cuti: new Date("2026-10-12") });
    });
});

describe("filterKunci", () => {
    it("memakai _id untuk kunci tunggal dan Date untuk tanggal pada kunci gabungan", () => {
        expect(filterKunci("PENGIRIMAN", { id_pengiriman: "KRM001" })).toEqual({ _id: "KRM001" });
        expect(filterKunci("JADWAL_CUTI_PENGEMUDI", { id_pengemudi: "PGM002", tanggal_mulai_cuti: "2026-10-12" }))
            .toEqual({ id_pengemudi: "PGM002", tanggal_mulai_cuti: new Date("2026-10-12") });
    });

    it("menolak kunci yang tidak lengkap", () => {
        expect(() => filterKunci("OTORISASI_OPERASIONAL", { id_pengemudi: "PGM001" })).toThrow("Kunci");
    });
});
