import React, { useEffect, useMemo, useState } from 'react';
import {
  BendersProblem,
  solveBendersDecomposition,
} from '../../solvers/bendersDecomposition';
import { BENDERS_PRESETS } from '../../data/curriculumAndPresets';
import { StepPlayerBar } from '../StepPlayerBar';
import { ConvergenceChart } from '../charts/ConvergenceChart';
import { FacilityNetworkDiagram } from '../charts/FacilityNetworkDiagram';

export const BendersSimulator: React.FC = () => {
  const [presetIdx, setPresetIdx] = useState(0);
  const [problem, setProblem] = useState<BendersProblem>(() =>
    structuredClone(BENDERS_PRESETS[0])
  );
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1100);

  const result = useMemo(() => solveBendersDecomposition(problem), [problem]);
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
    setProblem(structuredClone(BENDERS_PRESETS[idx]));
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

  const updateFacility = (
    idx: number,
    field: 'fixedCost' | 'capacity',
    val: number
  ) => {
    setProblem((prev) => ({
      ...prev,
      facilities: prev.facilities.map((f, i) =>
        i === idx ? { ...f, [field]: Math.max(0, val) } : f
      ),
    }));
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const updateCustomerDemand = (idx: number, val: number) => {
    setProblem((prev) => ({
      ...prev,
      customers: prev.customers.map((c, i) =>
        i === idx ? { ...c, demand: Math.max(0, val) } : c
      ),
    }));
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const updateCost = (i: number, j: number, val: number) => {
    setProblem((prev) => ({
      ...prev,
      transportCosts: prev.transportCosts.map((row, ri) =>
        ri === i ? row.map((c, ci) => (ci === j ? Math.max(0, val) : c)) : row
      ),
    }));
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main Interactive Stage (Left 8 cols) */}
      <div className="xl:col-span-8 space-y-5">
        {result.error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-sm text-red-800">
            <strong>Olurluluk Hatası:</strong> {result.error}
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
                  activeStep.isOptimal
                    ? 'Yakınsadı'
                    : activeStep.generatedCut?.type === 'feasibility'
                    ? 'Olurluluk Kesimi'
                    : 'Optimalite Kesimi'
                }
              />

              {/* KPI Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Alt Sınır (Master LB)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-blue-700">
                    {activeStep.lowerBound.toFixed(0)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Sabit + θ ({activeStep.masterTheta.toFixed(0)})
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    En İyi Üst Sınır (UB)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-700">
                    {Number.isFinite(activeStep.upperBound)
                      ? activeStep.upperBound.toFixed(0)
                      : '∞'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Olurlu toplam maliyet
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Optimalite Boşluğu (Gap)
                  </div>
                  <div
                    className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                      activeStep.gapPercent < 0.01
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    %{activeStep.gapPercent.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    (UB − LB) / UB
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Biriken Benders Kesimi
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                    {activeStep.allCutsCount}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Ana probleme ekli
                  </div>
                </div>
              </div>

              {/* Explanation & Generated Cut Equation */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-blue-700">
                    İterasyon {activeStep.iteration} Çözüm Adımı
                  </span>
                  {activeStep.generatedCut && (
                    <span
                      className={`text-xs font-semibold ${
                        activeStep.generatedCut.type === 'feasibility'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {activeStep.generatedCut.type === 'feasibility'
                        ? 'Olurluluk Kesimi Üretildi'
                        : 'Optimalite Kesimi Üretildi'}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeStep.explanation}
                </p>
                {activeStep.generatedCut && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 font-mono text-xs text-slate-800 overflow-x-auto">
                    <span className="text-slate-500 mr-2">
                      Kesim #{activeStep.generatedCut.id}:
                    </span>
                    {activeStep.generatedCut.formulaText}
                  </div>
                )}
              </div>

              {/* Interactive Network Diagram */}
              <FacilityNetworkDiagram problem={problem} step={activeStep} />

              {/* LB vs UB Convergence Chart */}
              <ConvergenceChart
                title="Alt Sınır (LB) ve Üst Sınır (UB) Yakınsaması"
                subtitle="Benders kesimleri biriktikçe Master Alt Sınırı (LB) yukarı tırmanarak Üst Sınır (UB) ile birleşir"
                xLabel="Benders İterasyonu"
                yLabel="Toplam Maliyet"
                xTicks={result.steps.map((s) => s.iteration)}
                activeStepIndex={safeStepIdx}
                onSelectStep={(idx) => {
                  setIsPlaying(false);
                  setCurrentStepIdx(idx);
                }}
                shadeBetweenIds={['ub', 'lb']}
                series={[
                  {
                    id: 'ub',
                    label: 'Üst Sınır (UB)',
                    color: '#059669',
                    values: result.steps.map((s) =>
                      Number.isFinite(s.upperBound) ? s.upperBound : null
                    ),
                  },
                  {
                    id: 'lb',
                    label: 'Alt Sınır (LB)',
                    color: '#1D4ED8',
                    values: result.steps.map((s) => s.lowerBound),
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
              Tesis Ağı Parametreleri
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Açılış maliyetlerini, depo kapasitelerini ve taşıma birim
              maliyetlerini düzenleyip Benders kesimlerinin değişimini izleyin.
            </p>
          </div>

          {/* Preset switcher */}
          <div className="space-y-1.5">
            {BENDERS_PRESETS.map((pr, idx) => (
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

          {/* Facilities Editor */}
          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-700 mb-2">
              Aday Tesisler (Sabit Maliyet fᵢ · Kapasite Kᵢ)
            </div>
            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-2 text-[11px] text-slate-500 px-1">
                <span className="col-span-5">Tesis</span>
                <span className="col-span-4 text-right">Sabit fᵢ</span>
                <span className="col-span-3 text-right">Kap. Kᵢ</span>
              </div>
              {problem.facilities.map((fac, idx) => (
                <div
                  key={fac.id}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <span className="col-span-5 text-xs text-slate-800 truncate">
                    {fac.name}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={20}
                    value={fac.fixedCost}
                    onChange={(e) =>
                      updateFacility(
                        idx,
                        'fixedCost',
                        Number(e.target.value) || 0
                      )
                    }
                    className="col-span-4 px-2 py-1 text-right font-mono text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <input
                    type="number"
                    min={10}
                    step={10}
                    value={fac.capacity}
                    onChange={(e) =>
                      updateFacility(
                        idx,
                        'capacity',
                        Number(e.target.value) || 10
                      )
                    }
                    className="col-span-3 px-2 py-1 text-right font-mono text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Customers Demand Editor */}
          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-700 mb-2">
              Müşteri Talepleri (dⱼ)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {problem.customers.map((cust, idx) => (
                <div
                  key={cust.id}
                  className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-xs text-slate-700 truncate">
                    {cust.name}
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={cust.demand}
                    onChange={(e) =>
                      updateCustomerDemand(idx, Number(e.target.value) || 1)
                    }
                    className="w-16 px-1.5 py-0.5 text-right font-mono text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Transport Cost Matrix */}
          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-700 mb-2">
              Birim Taşıma Maliyet Matrisi (cᵢⱼ)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="text-[11px] text-slate-500">
                    <th className="text-left pb-1.5 pr-2 font-medium">Tesis</th>
                    {problem.customers.map((c) => (
                      <th
                        key={c.id}
                        className="text-center pb-1.5 px-1 font-medium truncate max-w-[60px]"
                      >
                        {c.name.slice(0, 6)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {problem.facilities.map((f, i) => (
                    <tr key={f.id}>
                      <td className="py-1 pr-2 text-slate-700 truncate max-w-[85px]">
                        {f.name.split(' ')[0]}
                      </td>
                      {problem.customers.map((c, j) => (
                        <td key={c.id} className="p-0.5">
                          <input
                            type="number"
                            min={0}
                            value={problem.transportCosts[i][j]}
                            onChange={(e) =>
                              updateCost(i, j, Number(e.target.value) || 0)
                            }
                            className="w-full min-w-[42px] px-1 py-1 text-center font-mono text-xs border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
