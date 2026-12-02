import Jaga from "@/components/Jaga";

export default function AreaPengemudi({ children }: LayoutProps<"/pengemudi">) {
    return <Jaga peran="pengemudi">{children}</Jaga>;
}
