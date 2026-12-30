import React from 'react';
import {
  FeasibleRegion2D,
  LPProblem,
  SimplexStep,
} from '../../solvers/lpSimplex';

interface Simplex2DGraphProps {
  problem: LPProblem;
  region: FeasibleRegion2D;
  steps: SimplexStep[];
  activeStepIndex: number;
}

const LINE_COLORS = ['#0284C7', '#059669', '#D97706', '#7C3AED', '#DC2626', '#475569'];

export const Simplex2DGraph: React.FC<Simplex2DGraphProps> = ({
  problem,
  region,
  steps,
  activeStepIndex,
}) => {
  const width = 560;
  const height = 380;
  const pad = { top: 28, right: 32, bottom: 48, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxX = Math.max(region.bounds.maxX, 4);
  const maxY = Math.max(region.bounds.maxY, 4);

  const sx = (x: number) => pad.left + (x / maxX) * plotW;
  const sy = (y: number) => pad.top + plotH - (y / maxY) * plotH;

  // Clip constraint line a*x + b*y = rhs to viewport [0, maxX] x [0, maxY]
  const clipLine = (a: number, b: number, rhs: number) => {
    const pts: { x: number; y: number }[] = [];
    const addIfValid = (x: number, y: number) => {
      if (x >= -1e-6 && x <= maxX + 1e-6 && y >= -1e-6 && y <= maxY + 1e-6) {
        if (!pts.some((p) => Math.hypot(p.x - x, p.y - y) < 1e-4)) {
          pts.push({ x: Math.max(0, Math.min(maxX, x)), y: Math.max(0, Math.min(maxY, y)) });
        }
      }
    };
    if (Math.abs(b) > 1e-9) {
      addIfValid(0, rhs / b);
      addIfValid(maxX, (rhs - a * maxX) / b);
    }
    if (Math.abs(a) > 1e-9) {
      addIfValid(rhs / a, 0);
      addIfValid((rhs - b * maxY) / a, maxY);
    }
    return pts.length >= 2 ? [pts[0], pts[1]] : null;
  };

  const activeStep = steps[activeStepIndex];
  const currentPt = activeStep
    ? { x: activeStep.primalPoint[0] ?? 0, y: activeStep.primalPoint[1] ?? 0 }
    : null;

  // Iso-objective line passing through currentPt
  const isoLine =
    currentPt && (Math.abs(problem.objective[0]) > 1e-9 || Math.abs(problem.objective[1]) > 1e-9)
      ? clipLine(
          problem.objective[0],
          problem.objective[1],
          problem.objective[0] * currentPt.x + problem.objective[1] * currentPt.y
        )
      : null;

  // Simplex vertex trajectory up to activeStepIndex
  const pathPoints = steps
    .slice(0, activeStepIndex + 1)
    .map((s) => ({ x: s.primalPoint[0] ?? 0, y: s.primalPoint[1] ?? 0 }));

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h4 className="text-base font-semibold text-slate-900">
            Olurlu Bölge Poligonu ve Simpleks Köşe Yolu
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Gölgeli alan olurlu çözümleri, kesikli kırmızı çizgi aktif izo-amaç
            doğrusunu gösterir.
          </p>
        </div>
        {currentPt && activeStep && (
          <div className="font-mono text-xs tabular-nums text-slate-700">
            (x₁, x₂) = ({currentPt.x.toFixed(2)}, {currentPt.y.toFixed(2)}) · Z ={' '}
            <strong className="text-blue-700">
              {activeStep.objectiveValue.toFixed(2)}
            </strong>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label="2B Doğrusal Programlama Olurlu Bölge Grafiği"
      >
        <defs>
          <clipPath id="lp-plot-clip">
            <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* Grid lines */}
        {ticks.map((t, i) => {
          const xVal = t * maxX;
          const yVal = t * maxY;
          return (
            <g key={i}>
              <line
                x1={sx(xVal)}
                y1={pad.top}
                x2={sx(xVal)}
                y2={height - pad.bottom}
                stroke="#E2E8F0"
                strokeWidth={1}
              />
              <line
                x1={pad.left}
                y1={sy(yVal)}
                x2={width - pad.right}
                y2={sy(yVal)}
                stroke="#E2E8F0"
                strokeWidth={1}
              />
              <text
                x={sx(xVal)}
                y={height - pad.bottom + 18}
                textAnchor="middle"
                className="font-mono text-[10px] fill-slate-500"
              >
                {xVal.toFixed(0)}
              </text>
              <text
                x={pad.left - 10}
                y={sy(yVal) + 4}
                textAnchor="end"
                className="font-mono text-[10px] fill-slate-500"
              >
                {yVal.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* Plot content clipped */}
        <g clipPath="url(#lp-plot-clip)">
          {/* Feasible polygon */}
          {region.vertices.length >= 3 && (
            <polygon
              points={region.vertices
                .map((v) => `${sx(v.x).toFixed(1)},${sy(v.y).toFixed(1)}`)
                .join(' ')}
              fill="#1D4ED8"
              fillOpacity={0.12}
              stroke="#1D4ED8"
              strokeWidth={1.5}
            />
          )}

          {/* Constraint lines */}
          {problem.constraints.map((con, idx) => {
            const seg = clipLine(con.coeffs[0] ?? 0, con.coeffs[1] ?? 0, con.rhs);
            if (!seg) return null;
            const color = LINE_COLORS[idx % LINE_COLORS.length];
            return (
              <line
                key={con.id}
                x1={sx(seg[0].x)}
                y1={sy(seg[0].y)}
                x2={sx(seg[1].x)}
                y2={sy(seg[1].y)}
                stroke={color}
                strokeWidth={1.7}
                strokeOpacity={0.85}
              />
            );
          })}

          {/* Iso-objective line */}
          {isoLine && (
            <line
              x1={sx(isoLine[0].x)}
              y1={sy(isoLine[0].y)}
              x2={sx(isoLine[1].x)}
              y2={sy(isoLine[1].y)}
              stroke="#DC2626"
              strokeWidth={2}
              strokeDasharray="6 4"
            />
          )}

          {/* Simplex Path */}
          {pathPoints.length >= 2 && (
            <polyline
              points={pathPoints
                .map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`)
                .join(' ')}
              fill="none"
              stroke="#0F172A"
              strokeWidth={2.5}
            />
          )}
        </g>

        {/* Axes */}
        <line
          x1={pad.left}
          y1={pad.top}
          x2={pad.left}
          y2={height - pad.bottom}
          stroke="#64748B"
          strokeWidth={1.5}
        />
        <line
          x1={pad.left}
          y1={height - pad.bottom}
          x2={width - pad.right}
          y2={height - pad.bottom}
          stroke="#64748B"
          strokeWidth={1.5}
        />

        {/* Feasible corner vertices */}
        {region.vertices.map((v, idx) => (
          <circle
            key={idx}
            cx={sx(v.x)}
            cy={sy(v.y)}
            r={3.5}
            fill="#FFFFFF"
            stroke="#1D4ED8"
            strokeWidth={1.8}
          />
        ))}

        {/* Active Simplex current corner */}
        {currentPt && (
          <g>
            <circle
              cx={sx(currentPt.x)}
              cy={sy(currentPt.y)}
              r={8}
              fill="#1D4ED8"
              fillOpacity={0.2}
            />
            <circle
              cx={sx(currentPt.x)}
              cy={sy(currentPt.y)}
              r={5}
              fill="#DC2626"
              stroke="#FFFFFF"
              strokeWidth={2}
            />
          </g>
        )}

        {/* Axis labels */}
        <text
          x={pad.left + plotW / 2}
          y={height - 10}
          textAnchor="middle"
          className="fill-slate-600 text-xs font-medium"
        >
          {problem.variableNames[0] || 'x₁'}
        </text>
        <text
          x={18}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 18 ${pad.top + plotH / 2})`}
          className="fill-slate-600 text-xs font-medium"
        >
          {problem.variableNames[1] || 'x₂'}
        </text>
      </svg>

      {/* Constraint Legend */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
        {problem.constraints.map((con, idx) => (
          <div key={con.id} className="flex items-center gap-1.5 font-mono">
            <span
              className="w-3 h-0.5 inline-block"
              style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }}
            />
            <span>
              {con.label}: {con.coeffs[0]}x₁ + {con.coeffs[1]}x₂ {con.sign}{' '}
              {con.rhs}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
