export interface MachineResource {
  id: string;
  name: string;
  capacity: number;
}

export interface JobItem {
  id: string;
  name: string;
}

export interface LagrangianProblem {
  name: string;
  description: string;
  machines: MachineResource[];
  jobs: JobItem[];
  /** cost[machineIdx][jobIdx] */
  costs: number[][];
  /** resourceUsage[machineIdx][jobIdx] */
  usages: number[][];
  /** Subgradient parameters */
  initialAlpha: number;
  maxIterations: number;
  halvingWindow: number;
}

export interface LagrangianStep {
  iteration: number;
  multipliers: number[];
  assignment: number[]; // assignment[jobIdx] = machineIdx
  machineLoads: number[];
  subgradient: number[]; // g_i = load_i - capacity_i
  lagrangianBound: number; // L(lambda)
  bestLowerBound: number;
  upperBound: number;
  gapPercent: number;
  stepSize: number;
  alpha: number;
  isFeasibleAssignment: boolean;
  explanation: string;
}

export interface LagrangianResult {
  steps: LagrangianStep[];
  bestLowerBound: number;
  bestUpperBound: number;
  bestFeasibleAssignment: number[] | null;
  bestGapPercent: number;
  error?: string;
}

/**
 * Greedy Lagrangian Repair Heuristic:
 * Given a relaxed assignment that may violate machine capacities,
 * repairs overloaded machines by moving jobs to the cheapest machine with remaining capacity.
 */
function repairAssignmentToFeasible(
  initialAssign: number[],
  machines: MachineResource[],
  jobs: JobItem[],
  costs: number[][],
  usages: number[][]
): { assignment: number[]; cost: number } | null {
  const m = machines.length;
  const n = jobs.length;
  const assign = [...initialAssign];
  const loads = new Array<number>(m).fill(0);

  for (let j = 0; j < n; j++) {
    loads[assign[j]] += usages[assign[j]][j];
  }

  // Try to repair overloaded machines iteratively
  for (let pass = 0; pass < n * 3; pass++) {
    const overloadedIdx = loads.findIndex(
      (load, i) => load > machines[i].capacity + 1e-9
    );
    if (overloadedIdx === -1) {
      const totalCost = assign.reduce((s, mi, j) => s + costs[mi][j], 0);
      return { assignment: assign, cost: totalCost };
    }

    // Find best move of a job currently on overloadedIdx to another machine with room
    let bestMove: { job: number; target: number; deltaCost: number } | null =
      null;
    for (let j = 0; j < n; j++) {
      if (assign[j] !== overloadedIdx) continue;
      for (let target = 0; target < m; target++) {
        if (target === overloadedIdx) continue;
        if (loads[target] + usages[target][j] <= machines[target].capacity + 1e-9) {
          const delta = costs[target][j] - costs[overloadedIdx][j];
          if (!bestMove || delta < bestMove.deltaCost) {
            bestMove = { job: j, target, deltaCost: delta };
          }
        }
      }
    }

    if (bestMove) {
      const { job, target } = bestMove;
      loads[overloadedIdx] -= usages[overloadedIdx][job];
      loads[target] += usages[target][job];
      assign[job] = target;
    } else {
      break;
    }
  }

  // Fallback: constructive greedy by minimum regret / tightness
  const order = jobs.map((_, j) => j);
  order.sort((a, b) => {
    const minA = Math.min(...machines.map((_, i) => usages[i][a]));
    const minB = Math.min(...machines.map((_, i) => usages[i][b]));
    return minB - minA;
  });

  const remCap = machines.map((mc) => mc.capacity);
  const greedyAssign = new Array<number>(n).fill(-1);
  for (const j of order) {
    let bestM = -1;
    let bestC = Infinity;
    for (let i = 0; i < m; i++) {
      if (usages[i][j] <= remCap[i] + 1e-9 && costs[i][j] < bestC) {
        bestC = costs[i][j];
        bestM = i;
      }
    }
    if (bestM === -1) return null;
    greedyAssign[j] = bestM;
    remCap[bestM] -= usages[bestM][j];
  }

  const totalCost = greedyAssign.reduce((s, mi, j) => s + costs[mi][j], 0);
  return { assignment: greedyAssign, cost: totalCost };
}

/**
 * Solves the Generalized Assignment Problem (GAP) via Lagrangian Relaxation
 * (relaxing machine capacity constraints) + Polyak Subgradient Optimization.
 */
