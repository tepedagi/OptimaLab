import React, { useState } from 'react';
import { ArrowRight, BookOpen, Check, Download, Play, Sliders } from 'lucide-react';
import { MethodId, TOPICS } from './data/curriculumAndPresets';
import { TopicTheoryPanel } from './components/TopicTheoryPanel';
import { ColumnGenSimulator } from './components/simulators/ColumnGenSimulator';
import { BendersSimulator } from './components/simulators/BendersSimulator';
import { LagrangianSimulator } from './components/simulators/LagrangianSimulator';
import { DantzigWolfeSimulator } from './components/simulators/DantzigWolfeSimulator';
import { Simplex2DSimulator } from './components/simulators/Simplex2DSimulator';

type PageView = 'overview' | 'theory' | 'simulator';

const HERO_IMG_SRC =
  '/src/assets/images/hero_optimization_network_1798547573863.jpg';
const MOUNTAIN_AI_LOGO_SRC =
  '/src/assets/images/mountaintech-plus-logo-light-560.webp';

const COMPARISON_ROWS = [
  {
    method: 'Sütun Üretimi',
    structure: 'Üstel sayıda karar değişkeni (sütun)',
    master: 'Kısıtlı Ana Problem (RMP LP)',
    subproblem: 'Fiyatlandırma (Sırt Çantası / En Kısa Yol)',
    criterion: 'İndirgenmiş maliyet c̄ ≥ 0',
    useCase: 'Bobin Kesme, Ekip Çizelgeleme',
  },
  {
    method: 'Benders Ayrıştırması',
    structure: 'Bağlayıcı tam sayılı (0-1) değişkenler',
    master: 'Tam Sayılı Ana Problem + Kesimler',
    subproblem: 'Sabit ȳ için Sürekli Dual LP',
    criterion: '(UB − LB) / UB ≤ ε',
    useCase: 'Tesis Yer Seçimi, Stokastik Enerji',
  },
  {
    method: 'Lagrange Gevşetmesi',
    structure: 'Problemi kilitleyen bağlayıcı kısıtlar',
    master: 'Altgradyan Çarpan Güncelleme (λ)',
    subproblem: 'Cezalandırılmış Bağımsız Alt Problemler',
    criterion: 'Dualite boşluğu / İterasyon limiti',
    useCase: 'İş-Makine Atama (GAP), Ünite Yükleme',
  },
  {
    method: 'Dantzig-Wolfe',
    structure: 'Blok-köşegen (Block-Angular) LP',
    master: 'Dışbükey Bileşim Merkezi (λ ağırlıkları)',
    subproblem: 'Yerel Fabrika Politopları (Aşırı Nokta)',
    criterion: 'Tüm bloklarda indirgenmiş kâr ≤ 0',
    useCase: 'Çok Fabrikalı Üretim, Karbon Kotası',
  },
];

