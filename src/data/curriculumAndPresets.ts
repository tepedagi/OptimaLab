import { CuttingStockProblem } from '../solvers/columnGeneration';
import { BendersProblem } from '../solvers/bendersDecomposition';
import { LagrangianProblem } from '../solvers/lagrangianRelaxation';
import { DantzigWolfeProblem } from '../solvers/dantzigWolfe';
import { LPProblem } from '../solvers/lpSimplex';

export type MethodId =
  | 'column-generation'
  | 'benders'
  | 'lagrangian'
  | 'dantzig-wolfe'
  | 'simplex-2d';

export interface TopicLesson {
  id: MethodId;
  index: string;
  title: string;
  englishTitle: string;
  category: string;
  complexityNote: string;
  shortSummary: string;
  whyLargeScale: string;
  coreIdea: string;
  mathModel: {
    masterTitle: string;
    masterLines: string[];
    subTitle: string;
    subLines: string[];
    stoppingCriterion: string;
  };
  algorithmSteps: string[];
  industrialApplications: {
    sector: string;
    problem: string;
    impact: string;
  }[];
  workedExampleNote: string;
}

export const TOPICS: TopicLesson[] = [
  {
    id: 'column-generation',
    index: '01',
    title: 'Sütun Üretimi (Column Generation)',
    englishTitle: 'Column Generation & Cutting Stock',
    category: 'Çok Değişkenli LP',
    complexityNote: 'Milyonlarca değişken · Dinamik sütun ekleme',
    shortSummary:
      'Karar değişkeni (sütun) sayısı üstel olarak büyüyen problemlerde tüm sütunları modele yazmadan, yalnızca amaç fonksiyonunu iyileştiren sütunları yinelemeli olarak üretir.',
    whyLargeScale:
      'Bir çelik veya kağıt fabrikasında 100 cm genişliğindeki ana rulodan 20 farklı sipariş kesilmek istendiğinde olası kesim desenlerinin sayısı milyarları aşar. Tüm değişkenleri tek bir Simpleks tablosuna sığdırmak imkansızdır.',
    coreIdea:
      'Çoğu kesim deseni optimal çözümde sıfır değer alır. Kısıtlı Ana Problem (RMP) yalnızca küçük bir desen alt kümesiyle çözülür; elde edilen dual (gölge) fiyatlar Fiyatlandırma Alt Problemine (Sırt Çantası / Knapsack) gönderilerek negatif indirgenmiş maliyetli yeni desen aranır.',
    mathModel: {
      masterTitle: 'Kısıtlı Ana Problem (RMP)',
      masterLines: [
        'Min  ∑_{p ∈ P′} x_p',
        's.t. ∑_{p ∈ P′} a_{ip} · x_p ≥ d_i   ∀ i ∈ {1,…,m}   (Dual: π_i ≥ 0)',
        '     x_p ≥ 0   ∀ p ∈ P′',
      ],
      subTitle: 'Fiyatlandırma Alt Problemi (Sırt Çantası)',
      subLines: [
        'Max  z_pricing = ∑_{i=1}^m π_i · a_i',
        's.t. ∑_{i=1}^m w_i · a_i ≤ W,   a_i ∈ ℤ_{≥0}',
        'İndirgenmiş Maliyet: c̄ = 1 − z_pricing',
      ],
      stoppingCriterion:
        'c̄ ≥ 0 (yani z_pricing ≤ 1) olduğunda daha iyi yeni sütun yoktur; LP optimumuna ulaşılmıştır.',
    },
    algorithmSteps: [
      'Her sipariş kaleminden tek başına oluşan başlangıç kesim desenleri ile RMP oluşturulur.',
      'RMP doğrusal programlama (Simplex) ile çözülür ve her talep kısıtının dual fiyatı π_i alınır.',
      'π_i değerleri kâr katsayısı olarak alınarak Sırt Çantası alt problemi çözülür.',
      'Yeni desenin indirgenmiş maliyeti c̄ = 1 − ∑ π_i a_i < 0 ise desen RMP’ye yeni sütun olarak eklenir ve 2. adıma dönülür.',
      'c̄ ≥ 0 olduğunda döngü biter; pratik üretim planı için kesirli rulo sayıları yukarı yuvarlanır veya Dal-ve-Fiyat (Branch-and-Price) uygulanır.',
    ],
    industrialApplications: [
      {
        sector: 'Kağıt & Metalürji',
        problem: '1B / 2B Bobin ve Sac Kesme (Cutting Stock)',
        impact: 'Hammadde firesinde %4–12 azalma',
      },
      {
        sector: 'Havayolu Operasyonları',
        problem: 'Uçuş Ekibi Eşleştirme (Crew Pairing)',
        impact: 'Milyarlarca olası rota arasından optimum vardiya',
      },
      {
        sector: 'Lojistik',
        problem: 'Zaman Pencereli Araç Rotalama (VRPTW)',
        impact: 'Rota bazlı küme bölümleme ile kesin çözüm',
      },
    ],
    workedExampleNote:
      'Hazır örnekte 100 cm genişliğindeki kağıt bobinlerinden 45 cm, 36 cm ve 31 cm’lik siparişleri en az bobin ve minimum fire ile kesme sürecini adım adım izleyebilirsiniz.',
  },
  {
    id: 'benders',
    index: '02',
    title: 'Benders Ayrıştırması',
    englishTitle: 'Benders Decomposition',
    category: 'Karma Tam Sayılı (MILP)',
    complexityNote: 'Zor karar değişkenlerini ayırma · Kesim düzlemleri',
    shortSummary:
      'Tam sayılı (0-1) yatırım kararları ile sürekli operasyonel akış kararlarını iki ayrı probleme ayırır; alt problemden üretilen kesimlerle alt ve üst sınırları birleştirir.',
    whyLargeScale:
      'Çok tesisli tedarik zinciri ağları veya iki aşamalı stokastik enerji planlama modellerinde tesis açma (y_i ∈ {0,1}) kararlarıyla milyonlarca taşıma değişkeni (x_{ij}) birbirine bağlıdır.',
    coreIdea:
      'Zor olan tam sayılı değişkenler (y) Ana Problemde çözülerek geçici bir Alt Sınır (LB) elde edilir. y sabitlendiğinde kalan sürekli Alt Problem (Dual LP) hızlıca çözülür; olurlu değilse Olurluluk Kesimi, olurlu ise Üst Sınır (UB) ve Optimalite Kesimi Ana Probleme geri eklenir.',
    mathModel: {
      masterTitle: 'Benders Ana Problemi (Master MILP)',
      masterLines: [
        'Min  ∑_i f_i · y_i + θ',
        's.t. Olurluluk Kesimleri:  ∑_i K_i · y_i ≥ ∑_j d_j',
        '     Optimalite Kesimleri: θ ≥ ∑_j d_j v_j^{(k)} − ∑_i K_i u_i^{(k)} y_i',
        '     y_i ∈ {0,1},  θ ≥ 0',
      ],
      subTitle: 'Taşıma Alt Problemi (Sabit ȳ için LP)',
      subLines: [
        'Q(ȳ) = Min ∑_{i,j} c_{ij} · x_{ij}',
        's.t. ∑_j x_{ij} ≤ K_i · ȳ_i   (Dual: −u_i ≤ 0)',
        '     ∑_i x_{ij} ≥ d_j         (Dual: v_j ≥ 0)',
      ],
      stoppingCriterion:
        'Alt Sınır (LB) ile en iyi Üst Sınır (UB) arasındaki boşluk (UB − LB)/UB ≤ ε olduğunda global optimum kanıtlanır.',
    },
    algorithmSteps: [
      'Kesim kümesi boş olarak Ana Problem çözülür; açılacak tesis vektörü y^(k) ve tahmin θ bulunur (LB güncellenir).',
      'Seçilen tesislerin toplam kapasitesi talebi karşılamıyorsa Alt Problem olurlu değildir; Ana Probleme Olurluluk Kesimi eklenir.',
      'Kapasite yeterliyse sabit y^(k) için sürekli Ulaştırma LP Alt Problemi çözülür ve gerçek taşıma maliyeti Q(y^(k)) hesaplanır.',
      'Toplam maliyet fᵀy^(k) + Q(y^(k)) en iyi Üst Sınırı (UB) günceller.',
      'UB − LB ≤ ε ise çözüm optimaldir; değilse dual değişkenlerden (u, v) Optimalite Kesimi oluşturulup Ana Probleme eklenir.',
    ],
    industrialApplications: [
      {
        sector: 'Tedarik Zinciri',
        problem: 'Kapasiteli Depo & Fabrika Yer Seçimi (CFLP)',
        impact: 'Sabit yatırım ve lojistik maliyetlerinin eşzamanlı optimizasyonu',
      },
      {
        sector: 'Enerji Sistemleri',
        problem: 'Stokastik Elektrik Üretim ve İletim Genişletme',
        impact: 'Yüzlerce talep/hava senaryosunun paralel alt problemlere ayrılması',
      },
      {
        sector: 'Telekomünikasyon',
        problem: 'Ağ Tasarımı ve Yedekli Kapasite Planlama',
        impact: 'Yüksek boyutlu akış kısıtlarının verimli projeksiyonu',
      },
    ],
    workedExampleNote:
      'Ege Dağıtım Ağı örneğinde 4 aday depo ve 4 müşteri şehri arasındaki açılış ve sevkiyat kararlarının LB/UB grafiği üzerinde nasıl yakınsadığını gözlemleyin.',
  },
  {
    id: 'lagrangian',
    index: '03',
    title: 'Lagrange Gevşetmesi ve Altgradyan',
    englishTitle: 'Lagrangian Relaxation & Subgradient',
    category: 'Ayrıştırılabilir Tam Sayılı',
    complexityNote: 'Bağlayıcı kısıtları cezalandırma · Dual sınırlar',
    shortSummary:
      'Problemi zorlaştıran bağlayıcı kısıtları Lagrange çarpanları (λ) ile amaç fonksiyonuna ceza olarak taşır; kolay alt problemler ve Altgradyan yöntemiyle güçlü sınırlar üretir.',
    whyLargeScale:
      'Kapasiteli iş-makine atama (GAP) veya çizelgeleme problemlerinde tek tek iş kararları basittir, ancak ortak makine kapasitesi kısıtları tüm kararları birbirine kilitler.',
    coreIdea:
      'Kapasite kısıtları λ_i ≥ 0 çarpanlarıyla amaç fonksiyonuna eklendiğinde problem her iş için bağımsız ve anında çözülebilir alt problemlere bölünür. Altgradyan (g_i = yük − kapasite) yönünde Polyak adım boyuyla λ güncellenir; Lagrange Sezgiseli ile her adımda olurlu tam sayı çözüm (UB) onarılır.',
    mathModel: {
      masterTitle: 'Lagrange İkili (Dual) Problemi',
      masterLines: [
        'Max_{λ ≥ 0}  L(λ)',
        'Polyak Adım Boyu:  t_k = α_k · (UB − L(λ^{(k)})) / ‖g^{(k)}‖²',
        'Çarpan Güncelleme: λ_i^{(k+1)} = max(0,  λ_i^{(k)} + t_k · g_i^{(k)})',
      ],
      subTitle: 'Gevşetilmiş Ayrışık Alt Problem',
      subLines: [
        'L(λ) = Min ∑_j ∑_i (c_{ij} + λ_i r_{ij}) x_{ij} − ∑_i λ_i b_i',
        's.t. ∑_i x_{ij} = 1   ∀ j,   x_{ij} ∈ {0,1}',
        'Altgradyan (İhlal): g_i = ∑_j r_{ij} x_{ij} − b_i',
      ],
      stoppingCriterion:
        'Dualite boşluğu (UB − En İyi LB)/UB sıfıra yaklaştığında veya belirlenen iterasyon sayısına ulaşıldığında durur.',
    },
    algorithmSteps: [
      'Lagrange çarpanları λ^(0) = 0 ve başlangıç adım parametresi α₀ seçilir.',
      'Her iş j için cezalandırılmış maliyet (c_{ij} + λ_i r_{ij}) en küçük olan makine i* seçilerek L(λ) anında hesaplanır.',
      'Her makinenin kapasite aşımı (altgradyan g_i = yük_i − b_i) hesaplanır.',
      'Lagrange Onarım Sezgiseli ile aşırı yüklü makinelerdeki işler uygun makinelere kaydırılarak geçerli bir Üst Sınır (UB) üretilir.',
      'Polyak adım boyu ile λ çarpanları güncellenir; belirli sayıda adımda LB iyileşmezse α yarıya indirilir.',
    ],
    industrialApplications: [
      {
        sector: 'Üretim Çizelgeleme',
        problem: 'Genelleştirilmiş İş-Makine Atama (GAP)',
        impact: 'Saniyeler içinde %1 altında optimalite boşluğu',
      },
      {
        sector: 'Enerji Santralleri',
        problem: 'Ünite Yükleme (Unit Commitment)',
        impact: 'Santral bazlı dinamik programlama ayrıştırması',
      },
      {
        sector: 'Demiryolu & Lojistik',
        problem: 'Ağ Tasarımı ve Sabit Maliyetli Çok Ürünlü Akış',
        impact: 'Dal-ve-Sınır ağaçları için LP gevşetmesinden sıkı sınırlar',
      },
    ],
    workedExampleNote:
      'CNC Atölye İş Atama simülatöründe başlangıç adım katsayısı α₀ sürgüsünü değiştirerek Altgradyan salınımının ve Dualite Boşluğunun nasıl etkilendiğini canlı test edin.',
  },
  {
    id: 'dantzig-wolfe',
    index: '04',
    title: 'Dantzig-Wolfe Ayrıştırması',
    englishTitle: 'Dantzig-Wolfe Decomposition',
    category: 'Blok-Köşegen LP',
    complexityNote: 'Minkowski-Weyl teoremi · Merkezi koordinasyon',
    shortSummary:
      'Çok fabrikalı veya çok dönemli blok-köşegen (Block-Angular) doğrusal programlama problemlerini, merkez-şube fiyatlandırma mekanizmasıyla aşırı noktaların dışbükey bileşimi olarak çözer.',
    whyLargeScale:
      'Büyük sanayi gruplarında her fabrikanın kendi yerel makine/işgücü kısıtları vardır; fabrikalar yalnızca ortak hammadde bütçesi veya karbon kotası gibi birkaç bağlayıcı kısıt üzerinden etkileşir.',
    coreIdea:
      'Minkowski-Weyl teoremine göre her yerel politopun herhangi bir noktası, o politopun köşe (aşırı) noktalarının dışbükey bileşimidir. Merkez (Ana Problem) ortak kaynak için iç transfer fiyatı (π) ilan eder; her fabrika kendi yerel politopunda en kârlı köşe noktasını öneri olarak merkeze gönderir.',
    mathModel: {
      masterTitle: 'Dantzig-Wolfe Ana Problemi (Merkez)',
      masterLines: [
        'Max  ∑_k ∑_p (c_kᵀ v_k^{(p)}) · λ_k^{(p)}',
        's.t. ∑_k ∑_p (D_k v_k^{(p)}) · λ_k^{(p)} ≤ B   (Ortak Fiyat: π)',
        '     ∑_p λ_k^{(p)} = 1  ∀ k   (Dışbükeylik Duali: μ_k),  λ ≥ 0',
      ],
      subTitle: 'Fabrika k Alt Problemi (Yerel Politop P_k)',
      subLines: [
        'Max  (c_kᵀ − πᵀ D_k) · x_k − μ_k',
        's.t. A_k · x_k ≤ b_k,   x_k ≥ 0',
      ],
      stoppingCriterion:
        'Hiçbir fabrika pozitif indirgenmiş kârlı yeni bir köşe noktası üretemediğinde dışbükey bileşim global optimumdur.',
    },
    algorithmSteps: [
      'Her fabrika için başlangıç olurlu köşe noktası (ör. sıfır üretim) ile Ana Problem kurulur.',
      'Ana Problem çözülür; ortak kaynak gölge fiyatı π ve her fabrikanın dışbükeylik duali μ_k elde edilir.',
      'Her fabrika kendi yerel kısıtları içinde düzeltilmiş birim kârlarla (c_k − π D_k) en iyi köşe noktasını bulur.',
      'İndirgenmiş kâr > 0 olan köşe noktası önerileri Ana Probleme yeni sütun olarak eklenir.',
      'Tüm alt problemlerin indirgenmiş kârı ≤ 0 olduğunda optimal üretim planı x_k* = ∑ λ_k^{(p)} v_k^{(p)} elde edilir.',
    ],
    industrialApplications: [
      {
        sector: 'Çok Tesisli Üretim',
        problem: 'Bölgesel Fabrika Kapasite & Ortak Hammadde Planlama',
        impact: 'Merkezi fiyatlandırma ile yerel otonom planlama',
      },
      {
        sector: 'Petrokimya & Rafineri',
        problem: 'Çok Dönemli Karışım ve Stok Optimizasyonu',
        impact: 'Dönem bloklarının paralel çözümü',
      },
      {
        sector: 'Sürdürülebilirlik',
        problem: 'Karbon Kotası Altında Çok Birimli Üretim',
        impact: 'İç karbon gölge fiyatının (π) analitik hesaplanması',
      },
    ],
    workedExampleNote:
      'İki fabrikalı blok-köşegen üretim planlama simülasyonunda her iki fabrikanın yerel politoplarındaki köşe noktalarının (aşırı noktalar) nasıl seçilip birleştirildiğini yan yana inceleyin.',
  },
  {
    id: 'simplex-2d',
    index: '05',
    title: 'Özel LP & Geometrik Simpleks',
    englishTitle: 'Custom Linear Programming & Simplex',
    category: 'Temel Optimizasyon Motoru',
    complexityNote: 'İki-Fazlı Simpleks · Olurlu bölge ve köşe yolu',
    shortSummary:
      'Büyük ölçekli ayrıştırma yöntemlerinin yapı taşı olan İki-Fazlı Simpleks algoritmasını kendi tanımladığınız kısıtlarla, canlı olurlu bölge poligonu ve adım adım tablolarla inceleyin.',
    whyLargeScale:
      'Sütun Üretimi, Benders ve Dantzig-Wolfe algoritmalarının her iterasyonunda Ana Problem veya Alt Problem bir Doğrusal Programlama (LP) çözücüsü ile çözülür; gölge fiyatlar ve indirgenmiş maliyetler Simpleks tablosundan doğar.',
    coreIdea:
      'Doğrusal programlamanın temel teoremine göre optimal çözüm her zaman olurlu dışbükey bölgenin bir köşe noktasında (temel olurlu çözüm) bulunur. Simpleks algoritması her pivot adımında komşu ve daha iyi bir köşe noktasına sıçrar.',
    mathModel: {
      masterTitle: 'Standart Doğrusal Programlama Modeli',
      masterLines: [
        'Max / Min  Z = c₁ x₁ + c₂ x₂',
        's.t. a_{i1} x₁ + a_{i2} x₂  {≤, ≥, =}  b_i   ∀ i',
        '     x₁, x₂ ≥ 0',
      ],
      subTitle: 'Pivot & İndirgenmiş Maliyet Kuralları',
      subLines: [
        'Temele Giren: Amaç satırında en negatif indirgenmiş maliyet',
        'Temelden Çıkan: Minimum oran testi  min { b̄_i / ā_{ij} : ā_{ij} > 0 }',
        'Gölge Fiyat (π_i): Kısıt sağ tarafının 1 birim artışının Z* etkisi',
      ],
      stoppingCriterion:
        'Amaç satırında negatif indirgenmiş maliyet kalmadığında (tüm c̄_j ≥ 0) optimal köşe noktasına ulaşılmıştır.',
    },
    algorithmSteps: [
      'Aylak (s_i), artık (e_i) ve gerekirse yapay (a_i) değişkenler eklenerek standart forma geçilir.',
      '≥ veya = kısıtları varsa Faz 1 ile olurlu bir başlangıç köşe noktası bulunur.',
      'Faz 2 amaç satırından amaç fonksiyonunu en hızlı iyileştiren değişken temele seçilir.',
      'Minimum oran testi ile olurluluğu bozmadan temelden çıkacak değişken belirlenir ve pivot işlemi uygulanır.',
      'Tüm indirgenmiş maliyetler optimalite koşulunu sağladığında optimal nokta ve tüm kısıt gölge fiyatları okunur.',
    ],
    industrialApplications: [
      {
        sector: 'Üretim Planlama',
        problem: 'Ürün Karması (Product Mix) ve Kapasite Tahsisi',
        impact: 'Darboğaz kaynakların gölge fiyatlarının tespiti',
      },
      {
        sector: 'Gıda & Kimya',
        problem: 'En Düşük Maliyetli Karışım / Diyet Problemi',
        impact: 'Kalite ve besin kısıtları altında maliyet minimizasyonu',
      },
      {
        sector: 'Finans & Yatırım',
        problem: 'Sermaye Bütçeleme ve Portföy Dağılımı',
        impact: 'Risk ve likidite kısıtları altında getiri maksimizasyonu',
      },
    ],
    workedExampleNote:
      'Kendi amaç fonksiyonunuzu (Max/Min) ve kısıtlarınızı (≤, ≥, =) ekleyin; Simpleks algoritmasının köşe noktaları arasındaki hareketini grafikte ve tabloda adım adım takip edin.',
  },
];

