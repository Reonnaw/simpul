import { expect, it } from "vitest";
import { tanggal, waktu } from "./format";

it("membaca waktu database sebagai jam lokal tanpa bergeser", () => {
    expect(waktu("2026-10-08 06:00:00")).toMatch(/8 Okt.*06[.:]00/);
    expect(tanggal("2026-10-08")).toMatch(/^8 Okt 2026$/);
    expect(waktu(null)).toBe("–");
});
