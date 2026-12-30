import { compute2DFeasibleRegion, Point2D, solveLP } from './lpSimplex';

export interface PlantBlock {
  id: string;
  name: string;
  productNames: [string, string];
  profits: [number, number];
  /** Linking resource consumption per unit of [product1, product2] */
  sharedUsage: [number, number];
  /** Local constraints: a1*x1 + a2*x2 <= rhs */
  localConstraints: {
    label: string;
    a1: number;
    a2: number;
    rhs: number;
  }[];
}

export interface DantzigWolfeProblem {
  name: string;
  description: string;
  sharedResourceName: string;
  sharedBudget: number;
  plants: [PlantBlock, PlantBlock];
}

export interface ExtremeProposal {
  id: string;
  plantIndex: 0 | 1;
  point: Point2D;
  profit: number;
  sharedUse: number;
}

export interface DantzigWolfeStep {
  iteration: number;
  proposals: ExtremeProposal[];
  weights: number[]; // lambda_p
  rmpObjective: number;
  upperBound: number;
  sharedDualPrice: number; // pi
  convexityDuals: [number, number]; // mu_1, mu_2
  plantSolutions: [Point2D, Point2D]; // current convex combination x^(k)
  subproblemBestPoints: [Point2D, Point2D];
  subproblemReducedProfits: [number, number];
  addedProposals: ExtremeProposal[];
  isOptimal: boolean;
  explanation: string;
}

export interface DantzigWolfeResult {
  steps: DantzigWolfeStep[];
  polytopeVertices: [Point2D[], Point2D[]];
  polytopeBounds: [{ maxX: number; maxY: number }, { maxX: number; maxY: number }];
  optimalObjective: number;
  optimalPlantPoints: [Point2D, Point2D];
  error?: string;
}

/**
 * Exact Dantzig-Wolfe Decomposition for 2-Block Block-Angular Production Planning:
 * max  c1^T x1 + c2^T x2
 * s.t. d1^T x1 + d2^T x2 <= B   (Linking constraint)
 *      x1 in P1,  x2 in P2      (Independent local polytopes)
 */