export function solveLagrangianRelaxation(
  problem: LagrangianProblem
): LagrangianResult {
  const { machines, jobs, costs, usages } = problem;
  const m = machines.length;
  const n = jobs.length;

  if (m === 0 || n === 0) {
    return {
      steps: [],
      bestLowerBound: 0,
      bestUpperBound: 0,
      bestFeasibleAssignment: null,
      bestGapPercent: 0,
      error: 'En az bir makine ve bir iş tanımlanmalıdır.',
    };
  }

  let lambda = new Array<number>(m).fill(0);
  let alpha = Math.max(0.05, Math.min(2.0, problem.initialAlpha));
  const maxIters = Math.max(5, Math.min(60, problem.maxIterations));
  const halvingWindow = Math.max(2, problem.halvingWindow);

  let bestLB = -Infinity;
  let bestUB = Infinity;
  let bestFeasibleAssignment: number[] | null = null;
  let noImproveCount = 0;

  // Initial feasible seed
  const seedAssign = jobs.map((_, j) => {
    let bi = 0;
    for (let i = 1; i < m; i++) {
      if (costs[i][j] < costs[bi][j]) bi = i;
    }
    return bi;
  });
  const initialRepaired = repairAssignmentToFeasible(
    seedAssign,
    machines,
    jobs,
    costs,
    usages
  );
  if (initialRepaired) {
    bestUB = initialRepaired.cost;
    bestFeasibleAssignment = initialRepaired.assignment;
  }

  const steps: LagrangianStep[] = [];

  for (let iter = 1; iter <= maxIters; iter++) {
    // 1. Solve relaxed subproblem:
    // L(lambda) = sum_j min_i (c_{ij} + lambda_i * r_{ij}) - sum_i lambda_i * b_i
    const assignment = new Array<number>(n).fill(0);
    const machineLoads = new Array<number>(m).fill(0);
    let sumMinJobCost = 0;

    for (let j = 0; j < n; j++) {
      let bestM = 0;
      let bestPenalized = costs[0][j] + lambda[0] * usages[0][j];
      for (let i = 1; i < m; i++) {
        const val = costs[i][j] + lambda[i] * usages[i][j];
        if (val < bestPenalized - 1e-9) {
          bestPenalized = val;
          bestM = i;
        }
      }
      assignment[j] = bestM;
      machineLoads[bestM] += usages[bestM][j];
      sumMinJobCost += bestPenalized;
    }

    const penaltyOffset = lambda.reduce(
      (s, li, i) => s + li * machines[i].capacity,
      0
    );
    const lagrangianBound = sumMinJobCost - penaltyOffset;

    // 2. Compute subgradient g_i = load_i - capacity_i
    const subgradient = machines.map(
      (mc, i) => machineLoads[i] - mc.capacity
    );
    const isFeasibleAssignment = subgradient.every((g) => g <= 1e-9);

    // Update Best Lower Bound
    if (lagrangianBound > bestLB + 1e-6) {
      bestLB = lagrangianBound;
      noImproveCount = 0;
    } else {
      noImproveCount++;
    }

    // 3. Try Lagrangian Repair Heuristic for Primal Upper Bound
    if (isFeasibleAssignment) {
      const exactCost = assignment.reduce((s, mi, j) => s + costs[mi][j], 0);
      if (exactCost < bestUB - 1e-6) {
        bestUB = exactCost;
        bestFeasibleAssignment = [...assignment];
      }
    } else {
      const repaired = repairAssignmentToFeasible(
        assignment,
        machines,
        jobs,
        costs,
        usages
      );
      if (repaired && repaired.cost < bestUB - 1e-6) {
        bestUB = repaired.cost;
        bestFeasibleAssignment = repaired.assignment;
      }
    }

    // 4. Polyak step size
    const normSq = subgradient.reduce((s, g) => s + g * g, 0);
    const effectiveUB =
      bestUB < Infinity ? bestUB : Math.max(lagrangianBound + 20, lagrangianBound * 1.2);
    const stepSize =
      normSq > 1e-9 && effectiveUB > lagrangianBound
        ? (alpha * (effectiveUB - lagrangianBound)) / normSq
        : 0;

    const gapPercent =
      bestUB < Infinity && bestUB > 0
        ? Math.max(0, ((bestUB - bestLB) / bestUB) * 100)
        : 100;

    const violatedList = machines
      .map((mc, i) =>
        subgradient[i] > 0 ? `${mc.name} (+${subgradient[i].toFixed(0)})` : null
      )
      .filter(Boolean)
      .join(', ');

    const explanation = isFeasibleAssignment
      ? `Lagrange çözümü tüm makine kapasitelerini sağladı! L(λ) = ${lagrangianBound.toFixed(2)}, Primal UB = ${bestUB.toFixed(2)}. Çarpanlar sabitleniyor.`
      : `λ = [${lambda.map((l) => l.toFixed(2)).join(', ')}] ile ayrıştırılmış iş atamaları çözüldü (L(λ) = ${lagrangianBound.toFixed(2)}). Kapasite aşımı: ${violatedList}. Polyak adım boyu t = ${stepSize.toFixed(3)} ile ihlal edilen makinelerin ceza çarpanları artırıldı.`;

    steps.push({
      iteration: iter,
      multipliers: [...lambda],
      assignment,
      machineLoads,
      subgradient,
      lagrangianBound,
      bestLowerBound: bestLB,
      upperBound: bestUB,
      gapPercent,
      stepSize,
      alpha,
      isFeasibleAssignment,
      explanation,
    });

    // Termination if dual gap closed or zero subgradient norm
    if (gapPercent < 0.05 || (isFeasibleAssignment && bestUB - lagrangianBound < 1e-4)) {
      break;
    }

    // Update multipliers: lambda_i^{k+1} = max(0, lambda_i^k + t_k * g_i)
    lambda = lambda.map((li, i) => Math.max(0, li + stepSize * subgradient[i]));

    // Halve alpha if no improvement
    if (noImproveCount >= halvingWindow) {
      alpha *= 0.5;
      noImproveCount = 0;
    }
  }

  return {
    steps,
    bestLowerBound: bestLB,
    bestUpperBound: bestUB,
    bestFeasibleAssignment,
    bestGapPercent:
      bestUB < Infinity && bestUB > 0
        ? Math.max(0, ((bestUB - bestLB) / bestUB) * 100)
        : 100,
  };
}
