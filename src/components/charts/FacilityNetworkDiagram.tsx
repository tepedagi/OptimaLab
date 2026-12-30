import React, { useState } from 'react';
import {
  BendersProblem,
  BendersStep,
} from '../../solvers/bendersDecomposition';

interface FacilityNetworkDiagramProps {
  problem: BendersProblem;
  step: BendersStep;
}

export const FacilityNetworkDiagram: React.FC<FacilityNetworkDiagramProps> = ({
  problem,
  step,
}) => {
  const [hoveredArc, setHoveredArc] = useState<{ i: number; j: number } | null>(
    null
  );

  const { facilities, customers, transportCosts } = problem;
  const m = facilities.length;
  const n = customers.length;

  const width = 640;
  const rowCount = Math.max(m, n);
  const height = Math.max(290, rowCount * 74 + 40);

  const leftX = 148;
  const rightX = width - 148;

  const getFacY = (i: number) =>
    ((i + 1) / (m + 1)) * (height - 40) + 20;
  const getCustY = (j: number) =>
    ((j + 1) / (n + 1)) * (height - 40) + 20;

  const maxFlow = Math.max(
    1,
    ...step.flows.flatMap((row) => row)
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h4 className="text-base font-semibold text-slate-900">
            İnteraktif Tesis-Müşteri Sevkiyat Ağı
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            İterasyon {step.iteration} · Açık tesisler mavi çerçeve ile, aktif
            sevkiyat akışları orantılı ok kalınlığıyla gösterilir.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-600">
          {step.shippingCost !== null
            ? `Sabit: ${step.fixedCost.toFixed(0)} · Taşıma: ${step.shippingCost.toFixed(0)}`
            : 'Yetersiz Kapasite — Olurluluk Kesimi'}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Tesis Müşteri Lojistik Akış Ağı"
        >
          <defs>
            <marker
              id="opt-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#1D4ED8" />
            </marker>
            <marker
              id="opt-arrow-hover"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
            </marker>
          </defs>

          {/* Flow arcs */}
          {facilities.map((_, i) =>
            customers.map((__, j) => {
              const flow = step.flows[i]?.[j] ?? 0;
              const isOpen = step.openFacilities[i] === 1;
              if (!isOpen && flow <= 1e-4) return null;

              const x1 = leftX + 74;
              const y1 = getFacY(i);
              const x2 = rightX - 74;
              const y2 = getCustY(j);
              const mx = (x1 + x2) / 2;
              const isHovered = hoveredArc?.i === i && hoveredArc?.j === j;
              const hasFlow = flow > 1e-3;
              const strokeW = hasFlow
                ? 1.5 + (flow / maxFlow) * 4.5
                : 1;

              return (
                <g
                  key={`${i}-${j}`}
                  onMouseEnter={() => setHoveredArc({ i, j })}
                  onMouseLeave={() => setHoveredArc(null)}
                  className="cursor-pointer"
                >
                  <path
                    d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={
                      isHovered
                        ? '#059669'
                        : hasFlow
                        ? '#1D4ED8'
                        : '#CBD5E1'
                    }
                    strokeWidth={isHovered ? Math.max(strokeW, 3) : strokeW}
                    strokeOpacity={hasFlow ? 0.78 : 0.3}
                    strokeDasharray={hasFlow ? undefined : '3 4'}
                    markerEnd={
                      hasFlow
                        ? isHovered
                          ? 'url(#opt-arrow-hover)'
                          : 'url(#opt-arrow-active)'
                        : undefined
                    }
                  />
                  {hasFlow && (
                    <g
                      transform={`translate(${
                        (x1 * 0.42 + x2 * 0.58)
                      }, ${(y1 * 0.42 + y2 * 0.58)})`}
                    >
                      <rect
                        x={-26}
                        y={-10}
                        width={52}
                        height={19}
                        rx={4}
                        fill="#FFFFFF"
                        stroke={isHovered ? '#059669' : '#BFDBFE'}
                        strokeWidth={1}
                      />
                      <text
                        x={0}
                        y={3}
                        textAnchor="middle"
                        className="font-mono text-[10px] font-semibold fill-slate-800"
                      >
                        {flow.toFixed(0)} br
                      </text>
                    </g>
                  )}
                </g>
              );
            })
          )}

          {/* Facility Nodes (Left) */}
          {facilities.map((fac, i) => {
            const cy = getFacY(i);
            const isOpen = step.openFacilities[i] === 1;
            const shipped = (step.flows[i] ?? []).reduce((s, v) => s + v, 0);
            const utilPct = fac.capacity > 0 ? (shipped / fac.capacity) * 100 : 0;

            return (
              <g key={fac.id} transform={`translate(${leftX - 74}, ${cy - 28})`}>
                <rect
                  width={148}
                  height={56}
                  rx={8}
                  fill={isOpen ? '#EFF6FF' : '#F8FAFC'}
                  stroke={isOpen ? '#1D4ED8' : '#CBD5E1'}
                  strokeWidth={isOpen ? 1.8 : 1}
                />
                <text
                  x={10}
                  y={18}
                  className={`text-[11px] font-semibold ${
                    isOpen ? 'fill-slate-900' : 'fill-slate-400'
                  }`}
                >
                  {fac.name}
                </text>
                <text
                  x={138}
                  y={18}
                  textAnchor="end"
                  className={`font-mono text-[10px] font-semibold ${
                    isOpen ? 'fill-blue-700' : 'fill-slate-400'
                  }`}
                >
                  {isOpen ? 'AÇIK' : 'KAPALI'}
                </text>
                <text
                  x={10}
                  y={34}
                  className="font-mono text-[10px] fill-slate-500"
                >
                  f={fac.fixedCost} · Kap: {shipped.toFixed(0)}/{fac.capacity}
                </text>
                {/* Capacity utilization bar */}
                <rect
                  x={10}
                  y={42}
                  width={128}
                  height={5}
                  rx={2.5}
                  fill="#E2E8F0"
                />
                {isOpen && (
                  <rect
                    x={10}
                    y={42}
                    width={Math.min(128, (utilPct / 100) * 128)}
                    height={5}
                    rx={2.5}
                    fill={utilPct >= 99 ? '#D97706' : '#1D4ED8'}
                  />
                )}
              </g>
            );
          })}

          {/* Customer Nodes (Right) */}
          {customers.map((cust, j) => {
            const cy = getCustY(j);
            const received = facilities.reduce(
              (s, _, i) => s + (step.flows[i]?.[j] ?? 0),
              0
            );
            const satisfied = received >= cust.demand - 1e-3;

            return (
              <g key={cust.id} transform={`translate(${rightX - 74}, ${cy - 24})`}>
                <rect
                  width={148}
                  height={48}
                  rx={8}
                  fill="#FFFFFF"
                  stroke={satisfied ? '#059669' : '#DC2626'}
                  strokeWidth={1.5}
                />
                <text
                  x={10}
                  y={19}
                  className="text-[11px] font-semibold fill-slate-900"
                >
                  {cust.name}
                </text>
                <text
                  x={10}
                  y={36}
                  className="font-mono text-[10px] fill-slate-600"
                >
                  Talep: {cust.demand} · Gelen: {received.toFixed(0)}
                </text>
                <text
                  x={138}
                  y={19}
                  textAnchor="end"
                  className={`font-mono text-[9px] font-semibold ${
                    satisfied ? 'fill-emerald-700' : 'fill-red-600'
                  }`}
                >
                  {satisfied ? 'TAMAM' : 'EKSİK'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Arc hover detail bar */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        {hoveredArc ? (
          <>
            <span>
              Hat:{' '}
              <strong className="text-slate-900">
                {facilities[hoveredArc.i].name} → {customers[hoveredArc.j].name}
              </strong>
            </span>
            <span className="font-mono tabular-nums">
              Birim maliyet c = {transportCosts[hoveredArc.i][hoveredArc.j]} ·
              Akış x ={' '}
              {(step.flows[hoveredArc.i]?.[hoveredArc.j] ?? 0).toFixed(1)} br ·
              Hat maliyeti ={' '}
              {(
                (step.flows[hoveredArc.i]?.[hoveredArc.j] ?? 0) *
                transportCosts[hoveredArc.i][hoveredArc.j]
              ).toFixed(1)}
            </span>
          </>
        ) : (
          <span>
            Bir sevkiyat hattının üzerine gelerek birim taşıma maliyetini ve
            toplam hat tutarını inceleyebilirsiniz.
          </span>
        )}
      </div>
    </div>
  );
};
