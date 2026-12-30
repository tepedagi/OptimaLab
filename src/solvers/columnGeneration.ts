import { solveLP } from './lpSimplex';

export interface CuttingOrderItem {
  id: string;
  label: string;
  width: number;
  demand: number;
  color: string;
}

export interface CuttingStockProblem {
  name: string;
  description: string;
  rollWidth: number;
  unit: string;
  items: CuttingOrderItem[];
}

export interface CuttingPattern {
  id: number;
  counts: number[];
  usedWidth: number;
  waste: number;
}

export interface ColumnGenStep {
  iteration: number;
  patterns: CuttingPattern[];
  patternUsage: number[];
  lpObjective: number;
  roundedIntegerRolls: number;
  dualPrices: number[];
  pricingObj: number;
  reducedCost: number;
  candidatePattern: CuttingPattern | null;
  accepted: boolean;
  isOptimal: boolean;
  explanation: string;
}

export interface ColumnGenResult {
  steps: ColumnGenStep[];
  finalLpObjective: number;
  finalIntegerRolls: number;
  totalWastePercent: number;
  activePatterns: { pattern: CuttingPattern; count: number; lpCount: number }[];
  error?: string;
}

/**
 * Solves the Unbounded Knapsack Pricing Subproblem:
 * max sum_i (pi_i * a_i)  s.t.  sum_i (w_i * a_i) <= W,  a_i >= 0 integer
 */
function solveUnboundedKnapsack(
  widths: number[],
  profits: number[],
  capacity: number
): { maxProfit: number; counts: number[] } {
  const W = Math.floor(capacity);
  const n = widths.length;
  const dp = new Array<number>(W + 1).fill(0);
  const choice = new Array<number>(W + 1).fill(-1);

  for (let w = 1; w <= W; w++) {
    dp[w] = dp[w - 1];
    choice[w] = -1;
    for (let i = 0; i < n; i++) {
      const wi = Math.round(widths[i]);
      if (wi > 0 && wi <= w && profits[i] > 1e-9) {
        const val = dp[w - wi] + profits[i];
        if (val > dp[w] + 1e-9) {
          dp[w] = val;
          choice[w] = i;
        }
      }
    }
  }

  const counts = new Array<number>(n).fill(0);
  let rem = W;
  while (rem > 0) {
    const idx = choice[rem];
    if (idx === -1) {
      rem -= 1;
    } else {
      counts[idx] += 1;
      rem -= Math.round(widths[idx]);
    }
  }

  return { maxProfit: dp[W], counts };
}

