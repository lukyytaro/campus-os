"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/** Baca class "dark" di <html> agar warna chart mengikuti tema. */
function useIsDark(): boolean {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const update = () => setDark(el.classList.contains("dark"));
    update();
    const observer = new MutationObserver(update);
    observer.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

function chartColors(dark: boolean) {
  return {
    grid: dark ? "#293038" : "#e9eef4",
    tick: dark ? "#8793a1" : "#7d8b9b",
    tooltipBg: dark ? "#1a1f26" : "#ffffff",
    tooltipBorder: dark ? "#3d4751" : "#cbd3dc",
    tooltipText: dark ? "#e4eaf1" : "#141c24",
    // Warna aksen garis/batang: primary biru konsep di mode terang,
    // primary terang di mode gelap.
    accent: dark ? "#9fc9f9" : "#1e66b8",
    // Tertiary (ungu) untuk kolom hari ini, dim untuk kolom nol —
    // mengikuti week-bars konsep.
    tertiary: dark ? "#cea7f1" : "#6f33a3",
    dim: dark ? "#293038" : "#d9e1ea",
  };
}

const TOOLTIP_STYLE = (c: ReturnType<typeof chartColors>) => ({
  backgroundColor: c.tooltipBg,
  border: `1px solid ${c.tooltipBorder}`,
  borderRadius: 16,
  fontSize: 13,
  color: c.tooltipText,
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
});

/* ------------------------------------------------------------------ */
/* WaveBar & WeekBars — komponen target belajar persis konsep          */
/* ------------------------------------------------------------------ */

/** Bilah progres berombak konsep (tinggi 12px, gelombang primary). */
export function WaveBar({ pct }: { pct: number }) {
  return (
    <div className="m3-wavebar">
      <div
        className="m3-wave-fill"
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      >
        <svg viewBox="0 0 220 12" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0 6 Q 13.75 0, 27.5 6 T 55 6 T 82.5 6 T 110 6 T 137.5 6 T 165 6 T 192.5 6 T 220 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}

const WEEK_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/** Kolom jam belajar 7 hari konsep (tinggi 74px, hari ini tertiary). */
export function WeekBars({
  hours,
  todayIdx,
}: {
  hours: number[];
  todayIdx: number;
}) {
  const max = 2.5;
  return (
    <div className="m3-week-bars">
      {hours.map((h, i) => {
        const pct = Math.max((h / max) * 100, 6);
        return (
          <div key={i} className="wb">
            <div
              className={`bar animate-grow-bar${h === 0 ? " dim" : ""}${
                i === todayIdx ? " today" : ""
              }`}
              style={{ height: `${pct}%`, animationDelay: `${200 + i * 70}ms` }}
            />
            <small>{WEEK_LABELS[i]}</small>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Perkembangan IP per semester (garis)                                */
/* ------------------------------------------------------------------ */

export function GpaLineChart({
  data,
}: {
  data: { semester: number; ip: number }[];
}) {
  const dark = useIsDark();
  const c = chartColors(dark);
  const rows = data.map((d) => ({ name: `Sem ${d.semester}`, ip: d.ip }));
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke={c.grid} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: c.tick, fontSize: 12 }}
            axisLine={{ stroke: c.grid }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 4]}
            ticks={[0, 1, 2, 3, 4]}
            tick={{ fill: c.tick, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE(c)}
            formatter={(value) => [
              Number(value).toLocaleString("id-ID", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }),
              "IP",
            ]}
          />
          <Line
            type="monotone"
            dataKey="ip"
            stroke={c.accent}
            strokeWidth={2.5}
            dot={{ r: 4, fill: c.accent, strokeWidth: 0 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Jam belajar per minggu (batang)                                     */
/* ------------------------------------------------------------------ */

export function WeeklyStudyBarChart({
  data,
}: {
  data: { week: string; hours: number }[];
}) {
  const dark = useIsDark();
  const c = chartColors(dark);
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke={c.grid} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="week"
            tick={{ fill: c.tick, fontSize: 12 }}
            axisLine={{ stroke: c.grid }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: c.tick, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v}j`}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE(c)}
            formatter={(value) => [
              `${Number(value).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jam`,
              "Belajar",
            ]}
          />
          <Bar dataKey="hours" radius={[8, 8, 4, 4]} maxBarSize={30}>
            {data.map((d, i) => (
              <Cell
                key={d.week}
                fill={
                  d.hours === 0
                    ? c.dim
                    : i === data.length - 1
                      ? c.tertiary
                      : c.accent
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Progres tugas (donat)                                               */
/* ------------------------------------------------------------------ */

const DONUT_COLORS = {
  light: {
    selesai: "#1e66b8",
    proses: "#6f33a3",
    belum: "#d9e1ea",
  },
  dark: {
    selesai: "#9fc9f9",
    proses: "#cea7f1",
    belum: "#293038",
  },
};

export function TaskDonutChart({
  data,
}: {
  data: { status: "selesai" | "proses" | "belum"; count: number }[];
}) {
  const dark = useIsDark();
  const c = chartColors(dark);
  const fills = dark ? DONUT_COLORS.dark : DONUT_COLORS.light;
  const rows = data
    .filter((d) => d.count > 0)
    .map((d) => ({
      name:
        d.status === "selesai"
          ? "Selesai"
          : d.status === "proses"
            ? "Dikerjakan"
            : "Belum dikerjakan",
      value: d.count,
      fill: fills[d.status],
    }));
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  if (total === 0) return null;
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
      <div className="h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip contentStyle={TOOLTIP_STYLE(c)} />
            <Pie
              data={rows}
              dataKey="value"
              nameKey="name"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={2}
              strokeWidth={0}
            >
              {rows.map((row) => (
                <Cell key={row.name} fill={row.fill} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-2">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center justify-between gap-4 text-sm">
            <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: row.fill }}
                aria-hidden="true"
              />
              {row.name}
            </span>
            <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-50">
              {row.value} tugas
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
