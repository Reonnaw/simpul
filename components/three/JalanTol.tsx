"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sky } from "@react-three/drei";
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { useGerak, W } from "./Dunia";
import { Mobil, TrukBoks } from "./Mobil";

// Satuan adegan = meter. Truk diam di z = 0 menghadap +z; jalan, marka, dan benda di tepi jalan yang bergeser ke belakang.
const LAJU = 16; // m/detik, sekitar 58 km/jam
const PANJANG = 260;
const AWAL = -40; // ujung jalan di belakang kamera
const LAJUR = 1.8; // jarak tengah lajur dari marka tengah; Indonesia berlajur kiri, jadi truk di x positif
const UBIN = 20; // panjang satu ubin tekstur jalan
const PAGAR = 5.4;
const MATAHARI: [number, number, number] = [-50, 45, 70];
const KABUT = "#cfdbe6";

type Tempuh = React.RefObject<number>;

// Acak berbenih supaya letak pohon sama di setiap kunjungan.
let benih = 7;
const acak = () => ((benih = (benih * 16807) % 2147483647) - 1) / 2147483646;

// Bintik acak per piksel supaya permukaan tidak tampak rata seperti plastik.
function bintik(c: CanvasRenderingContext2D, kuat: number) {
    const { width, height } = c.canvas;
    const img = c.getImageData(0, 0, width, height);
    for (let i = 0; i < img.data.length; i += 4) {
        const d = (acak() - 0.5) * kuat;
        img.data[i] += d;
        img.data[i + 1] += d;
        img.data[i + 2] += d;
    }
    c.putImageData(img, 0, 0);
}

function kanvas(w: number, h: number, isi: (c: CanvasRenderingContext2D) => void, ulang: [number, number]) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    isi(el.getContext("2d")!);
    const t = new THREE.CanvasTexture(el);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...ulang);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

// Satu ubin 11 × 20 m (50 px/m): bahu jalan, dua lajur, marka tepi menerus, dan marka tengah putus-putus 6 m.
function teksturAspal() {
    return kanvas(550, 1000, (c) => {
        const m = (x: number) => 275 + x * 50;
        c.fillStyle = "#4a4c4f";
        c.fillRect(0, 0, 550, 1000);
        c.fillStyle = "#56585a";
        c.fillRect(0, 0, m(-3.6), 1000);
        c.fillRect(m(3.6), 0, 550, 1000);
        c.fillStyle = "rgba(20, 20, 22, 0.18)"; // jejak ban yang lebih gelap di tiap lajur
        for (const x of [-LAJUR - 0.9, -LAJUR + 0.9, LAJUR - 0.9, LAJUR + 0.9]) c.fillRect(m(x) - 18, 0, 36, 1000);
        bintik(c, 26);
        c.fillStyle = "#e9e7e1";
        c.fillRect(m(-3.6) - 4, 0, 8, 1000);
        c.fillRect(m(3.6) - 4, 0, 8, 1000);
        c.fillRect(m(0) - 4, 0, 8, 300);
    }, [1, PANJANG / UBIN]);
}

function teksturRumput() {
    return kanvas(256, 256, (c) => {
        c.fillStyle = "#667c43";
        c.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 60; i++) { // petak rumput kering dan rimbun supaya tidak rata seperti karpet
            c.fillStyle = acak() < 0.5 ? "rgba(140, 132, 78, 0.18)" : "rgba(52, 78, 36, 0.22)";
            c.beginPath();
            c.ellipse(acak() * 256, acak() * 256, 8 + acak() * 30, 6 + acak() * 22, acak() * Math.PI, 0, Math.PI * 2);
            c.fill();
        }
        bintik(c, 34);
    }, [24, PANJANG / UBIN]);
}

// Kelompok benda yang berulang setiap `ulang` meter; digeser mundur sejauh sisa jarak tempuh.
function Gulir({ tempuhRef, ulang, children }: { tempuhRef: Tempuh; ulang: number; children: React.ReactNode }) {
    const ref = useRef<THREE.Group>(null);
    useFrame(() => {
        if (ref.current) ref.current.position.z = -(tempuhRef.current % ulang);
    });
    return <group ref={ref}>{children}</group>;
}

const deret = (jarak: number) => Array.from({ length: Math.ceil((PANJANG - AWAL) / jarak) + 1 }, (_, i) => AWAL + i * jarak);

