import { describe, expect, it } from "vitest";
import { Galat, opsional } from "./tulis.ts";

const form = (isi: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(isi)) f.set(k, v);
    return f;
};

describe("opsional", () => {
    it("isian kosong atau tidak ada menjadi null", () => {
        expect(opsional(form({ npwp: "   " }), "npwp", 25)).toBeNull();
        expect(opsional(form({}), "npwp", 25)).toBeNull();
    });
    it("isian dipangkas spasinya", () => {
        expect(opsional(form({ npwp: " 01.234 " }), "npwp", 25)).toBe("01.234");
    });
    it("isian terlalu panjang ditolak", () => {
        expect(() => opsional(form({ npwp: "x".repeat(26) }), "npwp", 25)).toThrow(Galat);
    });
});
