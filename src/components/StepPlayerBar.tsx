import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react';

interface StepPlayerBarProps {
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepChange: (next: number) => void;
  speedMs: number;
  onSpeedChange: (ms: number) => void;
  stepTitle?: string;
}

export const StepPlayerBar: React.FC<StepPlayerBarProps> = ({
  currentStep,
  totalSteps,
  isPlaying,
  onTogglePlay,
  onStepChange,
  speedMs,
  onSpeedChange,
  stepTitle,
}) => {
  const safeTotal = Math.max(1, totalSteps);
  const lastIdx = safeTotal - 1;

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onStepChange(0)}
          disabled={currentStep === 0}
          aria-label="Başa dön"
          title="İlk adıma dön"
          className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onStepChange(Math.max(0, currentStep - 1))}
          disabled={currentStep === 0}
          aria-label="Önceki adım"
          title="Önceki adım"
          className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onTogglePlay}
          className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              Duraklat
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              {currentStep >= lastIdx ? 'Tekrar Oynat' : 'Adımları Oynat'}
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => onStepChange(Math.min(lastIdx, currentStep + 1))}
          disabled={currentStep >= lastIdx}
          aria-label="Sonraki adım"
          title="Sonraki adım"
          className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onStepChange(lastIdx)}
          disabled={currentStep >= lastIdx}
          aria-label="Son adım"
          title="Optimal sonuca atla"
          className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <SkipForward className="w-4 h-4" />
        </button>
      </div>

      {/* Interactive step scrubber */}
      <div className="flex-1 min-w-[180px] flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={lastIdx}
          value={currentStep}
          onChange={(e) => onStepChange(Number(e.target.value))}
          aria-label="Adım seçici"
          className="opt-slider flex-1"
        />
        <span className="font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap shrink-0">
          Adım <strong>{currentStep + 1}</strong> / {safeTotal}
          {stepTitle ? ` · ${stepTitle}` : ''}
        </span>
      </div>

      {/* Speed control */}
      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
        {[
          { label: 'Yavaş', ms: 1600 },
          { label: 'Normal', ms: 1000 },
          { label: 'Hızlı', ms: 480 },
        ].map((opt) => (
          <button
            key={opt.ms}
            type="button"
            onClick={() => onSpeedChange(opt.ms)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              speedMs === opt.ms
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};
