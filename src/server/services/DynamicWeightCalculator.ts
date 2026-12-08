import { DynamicWeights, ContextSignals, SchedulerConfig, WeightingMode } from '../database/types';

export class DynamicWeightCalculator {
  /**
   * Sensitivity Coupling Matrix B_km:
   * Rows k: [TIME, UTILIZATION, LOAD_BALANCE, ENERGY, COST, DEADLINE]
   * Columns m: [clusterLoad, energyPressure, costPressure, deadlineUrgency, queuePressure, overloadFraction]
   */
  public static readonly B_MATRIX: Record<string, number[]> = {
    time:        [ 0.40, -0.20, -0.15,  0.85,  0.50,  0.30],
    utilization: [ 0.35, -0.10, -0.10, -0.10,  0.25, -0.20],
    loadBalance: [ 0.60, -0.05, -0.05,  0.10,  0.65,  0.75],
    energy:      [-0.20,  0.90,  0.15, -0.40, -0.10,  0.10],
    cost:        [-0.15,  0.15,  0.85, -0.30, -0.10, -0.05],
    deadline:    [ 0.20, -0.30, -0.20,  1.40,  0.40,  0.25],
  };

  public static getDefaultBMatrix(): Record<string, number[]> {
    return {
      time: [...this.B_MATRIX.time],
      utilization: [...this.B_MATRIX.utilization],
      loadBalance: [...this.B_MATRIX.loadBalance],
      energy: [...this.B_MATRIX.energy],
      cost: [...this.B_MATRIX.cost],
      deadline: [...this.B_MATRIX.deadline],
    };
  }

  public static calculateWeights(
    signals: ContextSignals,
    config: SchedulerConfig,
    overrideMode?: WeightingMode
  ): DynamicWeights {
    const mode = overrideMode || config.weightingMode || 'DYNAMIC';

    if (mode === 'FIXED') {
      return { ...config.baseWeights };
    }

    if (mode === 'RANDOM') {
      const raw = {
        time: Math.random() + 0.1,
        utilization: Math.random() + 0.1,
        loadBalance: Math.random() + 0.1,
        energy: Math.random() + 0.1,
        cost: Math.random() + 0.1,
        deadline: Math.random() + 0.1,
      };
      const sum = Object.values(raw).reduce((a, b) => a + b, 0);
      return {
        time: Number((raw.time / sum).toFixed(3)),
        utilization: Number((raw.utilization / sum).toFixed(3)),
        loadBalance: Number((raw.loadBalance / sum).toFixed(3)),
        energy: Number((raw.energy / sum).toFixed(3)),
        cost: Number((raw.cost / sum).toFixed(3)),
        deadline: Number((raw.deadline / sum).toFixed(3)),
      };
    }

    // DYNAMIC MODE:
    const s = [
      signals.clusterLoad,
      signals.energyPressure,
      signals.costPressure,
      signals.deadlineUrgency,
      signals.queuePressure,
      signals.overloadFraction,
    ];

    const base = config.baseWeights;
    const bMatrix = config.customBMatrix || this.B_MATRIX;
    const dot = (weights: number[]) => weights.reduce((acc, val, idx) => acc + val * s[idx], 0);

    // Compute unnormalized w'_k = w0_k * exp(sum(B_km * s_m))
    const raw = {
      time: base.time * Math.exp(dot(bMatrix.time || this.B_MATRIX.time)),
      utilization: base.utilization * Math.exp(dot(bMatrix.utilization || this.B_MATRIX.utilization)),
      loadBalance: base.loadBalance * Math.exp(dot(bMatrix.loadBalance || this.B_MATRIX.loadBalance)),
      energy: base.energy * Math.exp(dot(bMatrix.energy || this.B_MATRIX.energy)),
      cost: base.cost * Math.exp(dot(bMatrix.cost || this.B_MATRIX.cost)),
      deadline: base.deadline * Math.exp(dot(bMatrix.deadline || this.B_MATRIX.deadline)),
    };

    // First normalization pass
    let total = Object.values(raw).reduce((acc, v) => acc + v, 0);
    let normalized = {
      time: raw.time / total,
      utilization: raw.utilization / total,
      loadBalance: raw.loadBalance / total,
      energy: raw.energy / total,
      cost: raw.cost / total,
      deadline: raw.deadline / total,
    };

    // Apply lower and upper bounds
    const minW = config.minWeight || 0.05;
    const maxW = config.maxWeight || 0.50;

    normalized.time = Math.max(minW, Math.min(maxW, normalized.time));
    normalized.utilization = Math.max(minW, Math.min(maxW, normalized.utilization));
    normalized.loadBalance = Math.max(minW, Math.min(maxW, normalized.loadBalance));
    normalized.energy = Math.max(minW, Math.min(maxW, normalized.energy));
    normalized.cost = Math.max(minW, Math.min(maxW, normalized.cost));
    normalized.deadline = Math.max(minW, Math.min(maxW, normalized.deadline));

    // Renormalize so sum is exactly 1.0
    total = Object.values(normalized).reduce((acc, v) => acc + v, 0);

    return {
      time: Number((normalized.time / total).toFixed(3)),
      utilization: Number((normalized.utilization / total).toFixed(3)),
      loadBalance: Number((normalized.loadBalance / total).toFixed(3)),
      energy: Number((normalized.energy / total).toFixed(3)),
      cost: Number((normalized.cost / total).toFixed(3)),
      deadline: Number((normalized.deadline / total).toFixed(3)),
    };
  }
}
