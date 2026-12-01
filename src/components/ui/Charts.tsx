import React from 'react';
import { formatINR } from './DesignSystem';

/* ---------- Mini Sparkline Chart ---------- */
export const Sparkline: React.FC<{
  data: number[];
  positive?: boolean;
  width?: number;
  height?: number;
  className?: string;
}> = ({
  data,
  positive = true,
  width = 110,
  height = 36,
  className = '',
}) => {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pad = 3;

  const points = data
    .map((val, idx) => {
      const x = pad + (idx / (data.length - 1)) * (width - pad * 2);
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const stroke = positive ? '#078A84' : '#DC2626';
  const fill = positive ? 'rgba(7, 138, 132, 0.10)' : 'rgba(220, 38, 38, 0.08)';
  const areaPoints = `${pad},${height - pad} ${points} ${width - pad},${height - pad}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`overflow-visible ${className}`}
      width={width}
      height={height}
      aria-hidden="true"
    >
      <polygon points={areaPoints} fill={fill} />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};

/* ---------- Interactive Area / Line Chart ---------- */
export const AreaTrendChart: React.FC<{
  data: number[];
  labels?: string[];
  positive?: boolean;
  height?: number;
  valuePrefix?: string;
  subtitle?: string;
}> = ({
  data,
  labels,
  positive = true,
  height = 210,
  valuePrefix = '₹',
  subtitle,
}) => {
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null);

  if (!data || data.length < 2) return null;

  const w = 620;
  const h = height;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 28;

  const rawMin = Math.min(...data);
  const rawMax = Math.max(...data);
  const paddingRange = (rawMax - rawMin) * 0.15 || rawMin * 0.02 || 1;
  const min = rawMin - paddingRange;
  const max = rawMax + paddingRange;
  const range = max - min || 1;

  const getX = (idx: number) =>
    padLeft + (idx / (data.length - 1)) * (w - padLeft - padRight);
  const getY = (val: number) =>
    padTop + (1 - (val - min) / range) * (h - padTop - padBottom);

  const linePts = data.map((v, i) => `${getX(i).toFixed(1)},${getY(v).toFixed(1)}`).join(' ');
  const areaPts = `${getX(0).toFixed(1)},${h - padBottom} ${linePts} ${getX(data.length - 1).toFixed(1)},${h - padBottom}`;

  const stroke = positive ? '#078A84' : '#DC2626';
  const fillId = `grad-${positive ? 'pos' : 'neg'}-${data.length}`;

  const gridValues = [max, (max + min) / 2, min];
  const activeIdx = hoverIdx !== null ? hoverIdx : data.length - 1;
  const activeVal = data[activeIdx];

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs text-[#667085] mb-2">
        <span>{subtitle || 'Illustrative historical trajectory'}</span>
        <span className="font-semibold text-[#111827] tabular-nums">
          {labels?.[activeIdx] ? `${labels[activeIdx]}: ` : 'Selected: '}
          {valuePrefix}
          {activeVal.toLocaleString('en-IN', {
            minimumFractionDigits: activeVal < 500 ? 2 : 0,
            maximumFractionDigits: 2,
          })}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={positive ? '#078A84' : '#DC2626'}
              stopOpacity="0.18"
            />
            <stop
              offset="100%"
              stopColor={positive ? '#078A84' : '#DC2626'}
              stopOpacity="0.01"
            />
          </linearGradient>
        </defs>

        {gridValues.map((gv, gi) => {
          const y = getY(gv);
          return (
            <g key={gi}>
              <line
                x1={padLeft}
                x2={w - padRight}
                y1={y}
                y2={y}
                stroke="#E6ECEB"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#667085"
              >
                {gv >= 10000
                  ? `${(gv / 1000).toFixed(1)}k`
                  : gv.toFixed(gv < 200 ? 1 : 0)}
              </text>
            </g>
          );
        })}

        <polygon points={areaPts} fill={`url(#${fillId})`} />
        <polyline
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePts}
        />

        {/* Active Hover Marker */}
        <line
          x1={getX(activeIdx)}
          x2={getX(activeIdx)}
          y1={padTop}
          y2={h - padBottom}
          stroke="#CBD5E1"
          strokeDasharray="2 2"
        />
        <circle
          cx={getX(activeIdx)}
          cy={getY(activeVal)}
          r="4.5"
          fill={stroke}
          stroke="#FFFFFF"
          strokeWidth="2"
        />

        {/* Axis start / middle / end labels */}
        {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((idx) => (
          <text
            key={idx}
            x={getX(idx)}
            y={h - 8}
            textAnchor={idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle'}
            fontSize="10"
            fill="#667085"
          >
            {labels?.[idx] ?? `Pt ${idx + 1}`}
          </text>
        ))}

        {/* Invisible interactive hover columns */}
        {data.map((_, idx) => {
          const colW = (w - padLeft - padRight) / data.length;
          return (
            <rect
              key={idx}
              x={getX(idx) - colW / 2}
              y={padTop}
              width={colW}
              height={h - padTop - padBottom}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          );
        })}
      </svg>
    </div>
  );
};

/* ---------- SIP Projection Dual Comparison Chart ---------- */
export const SipProjectionChart: React.FC<{
  yearlyData: { year: number; invested: number; totalValue: number }[];
}> = ({ yearlyData }) => {
  if (!yearlyData.length) return null;
  const maxVal = Math.max(...yearlyData.map((d) => d.totalValue), 1);

  // Sample up to 10 bars cleanly so mobile & desktop stay super legible
  const step = Math.max(1, Math.ceil(yearlyData.length / 10));
  const sampled = yearlyData.filter(
    (_, idx) => idx % step === 0 || idx === yearlyData.length - 1
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#364152] font-medium">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#CBD5E1] inline-block" />
            Principal invested
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#056C69] font-semibold">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#078A84] inline-block" />
            Compounded growth
          </span>
        </div>
        <span className="text-[#667085]">Illustrative monthly compounding</span>
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 items-end h-48 pt-6 pb-2 px-2 bg-[#F7FAF9] rounded-xl border border-[#E6ECEB]">
        {sampled.map((item) => {
          const totalPct = Math.max(6, (item.totalValue / maxVal) * 100);
          const invRatio = Math.min(100, (item.invested / Math.max(item.totalValue, 1)) * 100);

          return (
            <div
              key={item.year}
              className="flex flex-col items-center justify-end h-full group"
              title={`Year ${item.year}: Invested ${formatINR(item.invested)} → Projected ${formatINR(item.totalValue)}`}
            >
              <div className="w-full max-w-[28px] h-full flex items-end justify-center">
                <div
                  className="w-full rounded-t-md overflow-hidden flex flex-col justify-end transition-all duration-300 bg-[#078A84]"
                  style={{ height: `${totalPct}%` }}
                >
                  <div
                    className="w-full bg-[#CBD5E1] transition-all duration-300"
                    style={{ height: `${invRatio}%` }}
                  />
                </div>
              </div>
              <span className="text-[10px] font-semibold text-[#667085] mt-1.5 tabular-nums">
                Y{item.year}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- Horizontal Stacked Allocation Bar (Brand Book Section 12: preferred over decorative donuts) ---------- */
export const AllocationBreakdownBar: React.FC<{
  segments: { label: string; amount: number; color: string }[];
}> = ({ segments }) => {
  const total = segments.reduce((sum, s) => sum + s.amount, 0);
  if (total <= 0) return null;

  return (
    <div className="space-y-3">
      <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-[#E6ECEB]">
        {segments.map((seg) => {
          const pct = (seg.amount / total) * 100;
          if (pct <= 0) return null;
          return (
            <div
              key={seg.label}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-300"
              title={`${seg.label}: ${formatINR(seg.amount)} (${pct.toFixed(1)}%)`}
            />
          );
        })}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {segments.map((seg) => {
          const pct = (seg.amount / total) * 100;
          return (
            <div
              key={seg.label}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F7FAF9] border border-[#E6ECEB] text-xs"
            >
              <span className="flex items-center gap-2 font-medium text-[#364152]">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                {seg.label}
              </span>
              <span className="font-bold text-[#111827] tabular-nums">
                {pct.toFixed(1)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