/* ============================================================================
   PRESET INDUSTRIAL ENGINEERING SCENARIOS
   ============================================================================ */

export const CUTTING_STOCK_PRESETS: CuttingStockProblem[] = [
  {
    name: 'Kağıt Bobin Kesimi (Klasik Örnek)',
    description:
      '100 cm enindeki ana kağıt rulolarından üç farklı sipariş genişliğinin en az rulo sayısıyla kesilmesi.',
    rollWidth: 100,
    unit: 'cm',
    items: [
      { id: 'c1', label: 'Geniş Şerit (45 cm)', width: 45, demand: 97, color: '#1D4ED8' },
      { id: 'c2', label: 'Orta Şerit (36 cm)', width: 36, demand: 610, color: '#0284C7' },
      { id: 'c3', label: 'Standart Şerit (31 cm)', width: 31, demand: 395, color: '#059669' },
      { id: 'c4', label: 'Dar Şerit (14 cm)', width: 14, demand: 211, color: '#D97706' },
    ],
  },
  {
    name: 'Çelik Profil Doğrama (600 cm)',
    description:
      'İnşaat çelik atölyesinde 600 cm standart boy profillerin şantiye siparişlerine göre minimum fire ile kesimi.',
    rollWidth: 600,
    unit: 'cm',
    items: [
      { id: 's1', label: 'Kolon Parçası (240 cm)', width: 240, demand: 40, color: '#1D4ED8' },
      { id: 's2', label: 'Kiriş Parçası (185 cm)', width: 185, demand: 55, color: '#0284C7' },
      { id: 's3', label: 'Bağlantı (130 cm)', width: 130, demand: 70, color: '#059669' },
      { id: 's4', label: 'Destek (95 cm)', width: 95, demand: 65, color: '#D97706' },
    ],
  },
  {
    name: 'Alüminyum Rulo Sac (120 cm)',
    description:
      'Otomotiv yan sanayinde 120 cm alüminyum şeritlerin dilimleme hattı optimizasyonu.',
    rollWidth: 120,
    unit: 'cm',
    items: [
      { id: 'a1', label: 'Panel A (52 cm)', width: 52, demand: 120, color: '#1D4ED8' },
      { id: 'a2', label: 'Panel B (41 cm)', width: 41, demand: 180, color: '#0284C7' },
      { id: 'a3', label: 'Kuşak C (27 cm)', width: 27, demand: 240, color: '#059669' },
    ],
  },
];

