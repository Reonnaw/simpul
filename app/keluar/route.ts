import { NextResponse } from "next/server";
import { NAMA_COOKIE } from "@/lib/auth/token";

// Tujuan pengalihan bila sesi tidak lagi berlaku (mis. akun dinonaktifkan): cookie dihapus supaya proxy.ts tidak memantulkan balik.
export function GET(request: Request) {
    const res = NextResponse.redirect(new URL("/masuk", request.url));
    res.cookies.delete(NAMA_COOKIE);
    return res;
}
