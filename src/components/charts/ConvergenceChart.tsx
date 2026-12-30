import React, { useState } from 'react';

export interface ChartSeries {
  id: string;
  label: string;
  color: string;
  dashed?: boolean;
  values: (number | null)[];
}

interface ConvergenceChartProps {
  title: string;
  subtitle?: string;
  xLabel: string;
  yLabel: string;
  xTicks: number[];
  series: ChartSeries[];
  activeStepIndex: number;
  onSelectStep?: (index: number) => void;
  shadeBetweenIds?: [string, string];
  unitSuffix?: string;
}

export const ConvergenceChart: React.FC<ConvergenceChartProps> = ({
  title,
  subtitle,
  xLabel,
  yLabel,
  xTicks,
  series,
  activeStepIndex,
  onSelectStep,
  shadeBetweenIds,
  unitSuffix = '',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const height = 270;
  const pad = { top: 24, right: 24, bottom: 44, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allValidVals = series.flatMap((s) =>
    s.values.filter((v): v is number => v !== null && Number.isFinite(v))
  );

  if (allValidVals.length === 0 || xTicks.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
        Grafik için yeterli veri bulunamadı.
      </div>
    );
  }

  let minVal = Math.min(...allValidVals);
  let maxVal = Math.max(...allValidVals);
  if (Math.abs(maxVal - minVal) < 1e-6) {
    minVal -= 5;
    maxVal += 5;
  } else {
    const margin = (maxVal - minVal) * 0.14;
    minVal -= margin;
    maxVal += margin;
  }

  const n = xTicks.length;
  const getX = (idx: number) =>
    n === 1 ? pad.left + plotW / 2 : pad.left + (idx / (n - 1)) * plotW;
  const getY = (val: number) =>
    pad.top + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

  const yGridCount = 5;
  const yTicks = Array.from({ length: yGridCount }, (_, i) => {
    const t = i / (yGridCount - 1);
    return minVal + t * (maxVal - minVal);
  });

  // Optional shaded band between two series (e.g., UB and LB gap)
  let shadePath = '';
  if (shadeBetweenIds) {
    const sA = series.find((s) => s.id === shadeBetweenIds[0]);
    const sB = series.find((s) => s.id === shadeBetweenIds[1]);
    if (sA && sB) {
      const topPts: string[] = [];
      const botPts: string[] = [];
      for (let i = 0; i <= Math.min(activeStepIndex, n - 1); i++) {
        const va = sA.values[i];
        const vb = sB.values[i];
        if (
          va !== null &&
          vb !== null &&
          Number.isFinite(va) &&
          Number.isFinite(vb)
        ) {
          topPts.push(`${getX(i).toFixed(1)},${getY(va).toFixed(1)}`);
          botPts.unshift(`${getX(i).toFixed(1)},${getY(vb).toFixed(1)}`);
        }
      }
      if (topPts.length >= 2) {
        shadePath = `M ${topPts.join(' L ')} L ${botPts.join(' L ')} Z`;
      }
    }
  }

  const inspectIdx = hoveredIdx !== null ? hoveredIdx : activeStepIndex;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h4 className="text-base font-semibold text-slate-900">{title}</h4>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          {series.map((s) => (
            <div key={s.id} className="flex items-center gap-1.5">
              <span
                className="inline-block w-3.5 h-0.5 rounded-full"
                style={{
                  backgroundColor: s.color,
                  borderTop: s.dashed ? `2px dashed ${s.color}` : undefined,
                  height: s.dashed ? 0 : 2.5,
                }}
              />
              <span className="whitespace-nowrap">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label={title}
        >
          {/* Horizontal grid lines & Y axis labels */}
          {yTicks.map((val, idx) => {
            const y = getY(val);
            return (
              <g key={idx}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {Math.abs(val) >= 1000
                    ? val.toFixed(0)
                    : Math.abs(val) >= 10
                    ? val.toFixed(1)
                    : val.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line
            x1={pad.left}
            y1={pad.top}
            x2={pad.left}
            y2={height - pad.bottom}
            stroke="#94A3B8"
            strokeWidth={1.2}
          />
          <line
            x1={pad.left}
            y1={height - pad.bottom}
            x2={width - pad.right}
            y2={height - pad.bottom}
            stroke="#94A3B8"
            strokeWidth={1.2}
          />

          {/* Shaded gap band */}
          {shadePath && (
            <path d={shadePath} fill="#1D4ED8" fillOpacity={0.08} />
          )}

          {/* Active step vertical guide */}
          {activeStepIndex >= 0 && activeStepIndex < n && (
            <line
              x1={getX(activeStepIndex)}
              y1={pad.top}
              x2={getX(activeStepIndex)}
              y2={height - pad.bottom}
              stroke="#1D4ED8"
              strokeWidth={1.2}
              strokeDasharray="4 4"
              strokeOpacity={0.55}
            />
          )}

          {/* Series lines */}
          {series.map((s) => {
            // Full ghost path for upcoming iterations
            const fullSegments: string[] = [];
            const activeSegments: string[] = [];
            let startedFull = false;
            let startedActive = false;

            for (let i = 0; i < n; i++) {
              const v = s.values[i];
              if (v === null || !Number.isFinite(v)) {
                startedFull = false;
                startedActive = false;
                continue;
              }
              const pt = `${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`;
              fullSegments.push(`${startedFull ? 'L' : 'M'} ${pt}`);
              startedFull = true;
              if (i <= activeStepIndex) {
                activeSegments.push(`${startedActive ? 'L' : 'M'} ${pt}`);
                startedActive = true;
              }
            }

            return (
              <g key={s.id}>
                {fullSegments.length > 0 && (
                  <path
                    d={fullSegments.join(' ')}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={1.5}
                    strokeOpacity={0.22}
                    strokeDasharray={s.dashed ? '5 4' : undefined}
                  />
                )}
                {activeSegments.length > 0 && (
                  <path
                    d={activeSegments.join(' ')}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    strokeDasharray={s.dashed ? '6 4' : undefined}
                  />
                )}
                {s.values.map((v, i) => {
                  if (v === null || !Number.isFinite(v)) return null;
                  const isActive = i === activeStepIndex;
                  const isPast = i <= activeStepIndex;
                  const isHovered = i === hoveredIdx;
                  return (
                    <circle
                      key={i}
                      cx={getX(i)}
                      cy={getY(v)}
                      r={isActive || isHovered ? 5 : isPast ? 3 : 2.5}
                      fill={isActive || isHovered ? s.color : '#FFFFFF'}
                      stroke={s.color}
                      strokeWidth={isActive ? 2.5 : 1.8}
                      fillOpacity={isPast ? 1 : 0.4}
                      strokeOpacity={isPast ? 1 : 0.35}
                      className="cursor-pointer transition-transform"
                      onClick={() => onSelectStep?.(i)}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Interactive hit columns for hover & click */}
          {xTicks.map((tick, i) => {
            const cx = getX(i);
            const colW = n === 1 ? plotW : plotW / (n - 1);
            const showTickLabel =
              n <= 12 || i === 0 || i === n - 1 || i % Math.ceil(n / 10) === 0;
            return (
              <g key={i}>
                {showTickLabel && (
                  <text
                    x={cx}
                    y={height - pad.bottom + 18}
                    textAnchor="middle"
                    className={`font-mono text-[10px] ${
                      i === activeStepIndex
                        ? 'fill-blue-700 font-semibold'
                        : 'fill-slate-500'
                    }`}
                  >
                    {tick}
                  </text>
                )}
                <rect
                  x={cx - colW / 2}
                  y={pad.top}
                  width={Math.max(colW, 12)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => onSelectStep?.(i)}
                />
              </g>
            );
          })}

          {/* Axis titles */}
          <text
            x={pad.left + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            className="fill-slate-500 text-[11px] font-medium"
          >
            {xLabel}
          </text>
          <text
            x={16}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 16 ${pad.top + plotH / 2})`}
            className="fill-slate-500 text-[11px] font-medium"
          >
            {yLabel}
          </text>
        </svg>
      </div>

      {/* Live readout bar for hovered or active iteration */}
      {inspectIdx >= 0 && inspectIdx < n && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium text-slate-600">
            İterasyon {xTicks[inspectIdx]}
            {hoveredIdx !== null && hoveredIdx !== activeStepIndex
              ? ' (Önizleme — atlamak için tıklayın)'
              : ' (Aktif Adım)'}
          </span>
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
            {series.map((s) => {
              const v = s.values[inspectIdx];
              return (
                <span key={s.id} className="text-slate-700">
                  <span style={{ color: s.color }} className="font-semibold">
                    {s.label}:
                  </span>{' '}
                  {v === null || !Number.isFinite(v)
                    ? '—'
                    : `${v.toFixed(2)}${unitSuffix}`}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