export const BENDERS_PRESETS: BendersProblem[] = [
  {
    name: 'Ege & Marmara Dağıtım Ağı',
    description:
      '4 aday bölgesel aktarma deposu arasından hangilerinin açılacağına ve 4 büyük şehir pazarına sevkiyat akışına karar verilmesi.',
    facilities: [
      { id: 'f1', name: 'Bursa Deposu', fixedCost: 420, capacity: 130 },
      { id: 'f2', name: 'İzmir Deposu', fixedCost: 380, capacity: 120 },
      { id: 'f3', name: 'Eskişehir Deposu', fixedCost: 310, capacity: 100 },
      { id: 'f4', name: 'Manisa Deposu', fixedCost: 290, capacity: 90 },
    ],
    customers: [
      { id: 'm1', name: 'İstanbul', demand: 95 },
      { id: 'm2', name: 'Ankara', demand: 75 },
      { id: 'm3', name: 'Antalya', demand: 55 },
      { id: 'm4', name: 'Denizli', demand: 45 },
    ],
    transportCosts: [
      [3, 7, 11, 8],
      [9, 10, 7, 4],
      [6, 4, 8, 6],
      [8, 9, 8, 5],
    ],
  },
  {
    name: 'Soğuk Zincir Gıda Depoları',
    description:
      'Yüksek sabit kurulum maliyetli soğuk hava depolarının açılış ve bölge dağıtım maliyeti optimizasyonu.',
    facilities: [
      { id: 'sf1', name: 'Kocaeli Hub', fixedCost: 520, capacity: 150 },
      { id: 'sf2', name: 'Konya Hub', fixedCost: 340, capacity: 110 },
      { id: 'sf3', name: 'Adana Hub', fixedCost: 390, capacity: 130 },
    ],
    customers: [
      { id: 'sm1', name: 'Trakya', demand: 60 },
      { id: 'sm2', name: 'İç Anadolu', demand: 80 },
      { id: 'sm3', name: 'Çukurova', demand: 70 },
      { id: 'sm4', name: 'Karadeniz', demand: 40 },
    ],
    transportCosts: [
      [2, 7, 12, 6],
      [8, 3, 5, 8],
      [13, 6, 2, 11],
    ],
  },
];

