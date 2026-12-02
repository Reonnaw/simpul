import Jaga from "@/components/Jaga";

export default function AreaPerusahaan({ children }: LayoutProps<"/perusahaan">) {
    return <Jaga peran="perusahaan">{children}</Jaga>;
}
