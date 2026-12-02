import { describe, expect, it } from "vitest";
import { bacaToken, buatToken, type Sesi } from "./token";

const RAHASIA = "r".repeat(32);
const sesi: Sesi = { id: 7, peran: "pengemudi", nama: "Joko Santoso", pengemudi: "PGM001", exp: Math.floor(Date.now() / 1000) + 60 };

describe("token sesi", () => {
    it("membaca kembali token yang ditandatangani", () => {
        expect(bacaToken(buatToken(sesi, RAHASIA), RAHASIA)).toEqual(sesi);
    });
    it("menolak token yang isinya diubah (mis. peran dinaikkan)", () => {
        const [, ttd] = buatToken(sesi, RAHASIA).split(".");
        const palsu = Buffer.from(JSON.stringify({ ...sesi, peran: "perusahaan" })).toString("base64url");
        expect(bacaToken(`${palsu}.${ttd}`, RAHASIA)).toBeNull();
    });
    it("menolak rahasia lain, token kedaluwarsa, dan rahasia terlalu pendek", () => {
        const token = buatToken(sesi, RAHASIA);
        expect(bacaToken(token, "x".repeat(32))).toBeNull();
        expect(bacaToken(token, RAHASIA, (sesi.exp + 1) * 1000)).toBeNull();
        expect(bacaToken(token, "pendek")).toBeNull();
        expect(bacaToken(undefined, RAHASIA)).toBeNull();
    });
});
