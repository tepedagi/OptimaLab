import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  compute2DFeasibleRegion,
  ConstraintSign,
  LPProblem,
  solveLP,
} from '../../solvers/lpSimplex';
import { SIMPLEX_2D_PRESETS } from '../../data/curriculumAndPresets';
import { StepPlayerBar } from '../StepPlayerBar';
import { Simplex2DGraph } from '../charts/Simplex2DGraph';

export const Simplex2DSimulator: React.FC = () => {
  const [presetIdx, setPresetIdx] = useState(0);
  const [problem, setProblem] = useState<LPProblem>(() =>
    structuredClone(SIMPLEX_2D_PRESETS[0].problem)
  );
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1100);

  const result = useMemo(() => solveLP(problem, true), [problem]);
  const region = useMemo(() => compute2DFeasibleRegion(problem), [problem]);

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
    setProblem(structuredClone(SIMPLEX_2D_PRESETS[idx].problem));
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

  const updateConstraint = (
    idx: number,
    patch: Partial<{
      label: string;
      c0: number;
      c1: number;
      sign: ConstraintSign;
      rhs: number;
    }>
  ) => {
    setProblem((prev) => ({
      ...prev,
      constraints: prev.constraints.map((con, i) => {
        if (i !== idx) return con;
        return {
          ...con,
          label: patch.label ?? con.label,
          sign: patch.sign ?? con.sign,
          rhs: patch.rhs ?? con.rhs,
          coeffs: [
            patch.c0 !== undefined ? patch.c0 : con.coeffs[0],
            patch.c1 !== undefined ? patch.c1 : con.coeffs[1],
          ],
        };
      }),
    }));
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const addConstraint = () => {
    if (problem.constraints.length >= 6) return;
    setProblem((prev) => ({
      ...prev,
      constraints: [
        ...prev.constraints,
        {
          id: `con_${Date.now()}`,
          label: `Kısıt ${prev.constraints.length + 1}`,
          coeffs: [1, 1],
          sign: '<=',
          rhs: 50,
        },
      ],
    }));
    setCurrentStepIdx(0);
  };

  const removeConstraint = (idx: number) => {
    if (problem.constraints.length <= 1) return;
    setProblem((prev) => ({
      ...prev,
      constraints: prev.constraints.filter((_, i) => i !== idx),
    }));
    setCurrentStepIdx(0);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main Stage (8 cols) */}
      <div className="xl:col-span-8 space-y-5">
        {result.steps.length > 0 && (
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
              activeStep?.enteringCol === null
                ? activeStep.phase === 1
                  ? 'Faz 1 Bitti'
                  : 'Optimal Tablo'
                : `Faz ${activeStep?.phase ?? 2} Pivot`
            }
          />
        )}

        {/* Result Status & Optimal KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Çözüm Durumu</div>
            <div
              className={`mt-1 text-base font-bold ${
                result.status === 'optimal'
                  ? 'text-emerald-700'
                  : 'text-red-700'
              }`}
            >
              {result.status === 'optimal'
                ? 'Optimal Bulundu'
                : result.status === 'infeasible'
                ? 'Olurlu Değil'
                : 'Sınırsız (Unbounded)'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              İki-Fazlı Simpleks
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Optimal Amaç (Z*)</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-blue-700">
              {result.status === 'optimal'
                ? result.objectiveValue.toFixed(2)
                : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {problem.sense === 'max' ? 'Maksimizasyon' : 'Minimizasyon'}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Optimal x₁*</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
              {result.status === 'optimal' ? result.primal[0].toFixed(2) : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">1. karar değişkeni</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Optimal x₂*</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
              {result.status === 'optimal' ? result.primal[1].toFixed(2) : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">2. karar değişkeni</div>
          </div>
        </div>

        {/* Active Step Explanation */}
        {activeStep && (
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-semibold text-blue-700 mb-1">
              Adım {safeStepIdx + 1} · Faz {activeStep.phase} Simpleks Açıklaması
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {activeStep.explanation}
            </p>
          </div>
        )}

        {/* 2D Feasible Region & Simplex Path Graph */}
        <Simplex2DGraph
          problem={problem}
          region={region}
          steps={result.steps}
          activeStepIndex={safeStepIdx}
        />

        {/* Step-by-Step Simplex Tableau */}
        {activeStep && (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h4 className="text-base font-semibold text-slate-900">
                  Simpleks Tablosu (Adım {safeStepIdx + 1})
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Vurgulanan sütun temele giren, vurgulanan satır temelden çıkan
                  değişkeni (pivot) gösterir.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono tabular-nums border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="text-left py-2 px-2.5 font-semibold">
                      Temel
                    </th>
                    {activeStep.colNames.map((cn, colIdx) => (
                      <th
                        key={cn}
                        className={`text-right py-2 px-2.5 font-semibold ${
                          colIdx === activeStep.enteringCol
                            ? 'bg-blue-50 text-blue-800'
                            : ''
                        }`}
                      >
                        {cn}
                      </th>
                    ))}
                    <th className="text-right py-2 px-2.5 font-semibold text-slate-800 border-l border-slate-200">
                      RHS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeStep.tableau.map((row, rIdx) => {
                    const isObjRow = rIdx === activeStep.tableau.length - 1;
                    const isLeaving = rIdx === activeStep.leavingRow;
                    return (
                      <tr
                        key={rIdx}
                        className={
                          isObjRow
                            ? 'bg-slate-50 font-semibold border-t-2 border-slate-300'
                            : isLeaving
                            ? 'bg-amber-50/70'
                            : ''
                        }
                      >
                        <td className="py-2 px-2.5 text-slate-900 font-semibold">
                          {isObjRow ? 'Z (c̄)' : activeStep.basisNames[rIdx]}
                        </td>
                        {row.map((val, cIdx) => {
                          const isRhs = cIdx === row.length - 1;
                          const isPivot =
                            !isObjRow &&
                            !isRhs &&
                            rIdx === activeStep.leavingRow &&
                            cIdx === activeStep.enteringCol;
                          const isEntering =
                            !isRhs && cIdx === activeStep.enteringCol;
                          return (
                            <td
                              key={cIdx}
                              className={`py-2 px-2.5 text-right ${
                                isRhs ? 'border-l border-slate-200 font-semibold' : ''
                              } ${
                                isPivot
                                  ? 'bg-blue-700 text-white font-bold rounded-xs'
                                  : isEntering
                                  ? 'bg-blue-50/70 text-blue-900'
                                  : 'text-slate-700'
                              }`}
                            >
                              {Math.abs(val) < 1e-9 ? '0.00' : val.toFixed(2)}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Right Problem Builder Deck (4 cols) */}
      <div className="xl:col-span-4 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Kendi LP Modelini Tasarla
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Amaç fonksiyonunu, kısıt katsayılarını ve eşitsizlik yönlerini
              özgürce tanımlayın; anında geometrik ve tablo çözümünü görün.
            </p>
          </div>

          {/* Presets */}
          <div className="space-y-1.5">
            {SIMPLEX_2D_PRESETS.map((pr, idx) => (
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

          {/* Objective Function Editor */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">
                Amaç Fonksiyonu
              </span>
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                {(['max', 'min'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setProblem((prev) => ({ ...prev, sense: s }));
                      setCurrentStepIdx(0);
                      setIsPlaying(false);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      problem.sense === s
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s === 'max' ? 'Maksimize' : 'Minimize'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
              <span className="font-semibold text-slate-700">Z =</span>
              <input
                type="number"
                value={problem.objective[0]}
                onChange={(e) => {
                  const v = Number(e.target.value) || 0;
                  setProblem((prev) => ({
                    ...prev,
                    objective: [v, prev.objective[1]],
                  }));
                  setCurrentStepIdx(0);
                }}
                aria-label="x1 amaç katsayısı"
                className="w-16 px-2 py-1 text-right bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <span>x₁ +</span>
              <input
                type="number"
                value={problem.objective[1]}
                onChange={(e) => {
                  const v = Number(e.target.value) || 0;
                  setProblem((prev) => ({
                    ...prev,
                    objective: [prev.objective[0], v],
                  }));
                  setCurrentStepIdx(0);
                }}
                aria-label="x2 amaç katsayısı"
                className="w-16 px-2 py-1 text-right bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <span>x₂</span>
            </div>
          </div>

          {/* Constraints Builder */}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">
                Kısıtlar (x₁, x₂ ≥ 0)
              </span>
              <button
                type="button"
                onClick={addConstraint}
                disabled={problem.constraints.length >= 6}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 disabled:opacity-40 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Kısıt Ekle
              </button>
            </div>

            <div className="space-y-2">
              {problem.constraints.map((con, idx) => (
                <div
                  key={con.id}
                  className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={con.label}
                      onChange={(e) =>
                        updateConstraint(idx, { label: e.target.value })
                      }
                      aria-label="Kısıt adı"
                      className="text-xs font-medium text-slate-800 bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none w-full"
                    />
                    <button
                      type="button"
                      onClick={() => removeConstraint(idx)}
                      disabled={problem.constraints.length <= 1}
                      aria-label="Kısıtı sil"
                      className="text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs">
                    <input
                      type="number"
                      value={con.coeffs[0]}
                      onChange={(e) =>
                        updateConstraint(idx, { c0: Number(e.target.value) || 0 })
                      }
                      className="w-14 px-1.5 py-1 text-right bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <span className="text-slate-500">x₁+</span>
                    <input
                      type="number"
                      value={con.coeffs[1]}
                      onChange={(e) =>
                        updateConstraint(idx, { c1: Number(e.target.value) || 0 })
                      }
                      className="w-14 px-1.5 py-1 text-right bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <span className="text-slate-500">x₂</span>
                    <select
                      value={con.sign}
                      onChange={(e) =>
                        updateConstraint(idx, {
                          sign: e.target.value as ConstraintSign,
                        })
                      }
                      aria-label="Kısıt işareti"
                      className="px-1.5 py-1 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="<=">≤</option>
                      <option value=">=">≥</option>
                      <option value="=">=</option>
                    </select>
                    <input
                      type="number"
                      value={con.rhs}
                      onChange={(e) =>
                        updateConstraint(idx, { rhs: Number(e.target.value) || 0 })
                      }
                      className="w-16 px-1.5 py-1 text-right bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sensitivity / Shadow Prices */}
          {result.status === 'optimal' && (
            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700 mb-2">
                Duyarlılık Analizi · Gölge Fiyatlar (πᵢ)
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-white text-xs">
                {problem.constraints.map((con, idx) => {
                  const pi = result.duals[idx] ?? 0;
                  const lhs =
                    con.coeffs[0] * result.primal[0] +
                    con.coeffs[1] * result.primal[1];
                  const isBinding = Math.abs(lhs - con.rhs) < 1e-4;
                  return (
                    <div
                      key={con.id}
                      className="px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-800 truncate">
                          {con.label}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {isBinding ? 'Bağlayıcı (Darboğaz)' : 'Bağlayıcı Değil'}
                        </div>
                      </div>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          Math.abs(pi) > 1e-4
                            ? 'text-blue-700'
                            : 'text-slate-400'
                        }`}
                      >
                        π{idx + 1} = {pi.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
