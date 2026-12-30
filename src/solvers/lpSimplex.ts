export type ConstraintSign = '<=' | '>=' | '=';

export interface LPConstraint {
  id: string;
  label: string;
  coeffs: number[];
  sign: ConstraintSign;
  rhs: number;
}

export interface LPProblem {
  sense: 'max' | 'min';
  variableNames: string[];
  objective: number[];
  constraints: LPConstraint[];
}

export interface SimplexStep {
  iteration: number;
  phase: 1 | 2;
  basisNames: string[];
  colNames: string[];
  tableau: number[][];
  enteringCol: number | null;
  leavingRow: number | null;
  primalPoint: number[];
  objectiveValue: number;
  explanation: string;
}

export interface LPResult {
  status: 'optimal' | 'infeasible' | 'unbounded';
  objectiveValue: number;
  primal: number[];
  duals: number[];
  steps: SimplexStep[];
}

const EPS = 1e-8;

/**
 * Exact Two-Phase Simplex LP solver.
 * Handles max/min, <=, >=, = constraints, and non-negative variables x >= 0.
 * Returns primal optimal values, exact constraint dual (shadow) prices, and step-by-step tableaus.
 */
export function solveLP(problem: LPProblem, recordSteps = false): LPResult {
  const n = problem.objective.length;
  const m = problem.constraints.length;

  // Convert to maximization internally: max c_int^T x
  const senseSign = problem.sense === 'max' ? 1 : -1;
  const cInt = problem.objective.map((v) => v * senseSign);

  // Normalize constraints so rhs >= 0
  const normConstraints = problem.constraints.map((con) => {
    if (con.rhs < -EPS) {
      const flippedSign: ConstraintSign =
        con.sign === '<=' ? '>=' : con.sign === '>=' ? '<=' : '=';
      return {
        ...con,
        coeffs: con.coeffs.map((v) => -v),
        sign: flippedSign,
        rhs: -con.rhs,
        flipped: true,
      };
    }
    return { ...con, flipped: false };
  });

  // Build column lists: decision vars, slack/surplus vars, artificial vars
  const colNames: string[] = [...problem.variableNames];
  const slackColForRow: number[] = new Array(m).fill(-1);
  const surplusColForRow: number[] = new Array(m).fill(-1);
  const artColForRow: number[] = new Array(m).fill(-1);
  const artCols: number[] = [];

  for (let i = 0; i < m; i++) {
    const sign = normConstraints[i].sign;
    if (sign === '<=') {
      slackColForRow[i] = colNames.length;
      colNames.push(`s${i + 1}`);
    } else if (sign === '>=') {
      surplusColForRow[i] = colNames.length;
      colNames.push(`e${i + 1}`);
    }
  }

  for (let i = 0; i < m; i++) {
    const sign = normConstraints[i].sign;
    if (sign === '>=' || sign === '=') {
      artColForRow[i] = colNames.length;
      artCols.push(colNames.length);
      colNames.push(`a${i + 1}`);
    }
  }

  const totalCols = colNames.length;
  // Tableau has m constraint rows + 1 objective row (row m). Last column (totalCols) is RHS.
  const tableau: number[][] = Array.from({ length: m + 1 }, () =>
    new Array(totalCols + 1).fill(0)
  );
  const basis: number[] = new Array(m).fill(-1);

  for (let i = 0; i < m; i++) {
    const con = normConstraints[i];
    for (let j = 0; j < n; j++) {
      tableau[i][j] = con.coeffs[j] ?? 0;
    }
    if (slackColForRow[i] !== -1) {
      tableau[i][slackColForRow[i]] = 1;
      basis[i] = slackColForRow[i];
    }
    if (surplusColForRow[i] !== -1) {
      tableau[i][surplusColForRow[i]] = -1;
    }
    if (artColForRow[i] !== -1) {
      tableau[i][artColForRow[i]] = 1;
      basis[i] = artColForRow[i];
    }
    tableau[i][totalCols] = con.rhs;
  }

  const steps: SimplexStep[] = [];
  let iterCounter = 0;

  const extractPrimal = (tab: number[][], bas: number[]): number[] => {
    const x = new Array(n).fill(0);
    for (let i = 0; i < m; i++) {
      if (bas[i] >= 0 && bas[i] < n) {
        x[bas[i]] = Math.max(0, tab[i][totalCols]);
      }
    }
    return x;
  };

  const computeActualObjective = (x: number[]): number =>
    x.reduce((acc, xi, idx) => acc + xi * problem.objective[idx], 0);

  const pivot = (tab: number[][], bas: number[], r: number, c: number) => {
    const pVal = tab[r][c];
    for (let j = 0; j <= totalCols; j++) {
      tab[r][j] /= pVal;
    }
    for (let i = 0; i <= m; i++) {
      if (i === r) continue;
      const factor = tab[i][c];
      if (Math.abs(factor) > 1e-12) {
        for (let j = 0; j <= totalCols; j++) {
          tab[i][j] -= factor * tab[r][j];
        }
      }
    }
    bas[r] = c;
  };

  const runSimplexLoop = (
    tab: number[][],
    bas: number[],
    activeColLimit: number,
    phase: 1 | 2
  ): 'optimal' | 'unbounded' => {
    const maxIters = 250;
    for (let step = 0; step < maxIters; step++) {
      // Bland's rule / most negative reduced cost in objective row (row m)
      // Objective row stores (c_B^T B^-1 A - c^T), so negative value improves max objective
      let enteringCol = -1;
      let mostNeg = -EPS;
      for (let j = 0; j < activeColLimit; j++) {
        if (tab[m][j] < mostNeg) {
          mostNeg = tab[m][j];
          enteringCol = j;
        }
      }

      if (enteringCol === -1) {
        if (recordSteps) {
          const x = extractPrimal(tab, bas);
          steps.push({
            iteration: iterCounter++,
            phase,
            basisNames: bas.map((b) => colNames[b] ?? '?'),
            colNames: colNames.slice(0, activeColLimit),
            tableau: tab.map((row) => [
              ...row.slice(0, activeColLimit),
              row[totalCols],
            ]),
            enteringCol: null,
            leavingRow: null,
            primalPoint: x,
            objectiveValue: computeActualObjective(x),
            explanation:
              phase === 1
                ? 'Faz 1 tamamlandı: Olurlu başlangıç temel çözümü bulundu.'
                : 'Optimalite koşulu sağlandı: Amaç satırında iyileştirme yapacak negatif indirgenmiş maliyet kalmadı.',
          });
        }
        return 'optimal';
      }

      // Minimum ratio test
      let leavingRow = -1;
      let minRatio = Infinity;
      for (let i = 0; i < m; i++) {
        const aij = tab[i][enteringCol];
        if (aij > EPS) {
          const ratio = tab[i][totalCols] / aij;
          if (ratio < minRatio - 1e-11) {
            minRatio = ratio;
            leavingRow = i;
          } else if (Math.abs(ratio - minRatio) <= 1e-11 && leavingRow !== -1) {
            // Bland tie-breaking: smallest basis index leaves
            if (bas[i] < bas[leavingRow]) {
              leavingRow = i;
            }
          }
        }
      }

      if (leavingRow === -1) {
        return 'unbounded';
      }

      if (recordSteps) {
        const x = extractPrimal(tab, bas);
        steps.push({
          iteration: iterCounter++,
          phase,
          basisNames: bas.map((b) => colNames[b] ?? '?'),
          colNames: colNames.slice(0, activeColLimit),
          tableau: tab.map((row) => [
            ...row.slice(0, activeColLimit),
            row[totalCols],
          ]),
          enteringCol,
          leavingRow,
          primalPoint: x,
          objectiveValue: computeActualObjective(x),
          explanation: `${phase === 1 ? '[Faz 1] ' : ''}Temele giren değişken: ${colNames[enteringCol]} (indirgenmiş maliyet = ${tab[m][enteringCol].toFixed(2)}). Minimum oran testi ile temelden çıkan: ${colNames[bas[leavingRow]]} (oran = ${minRatio.toFixed(2)}).`,
        });
      }

      pivot(tab, bas, leavingRow, enteringCol);
    }
    return 'optimal';
  };

  // Phase 1 if artificial variables exist
  if (artCols.length > 0) {
    // Maximize -sum(a_i)  => row m starts with +1 at artificial columns
    for (const ac of artCols) {
      tableau[m][ac] = 1;
    }
    // Eliminate basic artificial variables from row m
    for (let i = 0; i < m; i++) {
      if (artColForRow[i] !== -1) {
        for (let j = 0; j <= totalCols; j++) {
          tableau[m][j] -= tableau[i][j];
        }
      }
    }

    runSimplexLoop(tableau, basis, totalCols, 1);

    // Check feasibility: Phase 1 objective (-sum a_i) is stored in tableau[m][totalCols]
    if (Math.abs(tableau[m][totalCols]) > 1e-5) {
      return {
        status: 'infeasible',
        objectiveValue: NaN,
        primal: new Array(n).fill(0),
        duals: new Array(m).fill(0),
        steps,
      };
    }

    // Pivot out any artificial variable remaining in basis at zero level
    const nonArtLimit = totalCols - artCols.length;
    for (let i = 0; i < m; i++) {
      if (basis[i] >= nonArtLimit) {
        for (let j = 0; j < nonArtLimit; j++) {
          if (Math.abs(tableau[i][j]) > EPS) {
            pivot(tableau, basis, i, j);
            break;
          }
        }
      }
    }
  }

  // Phase 2: Set real objective row: Z - c_int^T x = 0  => -c_int in row m
  const nonArtLimit = totalCols - artCols.length;
  tableau[m].fill(0);
  for (let j = 0; j < n; j++) {
    tableau[m][j] = -cInt[j];
  }
  // Eliminate current basic variables from Phase 2 objective row
  for (let i = 0; i < m; i++) {
    const bCol = basis[i];
    if (bCol >= 0 && bCol < n) {
      const coeff = tableau[m][bCol];
      if (Math.abs(coeff) > EPS) {
        for (let j = 0; j <= totalCols; j++) {
          tableau[m][j] -= coeff * tableau[i][j];
        }
      }
    }
  }

  const p2Status = runSimplexLoop(tableau, basis, nonArtLimit, 2);
  if (p2Status === 'unbounded') {
    return {
      status: 'unbounded',
      objectiveValue: problem.sense === 'max' ? Infinity : -Infinity,
      primal: extractPrimal(tableau, basis),
      duals: new Array(m).fill(0),
      steps,
    };
  }

  const primal = extractPrimal(tableau, basis);
  const objectiveValue = computeActualObjective(primal);

  // Extract dual (shadow) prices for original constraints!
  // For max problem, shadow price y_i = dZ*/db_i:
  // - If normalized row had slack s_i (+1): tableau[m][s_i] = c_B^T B^-1 e_i = y_i (for max)
  // - If normalized row had surplus e_i (-1): tableau[m][e_i] = -y_i => y_i = -tableau[m][e_i]
  // - If normalized row had artificial a_i (+1) and was '=': tableau[m][a_i] was maintained if we track it.
  // Let's also compute exact duals via solving B^T y = c_B if needed, or reading directly from columns!
  // Wait: in Phase 2, we eliminated basic variables across ALL columns up to totalCols (including artificial columns!).
  // Because artCol starts as +e_i (identity column), after row operations tableau[m][artCol] = c_B^T B^-1 e_i!
  const duals = new Array(m).fill(0);
  for (let i = 0; i < m; i++) {
    let yMax = 0;
    if (slackColForRow[i] !== -1) {
      yMax = tableau[m][slackColForRow[i]];
    } else if (surplusColForRow[i] !== -1) {
      yMax = -tableau[m][surplusColForRow[i]];
    } else if (artColForRow[i] !== -1) {
      yMax = tableau[m][artColForRow[i]];
    }
    // Convert from internal max objective back to user sense (max or min)
    // If problem was 'min', Z_min = -Z_max => dZ_min/db_i = -dZ_max/db_i
    let dualVal = yMax * senseSign;
    if (normConstraints[i].flipped) {
      dualVal = -dualVal;
    }
    duals[i] = Math.abs(dualVal) < 1e-9 ? 0 : dualVal;
  }

  return {
    status: 'optimal',
    objectiveValue,
    primal,
    duals,
    steps,
  };
}

