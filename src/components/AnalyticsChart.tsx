"use client";

import { useState } from "react";
import { formatInr } from "@/lib/utils";

interface Point {
  date: string;
  orders: number;
  value: number;
}

export function AnalyticsChart({
  data,
  valueLabel = "Spend",
  height = 210,
}: {
  data: Point[];
  valueLabel?: string;
  height?: number;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-sm text-slate-500">
        No chart activity recorded in this period yet.
      </div>
    );
  }

  const width = 640;
  const padX = 28;
  const padY = 20;
  const maxVal = Math.max(10, ...data.map((d) => d.value));

  const points = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y =
      height - padY - (d.value / maxVal) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${
    height - padY
  } L ${points[0].x.toFixed(1)} ${height - padY} Z`;

  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="relative w-full min-w-0">
      {activePoint && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-indigo-50/80 px-3 py-1.5 text-xs text-indigo-900">
          <span className="font-semibold">{activePoint.date}</span>
          <span>
            {valueLabel}: <strong>{formatInr(activePoint.value)}</strong> ·{" "}
            {activePoint.orders} order{activePoint.orders === 1 ? "" : "s"}
          </span>
        </div>
      )}

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-h-[120px] sm:min-h-0"
        >
          <defs>
            <linearGradient id="indsmmAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0066ff" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0066ff" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="indsmmLineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0047c2" />
              <stop offset="55%" stopColor="#0077ff" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const gy = height - padY - frac * (height - padY * 2);
            return (
              <line
                key={frac}
                x1={padX}
                y1={gy}
                x2={width - padX}
                y2={gy}
                stroke="#e2e8f0"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
            );
          })}

          <path d={areaPath} fill="url(#indsmmAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="url(#indsmmLineGrad)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((p, idx) => (
            <g
              key={p.date}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              onClick={() => setHoverIdx((prev) => (prev === idx ? null : idx))}
              className="cursor-pointer"
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={hoverIdx === idx ? 6 : 4}
                fill={hoverIdx === idx ? "#4f46e5" : "#ffffff"}
                stroke="#4f46e5"
                strokeWidth="2.5"
              />
              <rect
                x={p.x - 18}
                y={0}
                width={36}
                height={height}
                fill="transparent"
              />
            </g>
          ))}
        </svg>
      </div>

      <div className="mt-1 flex items-center justify-between gap-1 px-1 sm:px-2 text-[10px] sm:text-[11px] font-medium text-slate-600">
        {(() => {
          const mobileStep = Math.max(1, Math.ceil((data.length - 1) / 4));
          const desktopStep = Math.max(1, Math.ceil((data.length - 1) / 8));
          return data.map((d, i) => {
            const isEdge = i === 0 || i === data.length - 1;
            const showMobile = data.length <= 5 || isEdge || i % mobileStep === 0;
            const showDesktop = data.length <= 10 || isEdge || i % desktopStep === 0;
            if (!showMobile && !showDesktop) return null;
            return (
              <span
                key={d.date}
                className={`whitespace-nowrap ${
                  showMobile ? "inline" : "hidden sm:inline"
                } ${!showDesktop ? "sm:hidden" : ""}`}
              >
                {d.date}
              </span>
            );
          });
        })()}
      </div>
    </div>
  );
}
