import {
  Task,
  VirtualMachine,
  DynamicWeights,
  CandidateVmEvaluation,
  TaskProfile
} from '../database/types';

export class MultiObjectiveScorer {
  public static evaluateCandidates(
    task: Task,
    profile: TaskProfile,
    candidateVms: VirtualMachine[],
    predictions: Record<string, number>,
    weights: DynamicWeights,
    allVms: VirtualMachine[]
  ): {
    evaluations: CandidateVmEvaluation[];
    bestCandidate: CandidateVmEvaluation;
    bestVm: VirtualMachine;
    reason: string;
  } {
    if (candidateVms.length === 0) {
      throw new Error('Cannot evaluate empty candidate VM set');
    }

    const meanClusterUtil =
      allVms.reduce((acc, v) => acc + v.cpuUtilization, 0) / Math.max(1, allVms.length);

    // 1. Compute raw objective criteria for each candidate VM
    const rawMetrics = candidateVms.map(vm => {
      const predTime = predictions[vm.id] || 10.0;
      // Queue delay: existing queue tasks multiplied by avg task duration estimate
      const queueDelay = vm.queueLength * (predTime * 0.45);
      const estFinishTime = predTime + queueDelay;

      // Post-allocation utilization impact
      const addedUtil = (task.cpuRequirement / vm.cpuCores) * 60;
      const projectedCpuUtil = Math.min(100, vm.cpuUtilization + addedUtil);

      // Load imbalance impact: absolute deviation from mean
      const loadImbalance = Math.abs(projectedCpuUtil - meanClusterUtil);

      // Energy consumption in Joules = (idleWatts + dynamicWatts * (util/100)) * predTime
      const utilFrac = projectedCpuUtil / 100;
      const currentWatts = vm.idleEnergyRateWatts + (vm.energyRateWatts - vm.idleEnergyRateWatts) * utilFrac;
      const energyJoules = currentWatts * predTime;

      // Cost in USD = predTime * costPerSecond
      const costUsd = predTime * vm.costPerSecond;

      // Deadline Tardiness: how many seconds past deadline
      let deadlineTardiness = 0;
      if (task.deadline) {
        const deadlineSecondsFromNow = (new Date(task.deadline).getTime() - Date.now()) / 1000;
        if (estFinishTime > deadlineSecondsFromNow) {
          deadlineTardiness = estFinishTime - Math.max(0, deadlineSecondsFromNow);
        }
      }

      return {
        vm,
        predTime,
        estFinishTime,
        projectedCpuUtil,
        loadImbalance,
        energyJoules,
        costUsd,
        deadlineTardiness,
      };
    });

    // Helper to extract min and max for an objective across candidates
    const getRange = (values: number[]) => {
      const min = Math.min(...values);
      const max = Math.max(...values);
      return { min, max };
    };

    const timeRange = getRange(rawMetrics.map(m => m.estFinishTime));
    const utilRange = getRange(rawMetrics.map(m => m.projectedCpuUtil));
    const imbalanceRange = getRange(rawMetrics.map(m => m.loadImbalance));
    const energyRange = getRange(rawMetrics.map(m => m.energyJoules));
    const costRange = getRange(rawMetrics.map(m => m.costUsd));
    const tardinessRange = getRange(rawMetrics.map(m => m.deadlineTardiness));

    // Normalize: n_k(j) = (x_max - x_j) / (x_max - x_min), if x_max == x_min => 1.0
    const normalize = (val: number, min: number, max: number): number => {
      if (Math.abs(max - min) < 1e-6) return 1.0;
      return Math.max(0.0, Math.min(1.0, (max - val) / (max - min)));
    };

    // 2. Compute normalized scores and weighted sum
    const evaluations: CandidateVmEvaluation[] = rawMetrics.map(m => {
      const nTime = normalize(m.estFinishTime, timeRange.min, timeRange.max);
      const nUtil = normalize(m.projectedCpuUtil, utilRange.min, utilRange.max);
      const nImbalance = normalize(m.loadImbalance, imbalanceRange.min, imbalanceRange.max);
      const nEnergy = normalize(m.energyJoules, energyRange.min, energyRange.max);
      const nCost = normalize(m.costUsd, costRange.min, costRange.max);
      const nDeadline = normalize(m.deadlineTardiness, tardinessRange.min, tardinessRange.max);

      const compositeScore =
        weights.time * nTime +
        weights.utilization * nUtil +
        weights.loadBalance * nImbalance +
        weights.energy * nEnergy +
        weights.cost * nCost +
        weights.deadline * nDeadline;

      return {
        vmId: m.vm.id,
        vmName: m.vm.name,
        predictedExecutionTime: Number(m.predTime.toFixed(2)),
        estimatedFinishTime: Number(m.estFinishTime.toFixed(2)),
        cpuUtilizationImpact: Number(m.projectedCpuUtil.toFixed(1)),
        loadImbalanceMetric: Number(m.loadImbalance.toFixed(2)),
        energyJoules: Number(m.energyJoules.toFixed(1)),
        costUsd: Number(m.costUsd.toFixed(4)),
        deadlineTardiness: Number(m.deadlineTardiness.toFixed(2)),
        normalizedScores: {
          time: Number(nTime.toFixed(3)),
          utilization: Number(nUtil.toFixed(3)),
          loadBalance: Number(nImbalance.toFixed(3)),
          energy: Number(nEnergy.toFixed(3)),
          cost: Number(nCost.toFixed(3)),
          deadline: Number(nDeadline.toFixed(3)),
        },
        compositeScore: Number(compositeScore.toFixed(4)),
      };
    });

    // 3. Select Best VM: argmax Score(j)
    evaluations.sort((a, b) => b.compositeScore - a.compositeScore);
    const bestCandidate = evaluations[0];
    const bestVm = candidateVms.find(v => v.id === bestCandidate.vmId)!;

    const reason =
      `Selected ${bestVm.name} (${bestVm.id}) with highest multi-objective score of ${bestCandidate.compositeScore.toFixed(4)} ` +
      `[Est Time: ${bestCandidate.predictedExecutionTime}s, Energy: ${bestCandidate.energyJoules}J, Cost: $${bestCandidate.costUsd}, ` +
      `Time Weight: ${weights.time}, Energy Weight: ${weights.energy}]. Satisfied all hard constraints.`;

    return {
      evaluations,
      bestCandidate,
      bestVm,
      reason,
    };
  }
}
