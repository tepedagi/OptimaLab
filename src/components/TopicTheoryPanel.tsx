import React from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { TopicLesson } from '../data/curriculumAndPresets';

interface TopicTheoryPanelProps {
  topic: TopicLesson;
  onLaunchSimulator: () => void;
}

export const TopicTheoryPanel: React.FC<TopicTheoryPanelProps> = ({
  topic,
  onLaunchSimulator,
}) => {
  return (
    <div className="space-y-8">
      {/* Header summary block */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <span className="font-mono font-semibold text-blue-700">
              Modül {topic.index}
            </span>
            <span aria-hidden="true">·</span>
            <span>{topic.category}</span>
            <span aria-hidden="true">·</span>
            <span>{topic.complexityNote}</span>
          </div>
          <button
            type="button"
            onClick={onLaunchSimulator}
            className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            İnteraktif Simülasyonu Aç
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {topic.title}
        </h2>
        <p className="mt-3 text-slate-600 text-[15px] leading-relaxed max-w-3xl">
          {topic.shortSummary}
        </p>

        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Neden Büyük Ölçekli Yaklaşım Gerekir?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {topic.whyLargeScale}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Ayrıştırma ve Çözüm Mantığı
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {topic.coreIdea}
            </p>
          </div>
        </div>
      </div>

      {/* Mathematical Formulation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-medium text-blue-700 mb-1">
            Matematiksel Formülasyon · Ana Yapı
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            {topic.mathModel.masterTitle}
          </h3>
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-2 font-mono text-xs sm:text-[13px] text-slate-800 overflow-x-auto">
            {topic.mathModel.masterLines.map((line, i) => (
              <div key={i} className="whitespace-pre">
                {line}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-medium text-emerald-700 mb-1">
            Matematiksel Formülasyon · Alt Problem
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            {topic.mathModel.subTitle}
          </h3>
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-2 font-mono text-xs sm:text-[13px] text-slate-800 overflow-x-auto">
            {topic.mathModel.subLines.map((line, i) => (
              <div key={i} className="whitespace-pre">
                {line}
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-900">Durma Koşulu:</strong>{' '}
            {topic.mathModel.stoppingCriterion}
          </p>
        </div>
      </div>

      {/* Algorithm steps + Industrial applications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Adım Adım Algoritma Akışı
          </h3>
          <ol className="space-y-3.5">
            {topic.algorithmSteps.map((stepText, idx) => (
              <li key={idx} className="flex items-start gap-3.5 text-sm">
                <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200/80 rounded-md w-6 h-6 flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {idx + 1}
                </span>
                <span className="text-slate-700 leading-relaxed">
                  {stepText}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Endüstri Mühendisliği Uygulamaları
            </h3>
            <div className="divide-y divide-slate-100">
              {topic.industrialApplications.map((app, idx) => (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <div className="text-xs font-semibold text-slate-900">
                    {app.sector} · {app.problem}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{app.impact}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="flex items-start gap-2.5 text-xs text-slate-600 mb-4">
              <BookOpen className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <span>{topic.workedExampleNote}</span>
            </div>
            <button
              type="button"
              onClick={onLaunchSimulator}
              className="w-full px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              Örnek Problemi Adım Adım Çöz
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
