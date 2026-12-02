import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
    title: { default: "Simpul · SIM-LOG", template: "%s · Simpul" },
    description: "Sistem informasi manajemen logistik dan rantai pasok di atas MySQL dan MongoDB.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="id" className={`${geist.variable} ${geistMono.variable}`}>
            <body className="min-h-screen font-sans text-[15px] antialiased lg:flex">
                <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-aksen focus:px-3 focus:py-2 focus:text-white">
                    Langsung ke isi
                </a>
                <Nav />
                <main id="isi" className="mx-auto w-full max-w-7xl min-w-0 space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
            </body>
        </html>
    );
}