export function solveDantzigWolfe(
  problem: DantzigWolfeProblem
): DantzigWolfeResult {
  const [p1, p2] = problem.plants;

  const getRegion = (plant: PlantBlock) =>
    compute2DFeasibleRegion({
      sense: 'max',
      variableNames: plant.productNames,
      objective: plant.profits,
      constraints: plant.localConstraints.map((lc, idx) => ({
        id: `${plant.id}_${idx}`,
        label: lc.label,
        coeffs: [lc.a1, lc.a2],
        sign: '<=' as const,
        rhs: lc.rhs,
      })),
    });

  const reg1 = getRegion(p1);
  const reg2 = getRegion(p2);

  if (reg1.vertices.length === 0 || reg2.vertices.length === 0) {
    return {
      steps: [],
      polytopeVertices: [[], []],
      polytopeBounds: [reg1.bounds, reg2.bounds],
      optimalObjective: 0,
      optimalPlantPoints: [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
      ],
      error: 'Fabrika alt problemlerinden biri için olurlu bölge boş.',
    };
  }

  const evalPlant = (plantIdx: 0 | 1, pt: Point2D): ExtremeProposal => {
    const pl = problem.plants[plantIdx];
    return {
      id: '',
      plantIndex: plantIdx,
      point: { x: pt.x, y: pt.y },
      profit: pl.profits[0] * pt.x + pl.profits[1] * pt.y,
      sharedUse: pl.sharedUsage[0] * pt.x + pl.sharedUsage[1] * pt.y,
    };
  };

  // Start with origin (0,0) as guaranteed feasible initial extreme point for each plant
  const proposals: ExtremeProposal[] = [
    { ...evalPlant(0, { x: 0, y: 0 }), id: 'A1' },
    { ...evalPlant(1, { x: 0, y: 0 }), id: 'B1' },
  ];

  const countByPlant: [number, number] = [1, 1];
  const steps: DantzigWolfeStep[] = [];
  let bestUB = Infinity;

  const maxIters = 15;
  for (let iter = 1; iter <= maxIters; iter++) {
    // Build Restricted Master Problem:
    // max sum_p profit_p * lambda_p
    // s.t. sum_p sharedUse_p * lambda_p <= sharedBudget   (row 0: linking dual pi)
    //      sum_{p in Plant1} lambda_p = 1                 (row 1: convexity dual mu_1)
    //      sum_{p in Plant2} lambda_p = 1                 (row 2: convexity dual mu_2)
    const rmp = solveLP({
      sense: 'max',
      variableNames: proposals.map((p) => p.id),
      objective: proposals.map((p) => p.profit),
      constraints: [
        {
          id: 'linking',
          label: problem.sharedResourceName,
          coeffs: proposals.map((p) => p.sharedUse),
          sign: '<=',
          rhs: problem.sharedBudget,
        },
        {
          id: 'conv_0',
          label: 'Dışbükeylik Fabrika 1',
          coeffs: proposals.map((p) => (p.plantIndex === 0 ? 1 : 0)),
          sign: '=',
          rhs: 1,
        },
        {
          id: 'conv_1',
          label: 'Dışbükeylik Fabrika 2',
          coeffs: proposals.map((p) => (p.plantIndex === 1 ? 1 : 0)),
          sign: '=',
          rhs: 1,
        },
      ],
    });

    if (rmp.status !== 'optimal') {
      return {
        steps,
        polytopeVertices: [reg1.vertices, reg2.vertices],
        polytopeBounds: [reg1.bounds, reg2.bounds],
        optimalObjective: 0,
        optimalPlantPoints: [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ],
        error: 'Dantzig-Wolfe Ana Problemi çözülemedi.',
      };
    }

    const pi = Math.max(0, rmp.duals[0]);
    const mu1 = rmp.duals[1];
    const mu2 = rmp.duals[2];

    // Reconstruct current convex combinations x^(1), x^(2)
    const plantSols: [Point2D, Point2D] = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ];
    proposals.forEach((prop, idx) => {
      const w = rmp.primal[idx];
      plantSols[prop.plantIndex].x += w * prop.point.x;
      plantSols[prop.plantIndex].y += w * prop.point.y;
    });

    // Solve Subproblem 1 and Subproblem 2 over their exact polytope vertices:
    // max (c_k - pi * d_k)^T x_k - mu_k
    const solveSub = (
      plantIdx: 0 | 1,
      vertices: Point2D[],
      mu: number
    ): { bestPoint: Point2D; reducedProfit: number } => {
      const pl = problem.plants[plantIdx];
      let bestPt = vertices[0];
      let bestVal = -Infinity;
      for (const v of vertices) {
        const profit = pl.profits[0] * v.x + pl.profits[1] * v.y;
        const shared = pl.sharedUsage[0] * v.x + pl.sharedUsage[1] * v.y;
        const reduced = profit - pi * shared - mu;
        if (reduced > bestVal + 1e-9) {
          bestVal = reduced;
          bestPt = v;
        }
      }
      return { bestPoint: bestPt, reducedProfit: bestVal };
    };

    const sub1 = solveSub(0, reg1.vertices, mu1);
    const sub2 = solveSub(1, reg2.vertices, mu2);

    // Exact Lagrangian/DW Upper Bound: Z_RMP + max(0, rc1) + max(0, rc2)
    const iterUB =
      rmp.objectiveValue +
      Math.max(0, sub1.reducedProfit) +
      Math.max(0, sub2.reducedProfit);
    if (iterUB < bestUB) bestUB = iterUB;

    const addedProposals: ExtremeProposal[] = [];
    const alreadyExists = (plantIdx: 0 | 1, pt: Point2D) =>
      proposals.some(
        (p) =>
          p.plantIndex === plantIdx &&
          Math.hypot(p.point.x - pt.x, p.point.y - pt.y) < 1e-4
      );

    if (sub1.reducedProfit > 1e-4 && !alreadyExists(0, sub1.bestPoint)) {
      countByPlant[0]++;
      addedProposals.push({
        ...evalPlant(0, sub1.bestPoint),
        id: `A${countByPlant[0]}`,
      });
    }
    if (sub2.reducedProfit > 1e-4 && !alreadyExists(1, sub2.bestPoint)) {
      countByPlant[1]++;
      addedProposals.push({
        ...evalPlant(1, sub2.bestPoint),
        id: `B${countByPlant[1]}`,
      });
    }

    const isOptimal = addedProposals.length === 0;

    const explanation = isOptimal
      ? `Her iki fabrika alt probleminde de pozitif indirgenmiş kâr (rc₁ = ${sub1.reducedProfit.toFixed(2)}, rc₂ = ${sub2.reducedProfit.toFixed(2)} ≤ 0) kalmadı. Dantzig-Wolfe dışbükey bileşimi global optimuma ulaştı (Z* = ${rmp.objectiveValue.toFixed(2)}).`
      : `Ortak kaynak gölge fiyatı π = ${pi.toFixed(2)} ile alt problemler fiyatlandırıldı. ${addedProposals
          .map(
            (ap) =>
              `${problem.plants[ap.plantIndex].name} yeni aşırı nokta önerisi ${ap.id} = (${ap.point.x.toFixed(1)}, ${ap.point.y.toFixed(1)}) sundu`
          )
          .join('; ')}. Öneriler Ana Probleme eklendi.`;

    steps.push({
      iteration: iter,
      proposals: proposals.map((p) => ({ ...p, point: { ...p.point } })),
      weights: [...rmp.primal],
      rmpObjective: rmp.objectiveValue,
      upperBound: bestUB,
      sharedDualPrice: pi,
      convexityDuals: [mu1, mu2],
      plantSolutions: [
        { ...plantSols[0] },
        { ...plantSols[1] },
      ],
      subproblemBestPoints: [sub1.bestPoint, sub2.bestPoint],
      subproblemReducedProfits: [sub1.reducedProfit, sub2.reducedProfit],
      addedProposals,
      isOptimal,
      explanation,
    });

    if (isOptimal) break;

    for (const np of addedProposals) {
      proposals.push(np);
    }
  }

  const last = steps[steps.length - 1];
  return {
    steps,
    polytopeVertices: [reg1.vertices, reg2.vertices],
    polytopeBounds: [reg1.bounds, reg2.bounds],
    optimalObjective: last ? last.rmpObjective : 0,
    optimalPlantPoints: last
      ? last.plantSolutions
      : [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ],
  };
}
