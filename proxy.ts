// Pemeriksaan awal sebelum halaman dirender: area tiap peran hanya bisa dibuka oleh peran itu,
// dan alamat utama atau halaman masuk langsung diarahkan ke beranda peran yang sedang masuk.
import { NextResponse, type NextRequest } from "next/server";
import { BERANDA, NAMA_COOKIE, bacaToken, type Peran } from "@/lib/auth/token";

export function proxy(request: NextRequest) {
    const sesi = bacaToken(request.cookies.get(NAMA_COOKIE)?.value, process.env.SESSION_SECRET ?? "");
    const ke = (path: string) => NextResponse.redirect(new URL(path, request.url));
    const path = request.nextUrl.pathname;
    if (path === "/" || path === "/masuk") return sesi ? ke(BERANDA[sesi.peran]) : path === "/" ? ke("/masuk") : NextResponse.next();
    if (!sesi) return ke("/masuk");
    if (sesi.peran !== (path.split("/")[1] as Peran)) return ke(BERANDA[sesi.peran]);
    return NextResponse.next();
}

export const config = {
    matcher: ["/", "/masuk", "/perusahaan/:path*", "/pelanggan/:path*", "/pengemudi/:path*"],
};
