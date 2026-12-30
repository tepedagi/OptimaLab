import { solveLP } from './lpSimplex';

export interface FacilityNode {
  id: string;
  name: string;
  fixedCost: number;
  capacity: number;
}

export interface CustomerNode {
  id: string;
  name: string;
  demand: number;
}

export interface BendersProblem {
  name: string;
  description: string;
  facilities: FacilityNode[];
  customers: CustomerNode[];
  /** transportCosts[facilityIdx][customerIdx] */
  transportCosts: number[][];
}

export interface BendersCut {
  id: number;
  type: 'feasibility' | 'optimality';
  /** Feasibility: sum(coeffs[i] * y_i) >= rhs; Optimality: theta >= constant - sum(coeffs[i] * y_i) */
  constant: number;
  coeffs: number[];
  formulaText: string;
}

export interface BendersStep {
  iteration: number;
  openFacilities: number[]; // 0 or 1
  fixedCost: number;
  shippingCost: number | null;
  masterTheta: number;
  lowerBound: number;
  upperBound: number;
  gapPercent: number;
  flows: number[][]; // m x n
  generatedCut: BendersCut | null;
  allCutsCount: number;
  isOptimal: boolean;
  explanation: string;
}

export interface BendersResult {
  steps: BendersStep[];
  optimalFacilities: number[];
  optimalFlows: number[][];
  optimalCost: number;
  error?: string;
}

/**
 * Exact Benders Decomposition for Capacitated Facility Location Problem (CFLP):
 * min sum_i f_i y_i + sum_{i,j} c_{ij} x_{ij}
 * s.t. sum_j x_{ij} <= K_i y_i   (supply capacity)
 *      sum_i x_{ij} >= d_j       (customer demand)
 *      y_i in {0,1}, x_{ij} >= 0
 */
