import Jaga from "@/components/Jaga";

export default function AreaPelanggan({ children }: LayoutProps<"/pelanggan">) {
    return <Jaga peran="pelanggan">{children}</Jaga>;
}
