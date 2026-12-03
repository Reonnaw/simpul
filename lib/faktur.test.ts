import { describe, expect, it } from "vitest";
import { pajakDari, rincianBayar, statusBayar } from "./faktur";

describe("faktur", () => {
    it("menghitung PPN 11% seperti faktur yang sudah ada", () => {
        expect(pajakDari(18_500_000, 750_000)).toBe(2_117_500);
    });

    it("menentukan status dari jumlah yang sudah dibayar", () => {
        expect(statusBayar(1000, 0)).toBe("Belum Lunas");
        expect(statusBayar(1000, 400)).toBe("Sebagian");
        expect(statusBayar(1000, 1000)).toBe("Lunas");
    });

    it("menganggap faktur Lunas lama sudah terbayar penuh walau belum ada catatan pembayaran", () => {
        expect(rincianBayar({ status_pembayaran: "Lunas", total: 500, dibayar: 0, jatuh_tempo: "2026-01-01" }, "2026-12-03"))
            .toEqual({ total: 500, terbayar: 500, sisa: 0, label: "Lunas" });
    });

    it("menandai terlambat bila lewat jatuh tempo dan belum lunas", () => {
        expect(rincianBayar({ status_pembayaran: "Sebagian", total: 500, dibayar: 200, jatuh_tempo: "2026-12-01" }, "2026-12-03"))
            .toEqual({ total: 500, terbayar: 200, sisa: 300, label: "Terlambat" });
        expect(rincianBayar({ status_pembayaran: "Belum Lunas", total: 500, dibayar: 0, jatuh_tempo: "2026-12-10" }, "2026-12-03").label)
            .toBe("Belum Lunas");
    });
});
