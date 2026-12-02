"use client";
import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as Kontrol } from "three-stdlib";

// three.js tidak bisa membaca variabel CSS, jadi palet dari globals.css disalin di sini.
export const W = {
    bg: "#f6f7f9", surface: "#ffffff", raised: "#eff1f4", line: "#e1e4e9", ink: "#15171c", muted: "#59606c",
    aksen: "#2453c7", aksenTua: "#1b4099", info: "#0d6680", ok: "#1b7a3a", warn: "#9a5b06", bad: "#c02f0c",
};

// animasi dimatikan untuk pengguna yang memilih "kurangi gerakan" di sistem operasinya
export function useGerak() {
    const [gerak] = useState(() => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return gerak;
}

// Jarak kamera disesuaikan dengan rasio layar supaya dunia selebar `lebar` masuk ke bingkai.
// Di layar sempit mundurnya dibatasi 1,6×, sisanya bisa digeser atau dicubit.
function Bingkai({ lebar, pusat, kontrol }: { lebar: number; pusat: THREE.Vector3; kontrol: React.RefObject<Kontrol | null> }) {
    const { camera, size } = useThree();
    const arah = useRef(camera.position.clone().sub(pusat));
    useLayoutEffect(() => {
        const fov = "fov" in camera ? (camera.fov as number) : 40;
        const perlu = lebar / 2 / (Math.tan((fov * Math.PI) / 360) * (size.width / size.height));
        const awal = arah.current.length();
        camera.position.copy(arah.current).setLength(Math.min(Math.max(awal, perlu), awal * 1.6)).add(pusat);
        kontrol.current?.update();
        kontrol.current?.saveState();
    }, [camera, size.width, size.height, lebar, pusat, kontrol]);
    return null;
}

// drei <Html> memilih wadahnya dari `events.connected || gl.domElement.parentNode`, dan nilai itu berganti
// saat R3F menyambungkan event. Label yang sudah terpasang lalu kehilangan isinya (dulu: label Surabaya hilang).
// Dengan `portal` ke div milik Panggung, wadahnya tetap sejak render pertama.
const Wadah = createContext<React.RefObject<HTMLDivElement | null> | null>(null);

export function Label({ children, ...props }: React.ComponentProps<typeof Html>) {
    const wadah = useContext(Wadah) as React.RefObject<HTMLElement> | null;
    return <Html portal={wadah ?? undefined} center zIndexRange={[10, 0]} className="pointer-events-none" {...props}>{children}</Html>;
}

type Props = {
    kamera: [number, number, number];
    fov?: number;
    lebar: number;
    tinggi?: string;
    maxPolar?: number;
    pusat?: [number, number, number];
    petunjuk?: string;
    label: string;
    kabut?: [string, number, number];
    cahaya?: boolean; // false = scene memasang lampunya sendiri
    bayangan?: boolean;
    hud?: React.ReactNode; // lapisan HTML di atas kanvas
    children: React.ReactNode;
};

export function Panggung({ kamera, fov = 35, lebar, tinggi = "h-[420px] sm:h-[520px]", maxPolar = Math.PI / 2.3, pusat = [0, 0, 0], petunjuk, label,
    kabut = [W.bg, 40, 90], cahaya = true, bayangan = false, hud, children }: Props) {
    const kontrol = useRef<Kontrol>(null);
    const wadah = useRef<HTMLDivElement>(null);
    const [target] = useState(() => new THREE.Vector3(...pusat));
    return (
        <div ref={wadah} className={`relative overflow-hidden rounded-kotak border border-line bg-bg ${tinggi}`}>
            <Canvas camera={{ position: kamera, fov }} dpr={[1, 2]} shadows={bayangan} aria-label={label}>
                <color attach="background" args={[W.bg]} />
                <fog attach="fog" args={kabut} />
                {cahaya && <hemisphereLight args={["#ffffff", "#c9ced6", 1.3]} />}
                {cahaya && <directionalLight position={[8, 14, 6]} intensity={1.6} color="#ffffff" />}
                <Bingkai lebar={lebar} pusat={target} kontrol={kontrol} />
                <Wadah value={wadah}>{children}</Wadah>
                <OrbitControls ref={kontrol} makeDefault enableDamping target={target} maxPolarAngle={maxPolar} minDistance={4} maxDistance={70} />
            </Canvas>
            {hud}
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-end gap-2 sm:justify-between">
                <p className="hidden rounded-md bg-surface/90 px-2 py-1 text-xs text-muted sm:block">{petunjuk ?? "Seret untuk memutar, gulir atau cubit untuk zoom"}</p>
                <button onClick={() => kontrol.current?.reset()}
                    className="pointer-events-auto min-h-10 rounded-md border border-line bg-surface px-3 text-xs font-medium shadow-kotak hover:border-aksen">
                    Reset kamera
                </button>
            </div>
        </div>
    );
}

