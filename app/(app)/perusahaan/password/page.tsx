import type { Metadata } from "next";
import { Suspense } from "react";
import FormGantiPassword from "@/components/FormGantiPassword";
import Memuat from "@/components/Memuat";

export const metadata: Metadata = { title: "Ganti password" };

export default function GantiPassword(props: PageProps<"/perusahaan/password">) {
    return <Suspense fallback={<Memuat apa="halaman" />}><FormGantiPassword searchParams={props.searchParams} /></Suspense>;
}