function Jalan({ tempuhRef }: { tempuhRef: Tempuh }) {
    const peta = useMemo(() => ({ aspal: teksturAspal(), rumput: teksturRumput() }), []);
    const aspal = useRef<THREE.MeshStandardMaterial>(null);
    const rumput = useRef<THREE.MeshStandardMaterial>(null);
    useFrame(() => {
        for (const bahan of [aspal.current, rumput.current]) bahan?.map?.offset.setY(-tempuhRef.current / UBIN);
    });
    const tengah = AWAL + PANJANG / 2;
    return (
        <>
            <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, tengah]} receiveShadow>
                <planeGeometry args={[11, PANJANG]} />
                <meshStandardMaterial ref={aspal} map={peta.aspal} roughness={0.95} />
            </mesh>
            <mesh rotation-x={-Math.PI / 2} position={[0, 0, tengah]} receiveShadow>
                <planeGeometry args={[PANJANG * 1.2, PANJANG]} />
                <meshStandardMaterial ref={rumput} map={peta.rumput} roughness={1} />
            </mesh>
        </>
    );
}

// Pagar pengaman baja: rel menerus (tidak perlu digeser) dan tiang setiap 4 m.
function Pagar({ tempuhRef }: { tempuhRef: Tempuh }) {
    const tiang = useMemo(() => new THREE.BoxGeometry(0.12, 0.8, 0.12), []);
    const baja = <meshStandardMaterial color="#b9bdc2" metalness={0.7} roughness={0.35} />;
    return (
        <>
            {[-PAGAR, PAGAR].map((x) => (
                <mesh key={x} position={[x, 0.62, AWAL + PANJANG / 2]} castShadow>
                    <boxGeometry args={[0.06, 0.32, PANJANG]} />
                    {baja}
                </mesh>
            ))}
            <Gulir tempuhRef={tempuhRef} ulang={4}>
                {deret(4).flatMap((z) => [-PAGAR - 0.08, PAGAR + 0.08].map((x) => (
                    <mesh key={`${x}${z}`} geometry={tiang} position={[x, 0.4, z]}>{baja}</mesh>
                )))}
            </Gulir>
        </>
    );
}

function LampuJalan({ sisi }: { sisi: 1 | -1 }) {
    const besi = <meshStandardMaterial color="#8d9196" metalness={0.6} roughness={0.4} />;
    return (
        <group position-x={sisi * 6.4}>
            <mesh position-y={4.5} castShadow><cylinderGeometry args={[0.07, 0.11, 9, 10]} />{besi}</mesh>
            <mesh position={[-sisi * 1, 8.9, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.05, 0.05, 2, 8]} />{besi}</mesh>
            <mesh position={[-sisi * 1.9, 8.82, 0]}><boxGeometry args={[0.6, 0.12, 0.28]} />{besi}</mesh>
        </group>
    );
}

// Pola pohon 120 m dengan posisi acak tetap, diulang sepanjang jalan. Tajuk = beberapa gumpal daun.
const DAUN = ["#3d5c2c", "#46682f", "#52733a", "#3a5530"];
const POHON = (() => {
    const pola = Array.from({ length: 18 }, () => ({
        x: (acak() < 0.5 ? -1 : 1) * (9 + acak() * 28), z: acak() * 120, t: 4 + acak() * 5, warna: DAUN[Math.floor(acak() * DAUN.length)],
        gumpal: Array.from({ length: 4 }, () => [(acak() - 0.5) * 1.1, acak() * 0.7, (acak() - 0.5) * 1.1, 0.55 + acak() * 0.35]),
    }));
    return deret(120).flatMap((z0) => pola.map((p) => ({ ...p, z: z0 + p.z })));
})();

// Bola yang permukaannya diacak supaya gumpal daun tidak tampak bulat sempurna.
function geometriDaun() {
    const g = mergeVertices(new THREE.IcosahedronGeometry(1, 3));
    const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        v.multiplyScalar(1 + Math.sin(v.x * 7.1) * Math.sin(v.y * 6.3) * Math.sin(v.z * 8.7) * 0.18);
        p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
}

function Pepohonan({ tempuhRef }: { tempuhRef: Tempuh }) {
    const geo = useMemo(() => ({ batang: new THREE.CylinderGeometry(0.12, 0.22, 1, 8), daun: geometriDaun() }), []);
    return (
        <Gulir tempuhRef={tempuhRef} ulang={120}>
            {POHON.map(({ x, z, t, warna, gumpal }) => (
                <group key={`${x}${z}`} position={[x, 0, z]} scale={t}>
                    <mesh geometry={geo.batang} scale-y={0.6} position-y={0.3} castShadow>
                        <meshStandardMaterial color="#4f3d2f" roughness={1} />
                    </mesh>
                    {gumpal.map(([gx, gy, gz, r], i) => (
                        <mesh key={i} geometry={geo.daun} position={[gx * 0.5, 0.75 + gy * 0.4, gz * 0.5]} scale={r * 0.45} castShadow>
                            <meshStandardMaterial color={warna} roughness={0.95} />
                        </mesh>
                    ))}
                </group>
            ))}
        </Gulir>
    );
}