export const LAGRANGIAN_PRESETS: LagrangianProblem[] = [
  {
    name: 'CNC Atölye İş-Makine Atama',
    description:
      '6 üretim işinin sıkı kapasite kısıtlı 3 CNC tezgahına en düşük toplam işlem maliyetiyle atanması (GAP).',
    machines: [
      { id: 'mc1', name: 'CNC-1 (Ekonomik)', capacity: 11 },
      { id: 'mc2', name: 'CNC-2 (Hassas)', capacity: 12 },
      { id: 'mc3', name: 'CNC-3 (Ağır İş)', capacity: 14 },
    ],
    jobs: [
      { id: 'j1', name: 'Dişli Mili' },
      { id: 'j2', name: 'Gövde Kapağı' },
      { id: 'j3', name: 'Türbin Flanşı' },
      { id: 'j4', name: 'Rulman Yatağı' },
      { id: 'j5', name: 'Valf Bloğu' },
      { id: 'j6', name: 'Bağlantı Pimi' },
    ],
    costs: [
      [10, 12, 14, 11, 13, 9],
      [15, 14, 18, 16, 15, 14],
      [21, 19, 17, 22, 18, 19],
    ],
    usages: [
      [5, 6, 7, 5, 6, 4],
      [5, 5, 6, 5, 5, 5],
      [6, 5, 5, 6, 5, 5],
    ],
    initialAlpha: 1.4,
    maxIterations: 25,
    halvingWindow: 4,
  },
  {
    name: 'Bulut Sunucu Görev Dağılımı',
    description:
      '5 büyük veri işleme görevinin CPU kapasitesi sınırlı 3 sunucu kümesine enerji maliyetini minimize ederek atanması.',
    machines: [
      { id: 'sv1', name: 'Küme A (Verimli)', capacity: 9 },
      { id: 'sv2', name: 'Küme B (Dengeli)', capacity: 10 },
      { id: 'sv3', name: 'Küme C (Yüksek Güç)', capacity: 11 },
    ],
    jobs: [
      { id: 't1', name: 'ETL Boru Hattı' },
      { id: 't2', name: 'Tahminleme' },
      { id: 't3', name: 'Rota Motoru' },
      { id: 't4', name: 'Stok Analizi' },
      { id: 't5', name: 'Kalite Görüşü' },
    ],
    costs: [
      [9, 11, 13, 10, 14],
      [14, 13, 16, 15, 17],
      [20, 18, 15, 19, 16],
    ],
    usages: [
      [5, 5, 6, 4, 6],
      [4, 5, 5, 5, 6],
      [5, 4, 5, 5, 5],
    ],
    initialAlpha: 1.5,
    maxIterations: 25,
    halvingWindow: 4,
  },
];