export interface Point2D {
  x: number;
  y: number;
}

export interface FeasibleRegion2D {
  vertices: Point2D[];
  bounds: { maxX: number; maxY: number };
}

/**
 * Computes ordered vertices of the 2D feasible polygon (with x >= 0, y >= 0)
 * for interactive SVG plotting.
 */
export function compute2DFeasibleRegion(problem: LPProblem): FeasibleRegion2D {
  if (problem.objective.length !== 2) {
    return { vertices: [], bounds: { maxX: 10, maxY: 10 } };
  }

  // Build half-planes: a*x + b*y <= c
  interface HalfPlane {
    a: number;
    b: number;
    c: number;
  }
  const planes: HalfPlane[] = [
    { a: -1, b: 0, c: 0 }, // x >= 0
    { a: 0, b: -1, c: 0 }, // y >= 0
  ];

  // Estimate reasonable plotting box
  let maxX = 8;
  let maxY = 8;

  for (const con of problem.constraints) {
    const a = con.coeffs[0] ?? 0;
    const b = con.coeffs[1] ?? 0;
    const rhs = con.rhs;
    if (Math.abs(a) > EPS && rhs / a > 0 && rhs / a < 1000) {
      maxX = Math.max(maxX, rhs / a);
    }
    if (Math.abs(b) > EPS && rhs / b > 0 && rhs / b < 1000) {
      maxY = Math.max(maxY, rhs / b);
    }

    if (con.sign === '<=') {
      planes.push({ a, b, c: rhs });
    } else if (con.sign === '>=') {
      planes.push({ a: -a, b: -b, c: -rhs });
    } else {
      planes.push({ a, b, c: rhs });
      planes.push({ a: -a, b: -b, c: -rhs });
    }
  }

  const capX = maxX * 1.25;
  const capY = maxY * 1.25;

  // Add viewport bounding box so unbounded regions still draw cleanly
  const allPlanes: HalfPlane[] = [
    ...planes,
    { a: 1, b: 0, c: capX },
    { a: 0, b: 1, c: capY },
  ];

  const isFeasible = (p: Point2D) =>
    allPlanes.every((hp) => hp.a * p.x + hp.b * p.y <= hp.c + 1e-6);

  const candidates: Point2D[] = [];
  for (let i = 0; i < allPlanes.length; i++) {
    for (let j = i + 1; j < allPlanes.length; j++) {
      const p1 = allPlanes[i];
      const p2 = allPlanes[j];
      const det = p1.a * p2.b - p2.a * p1.b;
      if (Math.abs(det) > 1e-9) {
        const x = (p1.c * p2.b - p2.c * p1.b) / det;
        const y = (p1.a * p2.c - p2.a * p1.c) / det;
        const pt = { x, y };
        if (isFeasible(pt)) {
          const exists = candidates.some(
            (q) => Math.hypot(q.x - pt.x, q.y - pt.y) < 1e-5
          );
          if (!exists) candidates.push(pt);
        }
      }
    }
  }

  if (candidates.length === 0) {
    return { vertices: [], bounds: { maxX: capX, maxY: capY } };
  }

  // Sort counterclockwise around centroid
  const cx = candidates.reduce((s, p) => s + p.x, 0) / candidates.length;
  const cy = candidates.reduce((s, p) => s + p.y, 0) / candidates.length;
  candidates.sort(
    (p1, p2) => Math.atan2(p1.y - cy, p1.x - cx) - Math.atan2(p2.y - cy, p2.x - cx)
  );

  // Refine bounds from actual vertices
  const vxMax = Math.max(...candidates.map((v) => v.x), 4);
  const vyMax = Math.max(...candidates.map((v) => v.y), 4);

  return {
    vertices: candidates,
    bounds: {
      maxX: Math.min(capX, Math.max(vxMax * 1.25, 6)),
      maxY: Math.min(capY, Math.max(vyMax * 1.25, 6)),
    },
  };
}
