import { DynamicWeights, GaChromosome } from '../../database/types';
import { DynamicWeightCalculator } from '../DynamicWeightCalculator';

export const BASE_WEIGHT_KEYS: (keyof DynamicWeights)[] = [
  'time',
  'utilization',
  'loadBalance',
  'energy',
  'cost',
  'deadline',
];

export const CONTEXT_SIGNAL_NAMES = [
  'clusterLoad',
  'energyPressure',
  'costPressure',
  'deadlineUrgency',
  'queuePressure',
  'overloadFraction',
];

export const CHROMOSOME_LENGTH = 6 + 36; // 6 base weights + 36 sensitivity matrix couplings (6x6)
export const SENSITIVITY_MIN = -1.50;
export const SENSITIVITY_MAX = 2.00;
export const BASE_WEIGHT_MIN = 0.05;
export const BASE_WEIGHT_MAX = 0.50;

export interface RngInterface {
  next(): number;
  nextRange(min: number, max: number): number;
  nextGaussian?(mean?: number, stdDev?: number): number;
}

export class ChromosomeEngine {
  /**
   * Decodes a 42-gene array into valid baseWeights and a 6x6 sensitivity matrix
   */
  public static decode(genes: number[]): {
    baseWeights: DynamicWeights;
    sensitivityMatrix: Record<string, number[]>;
  } {
    if (genes.length !== CHROMOSOME_LENGTH) {
      throw new Error(`Invalid chromosome length: expected ${CHROMOSOME_LENGTH}, got ${genes.length}`);
    }

    // 1. Decode and normalize 6 base weights
    const rawWeights: Record<string, number> = {};
    for (let i = 0; i < 6; i++) {
      const key = BASE_WEIGHT_KEYS[i];
      // Bound between 0.05 and 0.50
      const val = Math.max(BASE_WEIGHT_MIN, Math.min(BASE_WEIGHT_MAX, genes[i]));
      rawWeights[key] = isNaN(val) ? 0.166 : val;
    }

    const sumWeights = Object.values(rawWeights).reduce((a, b) => a + b, 0) || 1.0;
    const baseWeights: DynamicWeights = {
      time: Number((rawWeights.time / sumWeights).toFixed(4)),
      utilization: Number((rawWeights.utilization / sumWeights).toFixed(4)),
      loadBalance: Number((rawWeights.loadBalance / sumWeights).toFixed(4)),
      energy: Number((rawWeights.energy / sumWeights).toFixed(4)),
      cost: Number((rawWeights.cost / sumWeights).toFixed(4)),
      deadline: Number((rawWeights.deadline / sumWeights).toFixed(4)),
    };

    // 2. Decode 36 coupling coefficients B_km
    const sensitivityMatrix: Record<string, number[]> = {};
    let geneIdx = 6;

    for (let r = 0; r < 6; r++) {
      const rowKey = BASE_WEIGHT_KEYS[r];
      const row: number[] = [];
      for (let c = 0; c < 6; c++) {
        let val = genes[geneIdx++];
        if (isNaN(val) || !isFinite(val)) {
          val = 0.0;
        }
        val = Math.max(SENSITIVITY_MIN, Math.min(SENSITIVITY_MAX, val));
        row.push(Number(val.toFixed(4)));
      }
      sensitivityMatrix[rowKey] = row;
    }

    return { baseWeights, sensitivityMatrix };
  }

  /**
   * Encodes baseWeights and a 6x6 sensitivityMatrix into a flat 42-gene array
   */
  public static encode(
    baseWeights: DynamicWeights,
    sensitivityMatrix: Record<string, number[]>
  ): number[] {
    const genes: number[] = [];

    // 6 base weights
    for (const key of BASE_WEIGHT_KEYS) {
      genes.push(baseWeights[key]);
    }

    // 36 B_matrix values
    const defaultMatrix = DynamicWeightCalculator.getDefaultBMatrix();
    for (const key of BASE_WEIGHT_KEYS) {
      const row = sensitivityMatrix[key] || defaultMatrix[key] || [0, 0, 0, 0, 0, 0];
      for (let c = 0; c < 6; c++) {
        genes.push(row[c] ?? 0.0);
      }
    }

    return genes;
  }

  /**
   * Constructs chromosome from baseline empirical parameters
   */
  public static createBaselineChromosome(): GaChromosome {
    const baseWeights: DynamicWeights = {
      time: 0.25,
      utilization: 0.20,
      loadBalance: 0.20,
      energy: 0.15,
      cost: 0.10,
      deadline: 0.10,
    };
    const sensitivityMatrix = DynamicWeightCalculator.getDefaultBMatrix();
    const genes = this.encode(baseWeights, sensitivityMatrix);

    return {
      genes,
      baseWeights,
      sensitivityMatrix,
    };
  }

  /**
   * Generates a randomized chromosome perturbed around baseline bounds
   */
  public static createRandomChromosome(rng: RngInterface): GaChromosome {
    const defaultMatrix = DynamicWeightCalculator.getDefaultBMatrix();
    const genes: number[] = [];

    // 6 base weights randomly perturbed around 0.166
    for (let i = 0; i < 6; i++) {
      genes.push(rng.nextRange(0.08, 0.40));
    }

    // 36 sensitivity coupling values perturbed around empirical defaults
    for (let r = 0; r < 6; r++) {
      const rowKey = BASE_WEIGHT_KEYS[r];
      const baseRow = defaultMatrix[rowKey] || [0, 0, 0, 0, 0, 0];
      for (let c = 0; c < 6; c++) {
        // Perturb baseline +/- 0.4
        const defaultVal = baseRow[c] || 0.0;
        const perturbed = defaultVal + rng.nextRange(-0.35, 0.35);
        genes.push(Math.max(SENSITIVITY_MIN, Math.min(SENSITIVITY_MAX, perturbed)));
      }
    }

    const { baseWeights, sensitivityMatrix } = this.decode(genes);
    return {
      genes: this.encode(baseWeights, sensitivityMatrix),
      baseWeights,
      sensitivityMatrix,
    };
  }

  /**
   * Validates chromosome genes against hard integrity constraints
   */
  public static validate(genes: number[]): boolean {
    if (!genes || genes.length !== CHROMOSOME_LENGTH) return false;
    for (const g of genes) {
      if (typeof g !== 'number' || isNaN(g) || !isFinite(g)) return false;
    }
    return true;
  }
}