export const DANTZIG_WOLFE_PRESETS: DantzigWolfeProblem[] = [
  {
    name: 'İki Fabrikalı Ortak Hammadde Planlama',
    description:
      'Kocaeli ve İzmir fabrikalarının kendi yerel tezgah kapasiteleri altında ortak özel alaşım kotasını (180 ton) paylaşarak toplam kârı maksimize etmesi.',
    sharedResourceName: 'Ortak Özel Alaşım Kotası (ton)',
    sharedBudget: 180,
    plants: [
      {
        id: 'plantA',
        name: 'Fabrika A (Kocaeli)',
        productNames: ['x₁ (Pompa)', 'x₂ (Kompresör)'],
        profits: [45, 62],
        sharedUsage: [3, 5],
        localConstraints: [
          { label: 'Torna Kapasitesi', a1: 2, a2: 1, rhs: 70 },
          { label: 'Montaj Hattı', a1: 1, a2: 2, rhs: 64 },
        ],
      },
      {
        id: 'plantB',
        name: 'Fabrika B (İzmir)',
        productNames: ['x₃ (Valf)', 'x₄ (Aktüatör)'],
        profits: [38, 55],
        sharedUsage: [2, 4],
        localConstraints: [
          { label: 'Döküm Kapasitesi', a1: 1, a2: 2, rhs: 60 },
          { label: 'Test İstasyonu', a1: 2, a2: 1, rhs: 68 },
        ],
      },
    ],
  },
  {
    name: 'Karbon Kotası Altında Çok Tesisli Üretim',
    description:
      'İki üretim tesisinin toplam 120 ton CO₂ emisyon sınırı altında maksimum katkı payı planlaması.',
    sharedResourceName: 'Toplam Karbon Kotası (ton CO₂)',
    sharedBudget: 120,
    plants: [
      {
        id: 'carbonA',
        name: 'Tesis 1 (Metal)',
        productNames: ['x₁ (Standart)', 'x₂ (Hafif)'],
        profits: [50, 72],
        sharedUsage: [4, 3],
        localConstraints: [
          { label: 'Pres Hattı', a1: 1, a2: 1, rhs: 36 },
          { label: 'Boyahane', a1: 1, a2: 2, rhs: 54 },
        ],
      },
      {
        id: 'carbonB',
        name: 'Tesis 2 (Polimer)',
        productNames: ['x₃ (Enjeksiyon)', 'x₄ (Kompozit)'],
        profits: [42, 68],
        sharedUsage: [2, 5],
        localConstraints: [
          { label: 'Kalıplama', a1: 2, a2: 1, rhs: 50 },
          { label: 'Kürleme Fırını', a1: 1, a2: 2, rhs: 48 },
        ],
      },
    ],
  },
];

