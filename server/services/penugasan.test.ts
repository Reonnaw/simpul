import { describe, expect, it } from "vitest";
import { statusPenugasan } from "./penugasan.ts";

describe("statusPenugasan", () => {
    it("tetap dijadwalkan selama semua kiriman masih menunggu", () => {
        expect(statusPenugasan(["Menunggu Penjadwalan", "Menunggu Penjadwalan"])).toBe("Dijadwalkan");
        expect(statusPenugasan([])).toBe("Dijadwalkan");
    });

    it("berjalan begitu satu kiriman sudah di jalan atau sebagian sudah terkirim", () => {
        expect(statusPenugasan(["Menunggu Penjadwalan", "Dalam Perjalanan"])).toBe("Berjalan");
        expect(statusPenugasan(["Terkirim", "Transit"])).toBe("Berjalan");
    });

    it("selesai bila semua kiriman terkirim atau dibatalkan", () => {
        expect(statusPenugasan(["Terkirim", "Dibatalkan"])).toBe("Selesai");
    });
});