// Perbukitan jauh yang memudar ke kabut memberi kedalaman di cakrawala.
const BUKIT: [number, number, number, number][] = [[-120, 300, 90, 22], [-30, 340, 110, 30], [70, 310, 80, 18], [150, 330, 100, 26]];
function Perbukitan() {
    return BUKIT.map(([x, z, lebar, tinggi]) => (
        <mesh key={x} position={[x, 0, z]} scale={[lebar, tinggi, 40]}>
            <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#5b7350" roughness={1} />
        </mesh>
    ));
}

// Mobil dari arah berlawanan di lajur kanan, muncul lagi dari kejauhan setelah lewat.
function MobilLawan({ tempuhRef, warna, jeda }: { tempuhRef: Tempuh; warna: string; jeda: number }) {
    const ref = useRef<THREE.Group>(null);
    const siklus = PANJANG - AWAL + 80;
    useFrame(() => {
        if (ref.current) ref.current.position.z = PANJANG - ((tempuhRef.current * 2.2 + jeda) % siklus);
    });
    return <group ref={ref} position-x={-LAJUR} rotation-y={Math.PI}><Mobil warna={warna} /></group>;
}

function Truk({ gerak }: { gerak: boolean }) {
    const ref = useRef<THREE.Group>(null);
    useFrame(({ clock }) => {
        if (ref.current && gerak) ref.current.position.y = Math.sin(clock.elapsedTime * 11) * 0.012; // getaran suspensi
    });
    return <group ref={ref} position-x={LAJUR}><TrukBoks warna={W.aksen} /></group>;
}

// Kamera mengikuti truk dari belakang kanan dan bergeser sedikit mengikuti kursor.
function Kamera({ gerak }: { gerak: boolean }) {
    const fokus = useMemo(() => new THREE.Vector3(LAJUR - 1, 2.6, 12), []);
    useFrame(({ camera, pointer }, dt) => {
        const px = gerak ? pointer.x : 0, py = gerak ? pointer.y : 0;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, -1.8 + px * 3, 3, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 3.8 + py * 1.5, 3, dt);
        camera.lookAt(fokus);
    });
    return null;
}

function Tempuhan({ tempuhRef, gerak }: { tempuhRef: Tempuh; gerak: boolean }) {
    useFrame((_, dt) => {
        if (gerak) tempuhRef.current += LAJU * Math.min(dt, 0.1); // dibatasi supaya tidak meloncat setelah tab kembali aktif
    });
    return null;
}

export default function JalanTol() {
    const gerak = useGerak();
    const tempuhRef = useRef(37); // mulai di tengah pola supaya bingkai pertama sudah ramai
    return (
        <div className="h-64 w-full overflow-hidden rounded-xl ring-1 ring-white/20 xl:h-72">
            <Canvas shadows dpr={[1, 2]} camera={{ position: [-1.8, 3.8, -12], fov: 40, far: 800 }}
                aria-label="Truk Simpul melaju di jalan antarkota. Gerakkan kursor untuk mengubah sudut pandang.">
                <fog attach="fog" args={[KABUT, 50, 420]} />
                <Sky distance={500} sunPosition={MATAHARI} turbidity={3} rayleigh={2.2} mieCoefficient={0.004} mieDirectionalG={0.8} />
                <hemisphereLight args={["#d6e4f5", "#55633f", 1.2]} />
                <directionalLight position={MATAHARI} intensity={2.6} color="#fff4e2" castShadow
                    shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.04}
                    shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
                <Tempuhan tempuhRef={tempuhRef} gerak={gerak} />
                <Kamera gerak={gerak} />
                <Jalan tempuhRef={tempuhRef} />
                <Pagar tempuhRef={tempuhRef} />
                <Gulir tempuhRef={tempuhRef} ulang={50}>
                    {deret(50).map((z) => (
                        <group key={z} position-z={z}>
                            <LampuJalan sisi={1} />
                            <group position-z={25}><LampuJalan sisi={-1} /></group>
                        </group>
                    ))}
                </Gulir>
                <Pepohonan tempuhRef={tempuhRef} />
                <Perbukitan />
                <MobilLawan tempuhRef={tempuhRef} warna="#e8e6e1" jeda={0} />
                <MobilLawan tempuhRef={tempuhRef} warna="#2b2e33" jeda={190} />
                <Truk gerak={gerak} />
            </Canvas>
        </div>
    );
}