export function solveColumnGeneration(
  problem: CuttingStockProblem
): ColumnGenResult {
  const { rollWidth, items } = problem;
  if (items.length === 0 || rollWidth <= 0) {
    return {
      steps: [],
      finalLpObjective: 0,
      finalIntegerRolls: 0,
      totalWastePercent: 0,
      activePatterns: [],
      error: 'Geçerli rulo genişliği ve en az bir sipariş kalemi girilmelidir.',
    };
  }

  const invalidItem = items.find((it) => it.width <= 0 || it.width > rollWidth);
  if (invalidItem) {
    return {
      steps: [],
      finalLpObjective: 0,
      finalIntegerRolls: 0,
      totalWastePercent: 0,
      activePatterns: [],
      error: `"${invalidItem.label}" genişliği (${invalidItem.width} ${problem.unit}) ana rulo genişliğinden (${rollWidth} ${problem.unit}) büyük veya geçersiz.`,
    };
  }

  const n = items.length;
  // Initial homogeneous patterns: as many of item i as fit in rollWidth
  const patterns: CuttingPattern[] = items.map((it, idx) => {
    const counts = new Array<number>(n).fill(0);
    counts[idx] = Math.floor(rollWidth / it.width);
    const usedWidth = counts[idx] * it.width;
    return {
      id: idx + 1,
      counts,
      usedWidth,
      waste: rollWidth - usedWidth,
    };
  });

  const steps: ColumnGenStep[] = [];
  const maxIterations = 25;

  for (let iter = 1; iter <= maxIterations; iter++) {
    // Solve Restricted Master Problem (RMP)
    // min sum_p x_p   s.t.  sum_p a_{i,p} x_p >= d_i, x_p >= 0
    const rmp = solveLP({
      sense: 'min',
      variableNames: patterns.map((p) => `P${p.id}`),
      objective: patterns.map(() => 1),
      constraints: items.map((it, i) => ({
        id: it.id,
        label: it.label,
        coeffs: patterns.map((p) => p.counts[i]),
        sign: '>=',
        rhs: it.demand,
      })),
    });

    if (rmp.status !== 'optimal') {
      return {
        steps,
        finalLpObjective: 0,
        finalIntegerRolls: 0,
        totalWastePercent: 0,
        activePatterns: [],
        error: 'Kısıtlı Ana Problem (RMP) çözülemedi.',
      };
    }

    const dualPrices = rmp.duals.map((d) => Math.max(0, d));
    const roundedIntegerRolls = rmp.primal.reduce(
      (sum, val) => sum + Math.ceil(val - 1e-7),
      0
    );

    // Solve Pricing Subproblem (Unbounded Knapsack)
    const pricing = solveUnboundedKnapsack(
      items.map((it) => it.width),
      dualPrices,
      rollWidth
    );
    const reducedCost = 1 - pricing.maxProfit;

    const usedWidth = pricing.counts.reduce(
      (s, c, idx) => s + c * items[idx].width,
      0
    );
    const candidatePattern: CuttingPattern = {
      id: patterns.length + 1,
      counts: pricing.counts,
      usedWidth,
      waste: rollWidth - usedWidth,
    };

    const isDuplicate = patterns.some((p) =>
      p.counts.every((c, idx) => c === candidatePattern.counts[idx])
    );

    const isOptimal = reducedCost >= -1e-5 || isDuplicate;
    const accepted = !isOptimal;

    const patternDesc = candidatePattern.counts
      .map((c, idx) => (c > 0 ? `${c}×${items[idx].width}${problem.unit}` : null))
      .filter(Boolean)
      .join(' + ');

    const explanation = isOptimal
      ? `Fiyatlandırma alt problemi maksimum değeri ${pricing.maxProfit.toFixed(3)} olarak buldu (İndirgenmiş Maliyet c̄ = ${reducedCost.toFixed(4)} ≥ 0). Daha iyi yeni bir kesim deseni üretilemediği için LP optimumuna ulaşıldı.`
      : `RMP dual fiyatları π = [${dualPrices.map((d) => d.toFixed(2)).join(', ')}] ile Sırt Çantası alt problemi çözüldü. Yeni desen [${patternDesc}] bulundu (Fire: ${candidatePattern.waste}${problem.unit}). İndirgenmiş maliyet c̄ = 1 − ${pricing.maxProfit.toFixed(3)} = ${reducedCost.toFixed(3)} < 0 olduğu için P${candidatePattern.id} sütunu ana probleme eklendi.`;

    steps.push({
      iteration: iter,
      patterns: patterns.map((p) => ({ ...p, counts: [...p.counts] })),
      patternUsage: [...rmp.primal],
      lpObjective: rmp.objectiveValue,
      roundedIntegerRolls,
      dualPrices,
      pricingObj: pricing.maxProfit,
      reducedCost,
      candidatePattern,
      accepted,
      isOptimal,
      explanation,
    });

    if (isOptimal) {
      break;
    }

    patterns.push(candidatePattern);
  }

  const lastStep = steps[steps.length - 1];
  const activePatterns = lastStep.patterns
    .map((p, idx) => ({
      pattern: p,
      lpCount: lastStep.patternUsage[idx],
      count: Math.ceil(lastStep.patternUsage[idx] - 1e-7),
    }))
    .filter((entry) => entry.lpCount > 1e-5);

  const totalDemandWidth = items.reduce(
    (s, it) => s + it.width * it.demand,
    0
  );
  const totalRollMaterial = lastStep.roundedIntegerRolls * rollWidth;
  const totalWastePercent =
    totalRollMaterial > 0
      ? ((totalRollMaterial - totalDemandWidth) / totalRollMaterial) * 100
      : 0;

  return {
    steps,
    finalLpObjective: lastStep.lpObjective,
    finalIntegerRolls: lastStep.roundedIntegerRolls,
    totalWastePercent,
    activePatterns,
  };
}