export const SIMPLEX_2D_PRESETS: { name: string; description: string; problem: LPProblem }[] = [
  {
    name: 'Ürün Karması (Kâr Maksimizasyonu)',
    description:
      'İki endüstriyel ürünün torna, freze ve kalite kontrol kapasiteleri altında kâr maksimizasyonu.',
    problem: {
      sense: 'max',
      variableNames: ['x1', 'x2'],
      objective: [40, 55],
      constraints: [
        { id: 'r1', label: 'Torna Süresi', coeffs: [2, 1], sign: '<=', rhs: 100 },
        { id: 'r2', label: 'Freze Süresi', coeffs: [1, 2], sign: '<=', rhs: 110 },
        { id: 'r3', label: 'Kalite Kontrol', coeffs: [1, 1], sign: '<=', rhs: 70 },
      ],
    },
  },
  {
    name: 'Hammadde Karışımı (Maliyet Minimizasyonu)',
    description:
      'Minimum dayanım ve alaşım oranlarını sağlayan en düşük maliyetli iki bileşenli hammadde karışımı.',
    problem: {
      sense: 'min',
      variableNames: ['x1', 'x2'],
      objective: [18, 24],
      constraints: [
        { id: 'm1', label: 'Karbon Oranı', coeffs: [3, 1], sign: '>=', rhs: 24 },
        { id: 'm2', label: 'Krom Oranı', coeffs: [1, 2], sign: '>=', rhs: 22 },
        { id: 'm3', label: 'Toplam Kütle', coeffs: [1, 1], sign: '>=', rhs: 15 },
        { id: 'm4', label: 'Üst Sınır x₁', coeffs: [1, 0], sign: '<=', rhs: 20 },
      ],
    },
  },
];
