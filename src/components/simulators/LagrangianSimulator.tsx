import React, { useEffect, useMemo, useState } from 'react';
import {
  LagrangianProblem,
  solveLagrangianRelaxation,
} from '../../solvers/lagrangianRelaxation';
import { LAGRANGIAN_PRESETS } from '../../data/curriculumAndPresets';
import { StepPlayerBar } from '../StepPlayerBar';
import { ConvergenceChart } from '../charts/ConvergenceChart';

export const LagrangianSimulator: React.FC = () => {
  const [presetIdx, setPresetIdx] = useState(0);
  const [problem, setProblem] = useState<LagrangianProblem>(() =>
    structuredClone(LAGRANGIAN_PRESETS[0])
  );
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(750);

  const result = useMemo(() => solveLagrangianRelaxation(problem), [problem]);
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
    setProblem(structuredClone(LAGRANGIAN_PRESETS[idx]));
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

  const updateMachineCapacity = (idx: number, val: number) => {
    setProblem((prev) => ({
      ...prev,
      machines: prev.machines.map((m, i) =>
        i === idx ? { ...m, capacity: Math.max(4, val) } : m
      ),
    }));
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const updateCostCell = (i: number, j: number, val: number) => {
    setProblem((prev) => ({
      ...prev,
      costs: prev.costs.map((row, ri) =>
        ri === i ? row.map((c, ci) => (ci === j ? Math.max(1, val) : c)) : row
      ),
    }));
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
                  activeStep.isFeasibleAssignment
                    ? 'Olurlu Atama'
                    : 'Altgradyan Güncelleme'
                }
              />

              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Anlık Lagrange L(λ)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-sky-700">
                    {activeStep.lagrangianBound.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Adım boyu t = {activeStep.stepSize.toFixed(3)}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    En İyi Alt Sınır (LB*)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-blue-700">
                    {activeStep.bestLowerBound.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Dual gevşetme sınırı
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Olurlu Üst Sınır (UB)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-700">
                    {Number.isFinite(activeStep.upperBound)
                      ? activeStep.upperBound.toFixed(0)
                      : '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Onarım sezgiseli çözümü
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Dualite Boşluğu (Gap)
                  </div>
                  <div
                    className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                      activeStep.gapPercent < 2
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    %{activeStep.gapPercent.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    α = {activeStep.alpha.toFixed(3)}
                  </div>
                </div>
              </div>

              {/* Step Explanation */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-blue-700 mb-1">
                  İterasyon {activeStep.iteration} Altgradyan Analizi
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeStep.explanation}
                </p>
              </div>

              {/* Convergence Chart: L(lambda), Best LB, Primal UB */}
              <ConvergenceChart
                title="Lagrange Dual Sınırı L(λ) ve Üst Sınır (UB) Yörüngesi"
                subtitle="Altgradyan yönteminde L(λ) yerel olarak salınabilir; En İyi LB monoton yükselirken UB ile boşluk kapanır"
                xLabel="Altgradyan İterasyonu"
                yLabel="Maliyet / Sınır Değeri"
                xTicks={result.steps.map((s) => s.iteration)}
                activeStepIndex={safeStepIdx}
                onSelectStep={(idx) => {
                  setIsPlaying(false);
                  setCurrentStepIdx(idx);
                }}
                shadeBetweenIds={['ub', 'bestLb']}
                series={[
                  {
                    id: 'ub',
                    label: 'Olurlu Üst Sınır (UB)',
                    color: '#059669',
                    values: result.steps.map((s) =>
                      Number.isFinite(s.upperBound) ? s.upperBound : null
                    ),
                  },
                  {
                    id: 'bestLb',
                    label: 'En İyi Alt Sınır (LB*)',
                    color: '#1D4ED8',
                    values: result.steps.map((s) => s.bestLowerBound),
                  },
                  {
                    id: 'rawL',
                    label: 'Anlık L(λ)',
                    color: '#D97706',
                    dashed: true,
                    values: result.steps.map((s) => s.lagrangianBound),
                  },
                ]}
              />

              {/* Machine Load, Subgradient Violation & Multipliers Visual */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-base font-semibold text-slate-900">
                      Makine Yükleri, Kısıt İhlalleri (gᵢ) ve Çarpanlar (λᵢ)
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Gevşetilmiş alt problemin anlık iş atamaları ve kapasite
                      sınırına göre yük dağılımı.
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      activeStep.isFeasibleAssignment
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {activeStep.isFeasibleAssignment
                      ? 'Tüm Kapasiteler Uygun'
                      : 'Kapasite İhlali Var — Ceza Artırılıyor'}
                  </span>
                </div>

                <div className="space-y-3">
                  {problem.machines.map((mc, i) => {
                    const load = activeStep.machineLoads[i];
                    const g = activeStep.subgradient[i];
                    const lam = activeStep.multipliers[i];
                    const violated = g > 1e-6;
                    const maxBar = Math.max(mc.capacity * 1.4, load, 1);
                    const capLinePct = (mc.capacity / maxBar) * 100;
                    const loadPct = (load / maxBar) * 100;

                    const assignedJobs = problem.jobs.filter(
                      (_, j) => activeStep.assignment[j] === i
                    );

                    return (
                      <div
                        key={mc.id}
                        className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900">
                            {mc.name}
                          </span>
                          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                            <span className="text-slate-700">
                              Yük: <strong>{load}</strong> / {mc.capacity}
                            </span>
                            <span
                              className={
                                violated
                                  ? 'text-red-700 font-semibold'
                                  : 'text-emerald-700'
                              }
                            >
                              g{i + 1} = {g > 0 ? `+${g}` : g}
                            </span>
                            <span className="text-blue-700 font-semibold">
                              λ{i + 1} = {lam.toFixed(2)}
                            </span>
                          </div>
                        </div>

                        {/* Bar with capacity marker */}
                        <div className="relative h-5 bg-slate-200/80 rounded overflow-hidden">
                          <div
                            className={`h-full transition-all duration-200 ${
                              violated ? 'bg-red-500' : 'bg-blue-600'
                            }`}
                            style={{ width: `${Math.min(100, loadPct)}%` }}
                          />
                          <div
                            style={{ left: `${Math.min(98, capLinePct)}%` }}
                            title={`Kapasite sınırı: ${mc.capacity}`}
                            className="absolute top-0 bottom-0 w-0.5 bg-slate-900"
                          />
                        </div>

                        {/* Assigned Jobs list */}
                        <div className="text-[11px] text-slate-600">
                          Atanan İşler:{' '}
                          {assignedJobs.length > 0 ? (
                            <span className="font-medium text-slate-800">
                              {assignedJobs
                                .map((jb) => {
                                  const jIdx = problem.jobs.findIndex(
                                    (x) => x.id === jb.id
                                  );
                                  return `${jb.name} (${problem.usages[i][jIdx]} br)`;
                                })
                                .join(' · ')}
                            </span>
                          ) : (
                            <span className="text-slate-400">Yok</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )
        )}
      </div>

      {/* Right Control Deck (4 cols) */}
      <div className="xl:col-span-4 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Altgradyan ve Problem Kontrolleri
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Polyak adım boyu katsayısı α₀ sürgüsünü oynatarak yakınsama hızını
              ve salınım davranışını canlı test edin.
            </p>
          </div>

          {/* Preset switcher */}
          <div className="space-y-1.5">
            {LAGRANGIAN_PRESETS.map((pr, idx) => (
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

          {/* Subgradient Sliders */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">
                  Başlangıç Adım Katsayısı (α₀)
                </span>
                <span className="font-mono font-semibold tabular-nums text-blue-700">
                  {problem.initialAlpha.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2.0}
                step={0.1}
                value={problem.initialAlpha}
                onChange={(e) => {
                  setProblem((prev) => ({
                    ...prev,
                    initialAlpha: Number(e.target.value),
                  }));
                  setCurrentStepIdx(0);
                  setIsPlaying(false);
                }}
                className="opt-slider w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">
                  Maksimum İterasyon Sayısı
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {problem.maxIterations} adım
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={45}
                step={5}
                value={problem.maxIterations}
                onChange={(e) => {
                  setProblem((prev) => ({
                    ...prev,
                    maxIterations: Number(e.target.value),
                  }));
                  setCurrentStepIdx(0);
                  setIsPlaying(false);
                }}
                className="opt-slider w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">
                  α Yarılanma Penceresi
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {problem.halvingWindow} adım
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={8}
                step={1}
                value={problem.halvingWindow}
                onChange={(e) => {
                  setProblem((prev) => ({
                    ...prev,
                    halvingWindow: Number(e.target.value),
                  }));
                  setCurrentStepIdx(0);
                  setIsPlaying(false);
                }}
                className="opt-slider w-full"
              />
            </div>
          </div>

          {/* Machine Capacities */}
          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-700 mb-2">
              Makine Kapasiteleri (bᵢ)
            </div>
            <div className="space-y-2">
              {problem.machines.map((mc, idx) => (
                <div
                  key={mc.id}
                  className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-1.5"
                >
                  <span className="text-xs text-slate-700 truncate">
                    {mc.name}
                  </span>
                  <input
                    type="number"
                    min={5}
                    max={40}
                    value={mc.capacity}
                    onChange={(e) =>
                      updateMachineCapacity(idx, Number(e.target.value) || 5)
                    }
                    className="w-16 px-1.5 py-0.5 text-right font-mono text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Editable Cost Matrix */}
          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-700 mb-2">
              Atama Maliyet Matrisi (cᵢⱼ)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="text-[10px] text-slate-500">
                    <th className="text-left pb-1 pr-1 font-medium">Makine</th>
                    {problem.jobs.map((jb, j) => (
                      <th key={jb.id} className="text-center pb-1 px-0.5 font-medium">
                        İş {j + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {problem.machines.map((mc, i) => (
                    <tr key={mc.id}>
                      <td className="py-1 pr-1 text-[11px] text-slate-700 whitespace-nowrap">
                        M{i + 1}
                      </td>
                      {problem.jobs.map((jb, j) => (
                        <td key={jb.id} className="p-0.5">
                          <input
                            type="number"
                            min={1}
                            value={problem.costs[i][j]}
                            onChange={(e) =>
                              updateCostCell(i, j, Number(e.target.value) || 1)
                            }
                            className="w-full min-w-[36px] px-1 py-1 text-center font-mono text-xs border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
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
