import React from 'react';
import {
  DantzigWolfeProblem,
  DantzigWolfeResult,
  DantzigWolfeStep,
} from '../../solvers/dantzigWolfe';
import { Point2D } from '../../solvers/lpSimplex';

interface DantzigWolfeVisualsProps {
  problem: DantzigWolfeProblem;
  result: DantzigWolfeResult;
  step: DantzigWolfeStep;
}

const PolytopePlot: React.FC<{
  title: string;
  xAxisLabel: string;
  yAxisLabel: string;
  vertices: Point2D[];
  bounds: { maxX: number; maxY: number };
  proposals: { id: string; point: Point2D; weight: number }[];
  currentSolution: Point2D;
  pricingVertex: Point2D;
  reducedProfit: number;
  accentColor: string;
}> = ({
  title,
  xAxisLabel,
  yAxisLabel,
  vertices,
  bounds,
  proposals,
  currentSolution,
  pricingVertex,
  reducedProfit,
  accentColor,
}) => {
  const width = 300;
  const height = 225;
  const pad = { top: 20, right: 20, bottom: 38, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const sx = (x: number) => pad.left + (x / bounds.maxX) * plotW;
  const sy = (y: number) => pad.top + plotH - (y / bounds.maxY) * plotH;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-center justify-between gap-2 mb-2">
        <h5 className="text-sm font-semibold text-slate-900">{title}</h5>
        <span
          className={`font-mono text-[11px] font-semibold tabular-nums ${
            reducedProfit > 1e-4 ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          rc = {reducedProfit.toFixed(2)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label={title}
      >
        {/* Grid */}
        {[0, 0.5, 1].map((t, i) => (
          <g key={i}>
            <line
              x1={sx(t * bounds.maxX)}
              y1={pad.top}
              x2={sx(t * bounds.maxX)}
              y2={height - pad.bottom}
              stroke="#E2E8F0"
            />
            <line
              x1={pad.left}
              y1={sy(t * bounds.maxY)}
              x2={width - pad.right}
              y2={sy(t * bounds.maxY)}
              stroke="#E2E8F0"
            />
            <text
              x={sx(t * bounds.maxX)}
              y={height - pad.bottom + 14}
              textAnchor="middle"
              className="font-mono text-[9px] fill-slate-500"
            >
              {(t * bounds.maxX).toFixed(0)}
            </text>
            <text
              x={pad.left - 6}
              y={sy(t * bounds.maxY) + 3}
              textAnchor="end"
              className="font-mono text-[9px] fill-slate-500"
            >
              {(t * bounds.maxY).toFixed(0)}
            </text>
          </g>
        ))}

        {/* Local polytope */}
        {vertices.length >= 3 && (
          <polygon
            points={vertices
              .map((v) => `${sx(v.x).toFixed(1)},${sy(v.y).toFixed(1)}`)
              .join(' ')}
            fill={accentColor}
            fillOpacity={0.11}
            stroke={accentColor}
            strokeWidth={1.6}
          />
        )}

        {/* Discovered extreme proposals */}
        {proposals.map((prop) => (
          <g key={prop.id}>
            <circle
              cx={sx(prop.point.x)}
              cy={sy(prop.point.y)}
              r={prop.weight > 1e-4 ? 5 : 3.5}
              fill={prop.weight > 1e-4 ? accentColor : '#FFFFFF'}
              stroke={accentColor}
              strokeWidth={1.8}
            />
            <text
              x={sx(prop.point.x) + 7}
              y={sy(prop.point.y) - 5}
              className="font-mono text-[9px] font-semibold fill-slate-700"
            >
              {prop.id}
            </text>
          </g>
        ))}

        {/* Pricing subproblem proposed extreme vertex */}
        <circle
          cx={sx(pricingVertex.x)}
          cy={sy(pricingVertex.y)}
          r={8}
          fill="none"
          stroke="#059669"
          strokeWidth={1.8}
          strokeDasharray="3 2"
        />

        {/* Convex combination current operating point */}
        <circle
          cx={sx(currentSolution.x)}
          cy={sy(currentSolution.y)}
          r={5.5}
          fill="#DC2626"
          stroke="#FFFFFF"
          strokeWidth={2}
        />

        {/* Axis labels */}
        <text
          x={pad.left + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          className="text-[10px] fill-slate-500"
        >
          {xAxisLabel}
        </text>
        <text
          x={12}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${pad.top + plotH / 2})`}
          className="text-[10px] fill-slate-500"
        >
          {yAxisLabel}
        </text>
      </svg>

      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600">
        <span>
          Dışbükey Nokta: ({currentSolution.x.toFixed(1)},{' '}
          {currentSolution.y.toFixed(1)})
        </span>
        <span className="text-emerald-700">
          Öneri: ({pricingVertex.x.toFixed(1)}, {pricingVertex.y.toFixed(1)})
        </span>
      </div>
    </div>
  );
};

