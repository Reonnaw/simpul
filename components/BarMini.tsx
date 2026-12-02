"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const rupiah = (v: unknown) => "Rp" + Number(v).toLocaleString("id-ID");

export default function BarMini({ data, x, y }: { data: Record<string, unknown>[]; x: string; y: string }) {
    return (
        <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ left: 8, right: 8 }}>
                    <CartesianGrid vertical={false} stroke="#e1e4e9" />
                    <XAxis dataKey={x} stroke="#59606c" fontSize={12} tickLine={false} />
                    <YAxis stroke="#59606c" fontSize={12} tickLine={false} axisLine={false}
                        tickFormatter={(v) => (Number(v) / 1e6).toLocaleString("id-ID") + " jt"} />
                    <Tooltip
                        cursor={{ fill: "#eff1f4" }}
                        contentStyle={{ background: "#ffffff", border: "1px solid #e1e4e9", borderRadius: 8, color: "#15171c" }}
                        formatter={rupiah}
                    />
                    <Bar dataKey={y} fill="#2453c7" radius={[4, 4, 0, 0]} maxBarSize={56} isAnimationActive={false} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
