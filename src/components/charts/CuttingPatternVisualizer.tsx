import React from 'react';
import {
  ColumnGenStep,
  CuttingOrderItem,
  CuttingPattern,
} from '../../solvers/columnGeneration';

interface CuttingPatternVisualizerProps {
  rollWidth: number;
  unit: string;
  items: CuttingOrderItem[];
  step: ColumnGenStep;
}

const PatternBar: React.FC<{
  pattern: CuttingPattern;
  rollWidth: number;
  unit: string;
  items: CuttingOrderItem[];
  usageLp?: number;
  highlightLabel?: string;
}> = ({ pattern, rollWidth, unit, items, usageLp, highlightLabel }) => {
  const segments: { item: CuttingOrderItem; width: number; key: string }[] = [];
  pattern.counts.forEach((cnt, idx) => {
    for (let k = 0; k < cnt; k++) {
      segments.push({
        item: items[idx],
        width: items[idx].width,
        key: `${idx}-${k}`,
      });
    }
  });

  const wastePct = (pattern.waste / rollWidth) * 100;

  return (
    <div className="py-3 border-b border-slate-100 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold text-slate-900">
            Desen P{pattern.id}
          </span>
          {highlightLabel && (
            <span className="text-blue-700 font-medium">
              · {highlightLabel}
            </span>
          )}
          <span className="text-slate-500">
            · Kullanım: {pattern.usedWidth}/{rollWidth} {unit} · Fire:{' '}
            <span className="font-mono tabular-nums text-slate-700">
              {pattern.waste} {unit} (%{wastePct.toFixed(1)})
            </span>
          </span>
        </div>
        {usageLp !== undefined && (
          <div className="font-mono tabular-nums text-slate-700">
            LP: <span className="font-semibold">{usageLp.toFixed(2)}</span> rulo
            {' · '}Tam sayı:{' '}
            <span className="font-semibold text-slate-900">
              {Math.ceil(usageLp - 1e-7)}
            </span>
          </div>
        )}
      </div>

      {/* Scaled bar */}
      <div className="h-9 w-full rounded-md overflow-hidden border border-slate-200 bg-slate-100 flex">
        {segments.map((seg) => {
          const pct = (seg.width / rollWidth) * 100;
          return (
            <div
              key={seg.key}
              style={{
                width: `${pct}%`,
                backgroundColor: seg.item.color,
              }}
              title={`${seg.item.label}: ${seg.width} ${unit}`}
              className="h-full border-r border-white/60 flex items-center justify-center text-white font-mono text-[11px] font-medium overflow-hidden px-1 transition-all duration-200"
            >
              {pct >= 9 ? `${seg.width}` : ''}
            </div>
          );
        })}
        {pattern.waste > 0 && (
          <div
            style={{
              width: `${wastePct}%`,
              backgroundImage:
                'repeating-linear-gradient(45deg, #f1f5f9, #f1f5f9 6px, #e2e8f0 6px, #e2e8f0 12px)',
            }}
            title={`Fire: ${pattern.waste} ${unit}`}
            className="h-full flex items-center justify-center text-slate-500 font-mono text-[10px] overflow-hidden"
          >
            {wastePct >= 10 ? `Fire ${pattern.waste}` : ''}
          </div>
        )}
      </div>
    </div>
  );
};

export const CuttingPatternVisualizer: React.FC<
  CuttingPatternVisualizerProps
> = ({ rollWidth, unit, items, step }) => {
  const activeEntries = step.patterns
    .map((p, idx) => ({ pattern: p, usage: step.patternUsage[idx] }))
    .filter((e) => e.usage > 1e-5);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-semibold text-slate-900">
            Kesim Desenleri ve Rulo Yerleşimi
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Ana rulo genişliği: {rollWidth} {unit} · Aktif temel desen sayısı:{' '}
            {activeEntries.length} / {step.patterns.length}
          </p>
        </div>
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          {items.map((it) => (
            <div key={it.id} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: it.color }}
              />
              <span>
                {it.width} {unit}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Newly priced candidate pattern */}
      {step.candidatePattern && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1 text-xs">
            <span className="font-semibold text-slate-900">
              Fiyatlandırma Alt Problemi Çıktısı (Sırt Çantası DP)
            </span>
            <span
              className={`font-mono font-semibold ${
                step.accepted ? 'text-emerald-700' : 'text-slate-600'
              }`}
            >
              {step.accepted
                ? `KABUL EDİLDİ · c̄ = ${step.reducedCost.toFixed(3)} < 0`
                : `OPTİMAL · c̄ = ${step.reducedCost.toFixed(3)} ≥ 0`}
            </span>
          </div>
          <PatternBar
            pattern={step.candidatePattern}
            rollWidth={rollWidth}
            unit={unit}
            items={items}
            highlightLabel={
              step.accepted
                ? 'Yeni sütun olarak RMP’ye eklendi'
                : 'İyileştirme sağlamadığı için duruldu'
            }
          />
        </div>
      )}

      {/* Active basis patterns */}
      <div>
        <div className="text-xs font-medium text-slate-500 mb-1">
          İterasyon {step.iteration} Aktif RMP Kesim Planı
        </div>
        <div>
          {activeEntries.map((entry) => (
            <PatternBar
              key={entry.pattern.id}
              pattern={entry.pattern}
              rollWidth={rollWidth}
              unit={unit}
              items={items}
              usageLp={entry.usage}
            />
          ))}
        </div>
      </div>

      {/* Dual prices bar readout */}
      <div className="pt-3 border-t border-slate-100">
        <div className="text-xs font-medium text-slate-600 mb-2">
          Güncel Gölge (Dual) Fiyatlar πᵢ (Sırt Çantası Kâr Katsayıları)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {items.map((it, idx) => {
            const pi = step.dualPrices[idx] ?? 0;
            const maxPi = Math.max(...step.dualPrices, 0.01);
            return (
              <div
                key={it.id}
                className="bg-slate-50 border border-slate-200/80 rounded-lg p-2.5"
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-600 truncate pr-2">
                    {it.width} {unit}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    π{idx + 1} = {pi.toFixed(3)}
                  </span>
                </div>
                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${Math.min(100, (pi / maxPi) * 100)}%`,
                      backgroundColor: it.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
