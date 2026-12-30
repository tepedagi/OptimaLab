import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  CuttingOrderItem,
  CuttingStockProblem,
  solveColumnGeneration,
} from '../../solvers/columnGeneration';
import { CUTTING_STOCK_PRESETS } from '../../data/curriculumAndPresets';
import { StepPlayerBar } from '../StepPlayerBar';
import { CuttingPatternVisualizer } from '../charts/CuttingPatternVisualizer';
import { ConvergenceChart } from '../charts/ConvergenceChart';

const PALETTE = ['#1D4ED8', '#0284C7', '#059669', '#D97706', '#7C3AED', '#DC2626'];

export const ColumnGenSimulator: React.FC = () => {
  const [presetIdx, setPresetIdx] = useState(0);
  const [problem, setProblem] = useState<CuttingStockProblem>(() =>
    structuredClone(CUTTING_STOCK_PRESETS[0])
  );
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1000);

  const result = useMemo(() => solveColumnGeneration(problem), [problem]);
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
    setProblem(structuredClone(CUTTING_STOCK_PRESETS[idx]));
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

  const updateItem = (
    idx: number,
    field: keyof CuttingOrderItem,
    value: string | number
  ) => {
    setProblem((prev) => {
      const items = prev.items.map((it, i) =>
        i === idx ? { ...it, [field]: value } : it
      );
      return { ...prev, items };
    });
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const addItem = () => {
    if (problem.items.length >= 6) return;
    const nextW = Math.max(5, Math.round(problem.rollWidth * 0.22));
    setProblem((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `custom_${Date.now()}`,
          label: `Sipariş ${prev.items.length + 1}`,
          width: nextW,
          demand: 50,
          color: PALETTE[prev.items.length % PALETTE.length],
        },
      ],
    }));
    setCurrentStepIdx(0);
  };

  const removeItem = (idx: number) => {
    if (problem.items.length <= 2) return;
    setProblem((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
    setCurrentStepIdx(0);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main Interactive Stage (Left 8 cols) */}
      <div className="xl:col-span-8 space-y-5">
        {result.error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-sm text-red-800">
            <strong>Geçersiz Parametre:</strong> {result.error}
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
                  activeStep.isOptimal ? 'Optimal' : 'Sütun Üretiliyor'
                }
              />

              {/* KPI Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    RMP Amaç Değeri (LP)
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                    {activeStep.lpObjective.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    rulo (alt sınır)
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Pratik Tam Sayı Planı
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-blue-700">
                    {activeStep.roundedIntegerRolls}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    toplam ana rulo
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    İndirgenmiş Maliyet (c̄)
                  </div>
                  <div
                    className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                      activeStep.reducedCost < -1e-5
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {activeStep.reducedCost.toFixed(3)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {activeStep.reducedCost < -1e-5
                      ? 'Negatif · Yeni sütun ekle'
                      : '≥ 0 · Optimalite sağlandı'}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    Final Hammadde Firesi
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                    %{result.totalWastePercent.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {activeStep.patterns.length} desen havuzda
                  </div>
                </div>
              </div>

              {/* Step Explanation Box */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-blue-700 mb-1">
                  İterasyon {activeStep.iteration} Çözüm Açıklaması
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activeStep.explanation}
                </p>
              </div>

              {/* Cutting Pattern Visual Bars */}
              <CuttingPatternVisualizer
                rollWidth={problem.rollWidth}
                unit={problem.unit}
                items={problem.items}
                step={activeStep}
              />

              {/* Convergence Chart */}
              <ConvergenceChart
                title="Sütun Üretimi Yakınsama Grafiği"
                subtitle="Her yeni kesim deseni eklendikçe gereken rulo sayısının düşüşünü izleyin"
                xLabel="İterasyon (Üretilen Sütun)"
                yLabel="Gereken Rulo Sayısı"
                xTicks={result.steps.map((s) => s.iteration)}
                activeStepIndex={safeStepIdx}
                onSelectStep={(idx) => {
                  setIsPlaying(false);
                  setCurrentStepIdx(idx);
                }}
                series={[
                  {
                    id: 'lp',
                    label: 'RMP LP Alt Sınır',
                    color: '#1D4ED8',
                    values: result.steps.map((s) => s.lpObjective),
                  },
                  {
                    id: 'int',
                    label: 'Yuvarlanmış Tam Sayı',
                    color: '#059669',
                    dashed: true,
                    values: result.steps.map((s) => s.roundedIntegerRolls),
                  },
                ]}
                unitSuffix=" rulo"
              />
            </>
          )
        )}
      </div>

      {/* Right Control & Problem Builder Deck (4 cols) */}
      <div className="xl:col-span-4 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Problem Tanımlama ve Parametreler
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Hazır bir endüstri örneği seçin veya kendi rulo genişliğinizi ve
              siparişlerinizi girerek anında çözün.
            </p>
          </div>

          {/* Preset switcher */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Hazır Endüstri Senaryoları
            </label>
            <div className="space-y-1.5">
              {CUTTING_STOCK_PRESETS.map((pr, idx) => (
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
          </div>

          {/* Roll width slider + input */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="roll-width-input"
                className="text-xs font-medium text-slate-700"
              >
                Ana Rulo Genişliği (W)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="roll-width-input"
                  type="number"
                  min={20}
                  max={1000}
                  value={problem.rollWidth}
                  onChange={(e) => {
                    const v = Math.max(10, Number(e.target.value) || 10);
                    setProblem((prev) => ({ ...prev, rollWidth: v }));
                    setCurrentStepIdx(0);
                    setIsPlaying(false);
                  }}
                  className="w-20 px-2 py-1 text-right font-mono text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <span className="text-xs text-slate-500">{problem.unit}</span>
              </div>
            </div>
            <input
              type="range"
              min={50}
              max={650}
              step={5}
              value={Math.min(650, problem.rollWidth)}
              onChange={(e) => {
                setProblem((prev) => ({
                  ...prev,
                  rollWidth: Number(e.target.value),
                }));
                setCurrentStepIdx(0);
                setIsPlaying(false);
              }}
              className="opt-slider w-full"
            />
          </div>

          {/* Order Items Editor */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-slate-700">
                Sipariş Kalemleri (Genişlik wᵢ ve Talep dᵢ)
              </span>
              <button
                type="button"
                onClick={addItem}
                disabled={problem.items.length >= 6}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 disabled:opacity-40 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Kalem Ekle
              </button>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-2 text-[11px] font-medium text-slate-500 px-1">
                <span className="col-span-5">Parça</span>
                <span className="col-span-3 text-right">
                  En ({problem.unit})
                </span>
                <span className="col-span-3 text-right">Talep</span>
                <span className="col-span-1" />
              </div>
              {problem.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <div className="col-span-5 flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateItem(idx, 'label', e.target.value)}
                      aria-label="Parça adı"
                      className="w-full px-2 py-1 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={problem.rollWidth}
                    value={item.width}
                    onChange={(e) =>
                      updateItem(
                        idx,
                        'width',
                        Math.max(1, Number(e.target.value) || 1)
                      )
                    }
                    aria-label="Genişlik"
                    className="col-span-3 px-2 py-1 text-right font-mono text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={item.demand}
                    onChange={(e) =>
                      updateItem(
                        idx,
                        'demand',
                        Math.max(1, Number(e.target.value) || 1)
                      )
                    }
                    aria-label="Talep"
                    className="col-span-3 px-2 py-1 text-right font-mono text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    disabled={problem.items.length <= 2}
                    aria-label="Kalemi sil"
                    className="col-span-1 p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Iteration log summary */}
          {result.steps.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700 mb-2">
                İterasyon Özeti (Atlamak için tıklayın)
              </div>
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {result.steps.map((st, idx) => (
                  <button
                    key={st.iteration}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setCurrentStepIdx(idx);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between font-mono tabular-nums transition-colors ${
                      idx === safeStepIdx
                        ? 'bg-blue-50 text-blue-900 font-semibold'
                        : 'bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>İter. {st.iteration}</span>
                    <span>Z = {st.lpObjective.toFixed(2)}</span>
                    <span
                      className={
                        st.isOptimal ? 'text-emerald-700' : 'text-amber-700'
                      }
                    >
                      c̄ = {st.reducedCost.toFixed(3)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