export default function App() {
  const [view, setView] = useState<PageView>('overview');
  const [selectedMethod, setSelectedMethod] =
    useState<MethodId>('column-generation');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [downloadState, setDownloadState] = useState<
    'idle' | 'downloading' | 'done' | 'error'
  >('idle');

  const isOfflineBuild =
    typeof window !== 'undefined' &&
    Boolean(
      (window as Window & { __OPTIMALAB_OFFLINE__?: boolean })
        .__OPTIMALAB_OFFLINE__
    );

  const handleDownloadOffline = async () => {
    if (downloadState === 'downloading') return;
    setDownloadState('downloading');
    try {
      const response = await fetch('/OptimaLab-Offline.html', {
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error('Offline paket alınamadı');
      }
      const htmlContent = await response.text();
      if (!htmlContent.toLowerCase().includes('<!doctype html')) {
        throw new Error('Geçersiz offline paket');
      }
      const blob = new Blob([htmlContent], {
        type: 'text/html;charset=utf-8',
      });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'OptimaLab-by-Mountaintech-Offline.html';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      setDownloadState('done');
      window.setTimeout(() => setDownloadState('idle'), 3000);
    } catch {
      setDownloadState('error');
      window.setTimeout(() => setDownloadState('idle'), 3500);
    }
  };

  const renderMountainLogo = (heightClass = 'h-7') =>
    !logoImgFailed ? (
      <img
        src={MOUNTAIN_AI_LOGO_SRC}
        alt="MountainTech+ / Mountain Yapay Zeka logosu"
        referrerPolicy="no-referrer"
        onError={() => setLogoImgFailed(true)}
        className={`${heightClass} w-auto object-contain shrink-0`}
      />
    ) : (
      <div
        className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-slate-900 shrink-0"
        aria-label="MountainTech+ logosu"
      >
        <span className="w-6 h-6 rounded-md bg-orange-500 text-white flex items-center justify-center text-xs font-bold">
          M
        </span>
        <span>
          MOUNT<span className="text-orange-500">AI</span>N
          <span className="text-orange-500 font-normal">TECH+</span>
        </span>
      </div>
    );

  const activeTopic =
    TOPICS.find((t) => t.id === selectedMethod) ?? TOPICS[0];

  const openMethod = (method: MethodId, targetView: 'theory' | 'simulator') => {
    setSelectedMethod(method);
    setView(targetView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderActiveSimulator = () => {
    switch (selectedMethod) {
      case 'column-generation':
        return <ColumnGenSimulator />;
      case 'benders':
        return <BendersSimulator />;
      case 'lagrangian':
        return <LagrangianSimulator />;
      case 'dantzig-wolfe':
        return <DantzigWolfeSimulator />;
      case 'simplex-2d':
        return <Simplex2DSimulator />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element display wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('overview');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-xl font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-baseline gap-1.5"
          >
            <span>OptimaLab</span>
            <span className="text-sm italic font-bold text-blue-700">
              by Mountaintech+
            </span>
          </button>

          {/* Zone 2: 4 clean single-line text navigation links */}
          <nav
            aria-label="Ana gezinme"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setView('overview')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'overview'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Genel Bakış
            </button>
            <button
              type="button"
              onClick={() => setView('theory')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'theory'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Konu Anlatımı
            </button>
            <button
              type="button"
              onClick={() => setView('simulator')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'simulator' && selectedMethod !== 'simplex-2d'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Simülatörler
            </button>
            <button
              type="button"
              onClick={() => openMethod('simplex-2d', 'simulator')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'simulator' && selectedMethod === 'simplex-2d'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Kendi LP Modelin
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setView('simulator')}
              className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Simülasyonu Başlat
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'overview' ? (
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
            {/* Hero 2-Column Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <div className="text-xs font-medium text-blue-700 mb-3">
                  Endüstri Mühendisliği · Yöneylem Araştırması ve Ayrıştırma
                  Yöntemleri
                </div>
                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] max-w-xl">
                  Büyük Ölçekli Optimizasyonu Adım Adım Görselleştirin
                </h1>
                <p className="mt-5 text-[15px] sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  Sütun Üretimi, Benders Ayrıştırması, Lagrange Gevşetmesi,
                  Dantzig-Wolfe ve İki-Fazlı Simpleks yöntemlerini gerçek
                  matematiksel çözücüler, interaktif grafikler ve kendi
                  problemlerinizi tanımlayabileceğiniz simülasyon araçlarıyla
                  öğrenin.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openMethod('column-generation', 'simulator')}
                    className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    Simülatöre Geç
                  </button>
                  <button
                    type="button"
                    onClick={() => openMethod('column-generation', 'theory')}
                    className="px-5 py-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    Konu Anlatımını İncele
                  </button>
                  {!isOfflineBuild && (
                    <button
                      type="button"
                      onClick={handleDownloadOffline}
                      disabled={downloadState === 'downloading'}
                      className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {downloadState === 'done' ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-400" />
                          Offline Sürüm İndirildi
                        </>
                      ) : downloadState === 'downloading' ? (
                        <>
                          <Download className="w-4 h-4" />
                          Hazırlanıyor...
                        </>
                      ) : downloadState === 'error' ? (
                        <>
                          <Download className="w-4 h-4" />
                          Tekrar Dene
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          Offline İndir (.html)
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* MountainTech+ / Mountain Yapay Zeka Official Logo Signature */}
                <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-wrap items-center gap-4">
                  <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex items-center">
                    {renderMountainLogo('h-7')}
                  </div>
                  <div className="text-xs text-slate-500 leading-relaxed">
                    <div className="font-semibold text-slate-800">
                      OptimaLab{' '}
                      <span className="italic font-bold text-blue-700">
                        by Mountaintech+
                      </span>
                    </div>
                    <div>Mountain Yapay Zeka · Endüstriyel Optimizasyon Çözümleri</div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-white">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_IMG_SRC}
                      alt="Dışbükey politop ve büyük ölçekli endüstriyel optimizasyon ağı diyagramı"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full min-h-[300px] bg-slate-100 flex flex-col items-center justify-center p-8 text-center">
                      <Sliders className="w-10 h-10 text-blue-700 mb-3" />
                      <div className="font-display text-lg font-semibold text-slate-900">
                        Çok Boyutlu Politop ve Ağ Optimizasyonu
                      </div>
                      <p className="text-xs text-slate-500 mt-1 max-w-xs">
                        Gerçek zamanlı ayrıştırma, kesim düzlemleri ve yakınsama
                        grafikleri
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Full-Width 4-Column Capability Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  value: '5 Motor',
                  label: 'Gerçek Matematiksel Çözücü',
                  detail: 'Simplex LP, Knapsack DP, Benders, Altgradyan, DW',
                },
                {
                  value: 'Adım Adım',
                  label: 'İterasyon Oynatıcısı',
                  detail: 'Her adımda dual fiyatlar, kesimler ve Türkçe yorum',
                },
                {
                  value: 'Canlı SVG',
                  label: 'İnteraktif Mühendislik Grafikleri',
                  detail: 'LB/UB yakınsama, rulo kesimi, lojistik ağı ve politop',
                },
                {
                  value: '%100 Özel',
                  label: 'Kendi Problemini Tanımla',
                  detail: 'Kısıt, maliyet, kapasite ve adım boyunu anında düzenle',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white border border-slate-200 rounded-xl p-5"
                >
                  <div className="font-mono text-2xl font-bold tabular-nums text-blue-700">
                    {stat.value}
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-slate-900">
                    {stat.label}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {stat.detail}
                  </div>
                </div>
              ))}
            </section>

            {/* 5 Core Curriculum Modules */}
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    Müfredat Modülleri ve Simülasyon Araçları
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
                    Her konu için önce teorik formülasyonu ve endüstri
                    örneklerini okuyabilir, ardından tek tıkla canlı çözücüye
                    geçebilirsiniz.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {TOPICS.map((topic) => (
                  <div
                    key={topic.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-blue-300 transition-colors"
                  >
                    <div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mb-2.5">
                        <span className="font-mono font-semibold text-blue-700">
                          {topic.index}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{topic.category}</span>
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900 leading-snug">
                        {topic.title}
                      </h3>
                      <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                        {topic.shortSummary}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openMethod(topic.id, 'theory')}
                        className="text-xs font-semibold text-slate-700 hover:text-blue-700 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Konu Anlatımı
                      </button>
                      <button
                        type="button"
                        onClick={() => openMethod(topic.id, 'simulator')}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Simüle Et
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick-Reference Method Comparison Table */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <div className="mb-5">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  Büyük Ölçekli Ayrıştırma Yöntemleri Karşılaştırması
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Endüstri mühendisliği probleminin matematiksel yapısına göre
                  hangi ayrıştırma tekniğinin seçileceğini özetleyen başvuru
                  tablosu.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-semibold">Yöntem</th>
                      <th className="py-3 px-4 font-semibold">
                        Hedef Problem Yapısı
                      </th>
                      <th className="py-3 px-4 font-semibold">Ana Problem</th>
                      <th className="py-3 px-4 font-semibold">Alt Problem</th>
                      <th className="py-3 px-4 font-semibold">Durma Koşulu</th>
                      <th className="py-3 pl-4 font-semibold">
                        Tipik Uygulama
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-[13px]">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.method} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                          {row.method}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {row.structure}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {row.master}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {row.subproblem}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                          {row.criterion}
                        </td>
                        <td className="py-3.5 pl-4 text-slate-600">
                          {row.useCase}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          /* Workspace Mode: Theory OR Interactive Simulator */
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-7 space-y-6">
            {/* Workspace Toolbar: Method Selector + Theory/Simulator Segmented Control */}
            <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
              {/* Method tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {TOPICS.map((t) => {
                  const active = t.id === selectedMethod;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedMethod(t.id)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-blue-700 text-white font-semibold'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {t.index}. {t.title.split(' (')[0]}
                    </button>
                  );
                })}
              </div>

              {/* Theory vs Simulator Segmented Switch + Offline Download */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => setView('theory')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      view === 'theory'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Konu Anlatımı
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('simulator')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      view === 'simulator'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    İnteraktif Simülatör
                  </button>
                </div>
                {!isOfflineBuild && (
                  <button
                    type="button"
                    onClick={handleDownloadOffline}
                    disabled={downloadState === 'downloading'}
                    title="İnternetsiz çalışabilen tek dosyalık HTML sürümünü indir"
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {downloadState === 'done' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        İndirildi
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        {downloadState === 'downloading'
                          ? 'Hazırlanıyor...'
                          : 'Offline İndir'}
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Active Module Context Header (only in simulator view for compact clarity) */}
            {view === 'simulator' && (
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span className="font-mono font-semibold text-blue-700">
                      Modül {activeTopic.index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeTopic.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeTopic.englishTitle}</span>
                  </div>
                  <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    {activeTopic.title}
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => setView('theory')}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Matematiksel Formülasyonu Gör
                </button>
              </div>
            )}

            {/* Main Workspace Body */}
            {view === 'theory' ? (
              <TopicTheoryPanel
                topic={activeTopic}
                onLaunchSimulator={() => setView('simulator')}
              />
            ) : (
              renderActiveSimulator()
            )}
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-14">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            {renderMountainLogo('h-6')}
            <div className="border-l border-slate-200 pl-4">
              <div className="text-slate-800">
                <span className="font-display font-bold">OptimaLab</span>{' '}
                <span className="italic font-bold text-blue-700">
                  by Mountaintech+
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Endüstri Mühendisliği Büyük Ölçekli Optimizasyon Laboratuvarı
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {TOPICS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => openMethod(t.id, 'simulator')}
                className="hover:text-blue-700 transition-colors cursor-pointer"
              >
                {t.title.split(' (')[0]}
              </button>
            ))}
            {!isOfflineBuild && (
              <button
                type="button"
                onClick={handleDownloadOffline}
                className="font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Offline İndir
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