export const DantzigWolfeVisuals: React.FC<DantzigWolfeVisualsProps> = ({
  problem,
  result,
  step,
}) => {
  const [p1, p2] = problem.plants;
  const propsA = step.proposals
    .map((p, idx) => ({ ...p, weight: step.weights[idx] ?? 0 }))
    .filter((p) => p.plantIndex === 0);
  const propsB = step.proposals
    .map((p, idx) => ({ ...p, weight: step.weights[idx] ?? 0 }))
    .filter((p) => p.plantIndex === 1);

  return (
    <div className="space-y-4">
      {/* Side-by-side local polytopes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <PolytopePlot
          title={`Alt Problem 1 · ${p1.name}`}
          xAxisLabel={p1.productNames[0]}
          yAxisLabel={p1.productNames[1]}
          vertices={result.polytopeVertices[0]}
          bounds={result.polytopeBounds[0]}
          proposals={propsA}
          currentSolution={step.plantSolutions[0]}
          pricingVertex={step.subproblemBestPoints[0]}
          reducedProfit={step.subproblemReducedProfits[0]}
          accentColor="#1D4ED8"
        />
        <PolytopePlot
          title={`Alt Problem 2 · ${p2.name}`}
          xAxisLabel={p2.productNames[0]}
          yAxisLabel={p2.productNames[1]}
          vertices={result.polytopeVertices[1]}
          bounds={result.polytopeBounds[1]}
          proposals={propsB}
          currentSolution={step.plantSolutions[1]}
          pricingVertex={step.subproblemBestPoints[1]}
          reducedProfit={step.subproblemReducedProfits[1]}
          accentColor="#0284C7"
        />
      </div>

      {/* Block-Angular Matrix Structure Visualization */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h5 className="text-sm font-semibold text-slate-900">
            Blok-Köşegen (Block-Angular) Matris ve Dışbükey Ağırlıklar
          </h5>
          <span className="font-mono text-xs tabular-nums text-blue-700 font-semibold">
            Ortak Kaynak Gölge Fiyatı π = {step.sharedDualPrice.toFixed(2)}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
          {/* Matrix schematic */}
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 font-mono text-xs">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="col-span-2 bg-amber-50 border border-amber-300 rounded px-2 py-2 text-amber-900 font-semibold">
                D₁ · x⁽¹⁾ + D₂ · x⁽²⁾ (Bağlayıcı Kısıt)
              </div>
              <div className="bg-amber-50 border border-amber-300 rounded px-2 py-2 text-amber-900">
                ≤ {problem.sharedBudget}
              </div>

              <div className="bg-blue-50 border border-blue-300 rounded px-2 py-3 text-blue-900 font-semibold">
                Blok A₁ · x⁽¹⁾
              </div>
              <div className="bg-white border border-dashed border-slate-200 rounded px-2 py-3 text-slate-400">
                0
              </div>
              <div className="bg-blue-50/60 border border-blue-200 rounded px-2 py-3 text-blue-800">
                ≤ b₁
              </div>

              <div className="bg-white border border-dashed border-slate-200 rounded px-2 py-3 text-slate-400">
                0
              </div>
              <div className="bg-sky-50 border border-sky-300 rounded px-2 py-3 text-sky-900 font-semibold">
                Blok A₂ · x⁽²⁾
              </div>
              <div className="bg-sky-50/60 border border-sky-200 rounded px-2 py-3 text-sky-800">
                ≤ b₂
              </div>
            </div>
          </div>

          {/* Convex weights readout */}
          <div className="space-y-2 text-xs">
            <div className="text-slate-500 font-medium">
              Aktif Aşırı Nokta Ağırlıkları (∑ λ = 1):
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
              {step.proposals.map((p, idx) => {
                const w = step.weights[idx] ?? 0;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded border ${
                      w > 1e-4
                        ? 'bg-blue-50/60 border-blue-200 text-slate-900'
                        : 'bg-slate-50 border-slate-200/70 text-slate-400'
                    }`}
                  >
                    <span>
                      {p.id} ({p.point.x.toFixed(0)},{p.point.y.toFixed(0)})
                    </span>
                    <span className="font-semibold">λ={w.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
