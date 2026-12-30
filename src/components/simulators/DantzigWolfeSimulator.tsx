import React, { useEffect, useMemo, useState } from 'react';
import {
  DantzigWolfeProblem,
  solveDantzigWolfe,
} from '../../solvers/dantzigWolfe';
import { DANTZIG_WOLFE_PRESETS } from '../../data/curriculumAndPresets';
import { StepPlayerBar } from '../StepPlayerBar';
import { DantzigWolfeVisuals } from '../charts/DantzigWolfeVisuals';
import { ConvergenceChart } from '../charts/ConvergenceChart';

export const DantzigWolfeSimulator: React.FC = () => {
  const [presetIdx, setPresetIdx] = useState(0);
  const [problem, setProblem] = useState<DantzigWolfeProblem>(() =>
    structuredClone(DANTZIG_WOLFE_PRESETS[0])
  );
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1200);

  const result = useMemo(() => solveDantzigWolfe(problem), [problem]);
  const totalSteps = result.steps.length;
  const safeStepIdx = Math.min(currentStepIdx, Math.max(0, totalSteps - 1));
  const activeStep = result.steps[safeStepIdx];

  useEffect(() => {
    if (!isPlaying || totalSteps <= 1) return;
    const timer = window.setInterval(() => {
      setCurrentStepIdx((prev) => {
        if (prev >= totalSteps - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, totalSteps, speedMs]);

  const handleSelectPreset = (idx: number) => {
    setPresetIdx(idx);
    setProblem(structuredClone(DANTZIG_WOLFE_PRESETS[idx]));
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    if (safeStepIdx >= totalSteps - 1) {
      setCurrentStepIdx(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const updatePlantProfit = (plantIdx: 0 | 1, prodIdx: 0 | 1, val: number) => {
    setProblem((prev) => {
      const next = structuredClone(prev);
      next.plants[plantIdx].profits[prodIdx] = Math.max(1, val);
      return next;
    });
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const updatePlantLocalRhs = (
    plantIdx: 0 | 1,
    conIdx: number,
    val: number
  ) => {
    setProblem((prev) => {
      const next = structuredClone(prev);
      next.plants[plantIdx].localConstraints[conIdx].rhs = Math.max(10, val);
      return next;
    });
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main Stage (8 cols) */}
      <div className="xl:col-span-8 space-y-5">
        {result.error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-sm text-red-800">
            <strong>Hata:</strong> {result.error}
          </div>
        ) : (
          activeStep && (
            <>
              <StepPlayerBar
                currentStep={safeStepIdx}
                totalSteps={totalSteps}
                isPlaying={isPlaying}
                onTogglePlay={handleTogglePlay}
                onStepChange={(idx) => {
                  setIsPlaying(false);
                  setCurrentStepIdx(idx);
                }}
                speedMs={speedMs}
                onSpeedChange={setSpeedMs}
                stepTitle={
                  activeStep.isOptimal ? 'Optimal Bileşim' : 'Öneri Üretiliyor'
                }
              />

              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Ana Problem Kârı (Z)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-blue-700">
                    {activeStep.rmpObjective.toFixed(1)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Alt sınır (Max)
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Dantzig-Wolfe Üst Sınır
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-700">
                    {activeStep.upperBound.toFixed(1)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Z + ∑ max(0, rcₖ)
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    İç Transfer Fiyatı (π)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-700">
                    {activeStep.sharedDualPrice.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Ortak kaynak gölge fiyatı
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Havuzdaki Köşe Önerisi
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                    {activeStep.proposals.length}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Aşırı nokta sütunu
                  </div>
                </div>
              </div>

              {/* Explanation */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-blue-700 mb-1">
                  İterasyon {activeStep.iteration} Merkez-Fabrika Fiyatlandırma
                  Adımı
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeStep.explanation}
                </p>
              </div>

              {/* Polytopes + Matrix Schematic */}
              <DantzigWolfeVisuals
                problem={problem}
                result={result}
                step={activeStep}
              />

              {/* Convergence Chart */}
              <ConvergenceChart
                title="Dantzig-Wolfe Kâr ve Üst Sınır Yakınsaması"
                subtitle="Alt fabrikalar yeni köşe önerileri gönderdikçe Master kârı üst sınıra doğru yükselir"
                xLabel="Dantzig-Wolfe İterasyonu"
                yLabel="Toplam Kâr"
                xTicks={result.steps.map((s) => s.iteration)}
                activeStepIndex={safeStepIdx}
                onSelectStep={(idx) => {
                  setIsPlaying(false);
                  setCurrentStepIdx(idx);
                }}
                shadeBetweenIds={['ub', 'rmp']}
                series={[
                  {
                    id: 'ub',
                    label: 'Üst Sınır (DW UB)',
                    color: '#059669',
                    dashed: true,
                    values: result.steps.map((s) => s.upperBound),
                  },
                  {
                    id: 'rmp',
                    label: 'Ana Problem Kârı (RMP)',
                    color: '#1D4ED8',
                    values: result.steps.map((s) => s.rmpObjective),
                  },
                ]}
              />
            </>
          )
        )}
      </div>

      {/* Right Control Deck (4 cols) */}
      <div className="xl:col-span-4 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Çok Fabrikalı Model Parametreleri
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Ortak kaynak kotasını değiştirerek iç transfer fiyatının (π) ve
              fabrika köşe seçimlerinin nasıl değiştiğini gözlemleyin.
            </p>
          </div>

          <div className="space-y-1.5">
            {DANTZIG_WOLFE_PRESETS.map((pr, idx) => (
              <button
                key={pr.name}
                type="button"
                onClick={() => handleSelectPreset(idx)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                  presetIdx === idx
                    ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {pr.name}
              </button>
            ))}
          </div>

          {/* Shared resource slider */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-700">
                {problem.sharedResourceName}
              </span>
              <span className="font-mono font-bold tabular-nums text-amber-700">
                {problem.sharedBudget}
              </span>
            </div>
            <input
              type="range"
              min={40}
              max={360}
              step={5}
              value={problem.sharedBudget}
              onChange={(e) => {
                setProblem((prev) => ({
                  ...prev,
                  sharedBudget: Number(e.target.value),
                }));
                setCurrentStepIdx(0);
                setIsPlaying(false);
              }}
              className="opt-slider w-full"
            />
          </div>

          {/* Plant A & Plant B Controls */}
          {([0, 1] as const).map((pIdx) => {
            const pl = problem.plants[pIdx];
            return (
              <div
                key={pl.id}
                className="pt-4 border-t border-slate-100 space-y-2.5"
              >
                <div className="text-xs font-semibold text-slate-900">
                  {pl.name}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {([0, 1] as const).map((prodIdx) => (
                    <div
                      key={prodIdx}
                      className="bg-slate-50 border border-slate-200/80 rounded-lg p-2"
                    >
                      <div className="text-[11px] text-slate-500 truncate mb-1">
                        Kâr · {pl.productNames[prodIdx]}
                      </div>
                      <input
                        type="number"
                        min={1}
                        value={pl.profits[prodIdx]}
                        onChange={(e) =>
                          updatePlantProfit(
                            pIdx,
                            prodIdx,
                            Number(e.target.value) || 1
                          )
                        }
                        className="w-full px-2 py-1 font-mono text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  {pl.localConstraints.map((lc, cIdx) => (
                    <div
                      key={cIdx}
                      className="flex items-center justify-between text-xs gap-2"
                    >
                      <span className="text-slate-600 truncate">
                        {lc.label} ({lc.a1}x + {lc.a2}y ≤)
                      </span>
                      <input
                        type="number"
                        min={10}
                        value={lc.rhs}
                        onChange={(e) =>
                          updatePlantLocalRhs(
                            pIdx,
                            cIdx,
                            Number(e.target.value) || 10
                          )
                        }
                        className="w-16 px-2 py-1 text-right font-mono text-xs border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
