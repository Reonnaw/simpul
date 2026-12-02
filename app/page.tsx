import { redirect } from "next/navigation";

// proxy.ts sudah mengarahkan pengguna yang masuk ke berandanya; sisanya ke halaman masuk
export default function Awal() {
    redirect("/masuk");
}