export function solveBendersDecomposition(
  problem: BendersProblem
): BendersResult {
  const { facilities, customers, transportCosts } = problem;
  const m = facilities.length;
  const n = customers.length;

  if (m === 0 || n === 0) {
    return {
      steps: [],
      optimalFacilities: [],
      optimalFlows: [],
      optimalCost: 0,
      error: 'En az bir tesis ve bir müşteri tanımlanmalıdır.',
    };
  }

  const totalDemand = customers.reduce((s, c) => s + c.demand, 0);
  const totalCapacity = facilities.reduce((s, f) => s + f.capacity, 0);
  if (totalCapacity < totalDemand - 1e-6) {
    return {
      steps: [],
      optimalFacilities: [],
      optimalFlows: [],
      optimalCost: 0,
      error: `Toplam tesis kapasitesi (${totalCapacity}) toplam müşteri talebinden (${totalDemand}) küçük olduğu için problem olurlu değil.`,
    };
  }

  const cuts: BendersCut[] = [];
  const steps: BendersStep[] = [];
  let bestUB = Infinity;
  let bestY: number[] = new Array(m).fill(1);
  let bestFlows: number[][] = Array.from({ length: m }, () =>
    new Array(n).fill(0)
  );

  // Solve Master Problem by exact binary enumeration (fast & exact for m <= 8)
  const solveMaster = (
    activeCuts: BendersCut[]
  ): { y: number[]; theta: number; obj: number } | null => {
    let bestMasterObj = Infinity;
    let chosenY: number[] | null = null;
    let chosenTheta = 0;

    const totalCombos = 1 << m;
    for (let mask = 0; mask < totalCombos; mask++) {
      const y = new Array<number>(m);
      for (let i = 0; i < m; i++) {
        y[i] = (mask >> i) & 1;
      }

      // Check feasibility cuts
      let feasible = true;
      let minTheta = 0;
      for (const cut of activeCuts) {
        if (cut.type === 'feasibility') {
          const lhs = cut.coeffs.reduce((s, coef, i) => s + coef * y[i], 0);
          if (lhs < cut.constant - 1e-6) {
            feasible = false;
            break;
          }
        } else {
          // theta >= constant - sum_i coeffs[i] * y_i
          const rhs =
            cut.constant -
            cut.coeffs.reduce((s, coef, i) => s + coef * y[i], 0);
          if (rhs > minTheta) minTheta = rhs;
        }
      }

      if (!feasible) continue;

      const fCost = facilities.reduce((s, f, i) => s + f.fixedCost * y[i], 0);
      const totalObj = fCost + minTheta;
      if (totalObj < bestMasterObj - 1e-7) {
        bestMasterObj = totalObj;
        chosenY = y;
        chosenTheta = minTheta;
      }
    }

    if (!chosenY) return null;
    return { y: chosenY, theta: chosenTheta, obj: bestMasterObj };
  };

  const maxIters = 20;

  for (let iter = 1; iter <= maxIters; iter++) {
    const masterSol = solveMaster(cuts);
    if (!masterSol) {
      return {
        steps,
        optimalFacilities: bestY,
        optimalFlows: bestFlows,
        optimalCost: bestUB,
        error: 'Ana problemde olurlu çözüm bulunamadı.',
      };
    }

    const { y, theta, obj: lowerBound } = masterSol;
    const fixedCost = facilities.reduce((s, f, i) => s + f.fixedCost * y[i], 0);
    const openCap = facilities.reduce((s, f, i) => s + f.capacity * y[i], 0);

    // Check Subproblem Feasibility
    if (openCap < totalDemand - 1e-6) {
      const coeffs = facilities.map((f) => f.capacity);
      const terms = facilities
        .map((f, i) => `${f.capacity}·y${i + 1}`)
        .join(' + ');
      const cut: BendersCut = {
        id: cuts.length + 1,
        type: 'feasibility',
        constant: totalDemand,
        coeffs,
        formulaText: `${terms} ≥ ${totalDemand}`,
      };
      cuts.push(cut);

      const openNames = facilities
        .filter((_, i) => y[i] === 1)
        .map((f) => f.name)
        .join(', ');

      steps.push({
        iteration: iter,
        openFacilities: [...y],
        fixedCost,
        shippingCost: null,
        masterTheta: theta,
        lowerBound,
        upperBound: bestUB,
        gapPercent:
          bestUB < Infinity && bestUB > 0
            ? Math.max(0, ((bestUB - lowerBound) / bestUB) * 100)
            : 100,
        flows: Array.from({ length: m }, () => new Array(n).fill(0)),
        generatedCut: cut,
        allCutsCount: cuts.length,
        isOptimal: false,
        explanation: `Ana Problem [${openNames || 'Hiçbiri'}] tesislerini seçti (Toplam kapasite: ${openCap} < Talep: ${totalDemand}). Alt problem olurlu değil! Ana probleme Benders Olurluluk Kesimi (Feasibility Cut #${cut.id}) eklendi: ${cut.formulaText}.`,
      });
      continue;
    }

    // Subproblem is feasible: Solve Transportation LP for given y
    // Variables: x_{i,j} for i=0..m-1, j=0..n-1 (index = i*n + j)
    const varNames: string[] = [];
    const objective: number[] = [];
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        varNames.push(`x${i + 1}_${j + 1}`);
        objective.push(transportCosts[i][j]);
      }
    }

    const constraints = [];
    // First m constraints: capacity sum_j x_{i,j} <= K_i * y_i
    for (let i = 0; i < m; i++) {
      const coeffs = new Array<number>(m * n).fill(0);
      for (let j = 0; j < n; j++) {
        coeffs[i * n + j] = 1;
      }
      constraints.push({
        id: `cap_${i}`,
        label: `Kapasite ${facilities[i].name}`,
        coeffs,
        sign: '<=' as const,
        rhs: facilities[i].capacity * y[i],
      });
    }
    // Next n constraints: demand sum_i x_{i,j} >= d_j
    for (let j = 0; j < n; j++) {
      const coeffs = new Array<number>(m * n).fill(0);
      for (let i = 0; i < m; i++) {
        coeffs[i * n + j] = 1;
      }
      constraints.push({
        id: `dem_${j}`,
        label: `Talep ${customers[j].name}`,
        coeffs,
        sign: '>=' as const,
        rhs: customers[j].demand,
      });
    }

    const subLP = solveLP({
      sense: 'min',
      variableNames: varNames,
      objective,
      constraints,
    });

    const shippingCost = subLP.objectiveValue;
    const totalCost = fixedCost + shippingCost;
    const flows: number[][] = Array.from({ length: m }, (_, i) =>
      Array.from({ length: n }, (_, j) => subLP.primal[i * n + j])
    );

    if (totalCost < bestUB - 1e-6) {
      bestUB = totalCost;
      bestY = [...y];
      bestFlows = flows.map((row) => [...row]);
    }

    // Extract duals for Benders Optimality Cut:
    // For min problem:
    // capacity constraint (<= K_i y_i) has dual alpha_i <= 0  => u_i = -alpha_i >= 0
    // demand constraint (>= d_j) has dual v_j >= 0
    // Strong duality: Q(y) = sum_j d_j v_j - sum_i K_i u_i y_i
    // Note: if a facility is closed (y_i = 0), its capacity constraint rhs is 0, so Simplex gives dual alpha_i <= 0 cleanly!
    const v = customers.map((_, j) => Math.max(0, subLP.duals[m + j]));
    const u = facilities.map((_, i) => {
      const dualFromLP = Math.max(0, -subLP.duals[i]);
      // Dual feasibility requires v_j - u_i <= c_ij  =>  u_i >= v_j - c_ij for all j.
      // For closed facilities (y_i = 0), setting u_i = max(0, max_j(v_j - c_ij)) yields
      // the tightest valid dual multiplier without changing Q(y) = sum d_j v_j - sum K_i u_i y_i.
      const minFeasibleU = Math.max(
        0,
        ...customers.map((__, j) => v[j] - transportCosts[i][j])
      );
      return y[i] === 0 ? minFeasibleU : Math.max(dualFromLP, minFeasibleU);
    });

    const constant = customers.reduce((s, c, j) => s + c.demand * v[j], 0);
    const coeffs = facilities.map((f, i) => f.capacity * u[i]);

    const gapPercent =
      bestUB > 0 ? Math.max(0, ((bestUB - lowerBound) / bestUB) * 100) : 0;

    // Check convergence: theta >= shippingCost - tol OR UB - LB <= tol
    const isOptimal =
      bestUB - lowerBound <= 1e-4 || theta >= shippingCost - 1e-4;

    const openNames = facilities
      .filter((_, i) => y[i] === 1)
      .map((f) => f.name)
      .join(', ');

    let cut: BendersCut | null = null;
    if (!isOptimal) {
      const yTerms = coeffs
        .map((c, i) => (c > 1e-3 ? `${c.toFixed(0)}·y${i + 1}` : null))
        .filter(Boolean)
        .join(' − ');
      cut = {
        id: cuts.length + 1,
        type: 'optimality',
        constant,
        coeffs,
        formulaText: `θ ≥ ${constant.toFixed(0)}${yTerms ? ` − (${yTerms.replace(/ − /g, ' + ')})` : ''}`,
      };
      cuts.push(cut);
    }

    const explanation = isOptimal
      ? `Yakınsama sağlandı! Alt Sınır (LB = ${lowerBound.toFixed(0)}) ile Üst Sınır (UB = ${bestUB.toFixed(0)}) eşitlendi (Boşluk = %0.00). Optimal tesis açılış planı: [${openNames}].`
      : `Ana Problem [${openNames}] tesislerini açtı (LB = ${lowerBound.toFixed(0)}, tahmin θ = ${theta.toFixed(0)}). Alt Problem gerçek taşıma maliyetini ${shippingCost.toFixed(0)} buldu (Toplam = ${totalCost.toFixed(0)}, En İyi UB = ${bestUB.toFixed(0)}). Alt problem dual değişkenlerinden Optimalite Kesimi #${cut!.id} üretildi.`;

    steps.push({
      iteration: iter,
      openFacilities: [...y],
      fixedCost,
      shippingCost,
      masterTheta: theta,
      lowerBound,
      upperBound: bestUB,
      gapPercent,
      flows,
      generatedCut: cut,
      allCutsCount: cuts.length,
      isOptimal,
      explanation,
    });

    if (isOptimal) break;
  }

  return {
    steps,
    optimalFacilities: bestY,
    optimalFlows: bestFlows,
    optimalCost: bestUB,
  };
}
