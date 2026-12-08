import { Task, VirtualMachine, ContextSignals, SchedulerConfig } from '../database/types';

export class ContextAnalyzer {
  public static analyzeContext(
    task: Task,
    allVms: VirtualMachine[],
    feasibleVms: VirtualMachine[],
    predictions: Record<string, number>,
    config: SchedulerConfig
  ): ContextSignals {
    const activeVms = allVms.filter(v => v.status !== 'OFFLINE' && v.status !== 'MAINTENANCE');
    const totalCount = Math.max(1, activeVms.length);

    // 1. Cluster CPU Utilization [0, 1]
    const avgCpu = activeVms.reduce((acc, vm) => acc + vm.cpuUtilization, 0) / totalCount / 100;

    // 2. Cluster RAM Utilization [0, 1]
    const avgRam = activeVms.reduce((acc, vm) => acc + vm.ramUtilization, 0) / totalCount / 100;

    // 3. Queue Pressure [0, 1]
    const totalQueued = activeVms.reduce((acc, vm) => acc + vm.queueLength, 0);
    const totalCores = activeVms.reduce((acc, vm) => acc + vm.cpuCores, 0);
    const queuePressure = Math.min(1.0, totalQueued / Math.max(1, totalCores * 0.5));

    // 4. Overload Fraction [0, 1]
    const overloadedCount = activeVms.filter(v => v.status === 'OVERLOADED' || v.cpuUtilization >= 90).length;
    const overloadFraction = overloadedCount / totalCount;

    // 5. Energy Pressure [0, 1]
    const currentWatts = activeVms.reduce((acc, vm) => {
      const utilFrac = vm.cpuUtilization / 100;
      const dynamicWatts = (vm.energyRateWatts - vm.idleEnergyRateWatts) * utilFrac;
      return acc + vm.idleEnergyRateWatts + dynamicWatts;
    }, 0);
    const maxWatts = activeVms.reduce((acc, vm) => acc + vm.energyRateWatts, 0);
    const energyPressure = Math.min(1.0, currentWatts / Math.max(1, maxWatts));

    // 6. Cost Pressure [0, 1]
    const avgCostPerSec = activeVms.reduce((acc, vm) => acc + vm.costPerSecond, 0) / totalCount;
    // max nominal cost per second in catalogue is around $0.35/s
    const costPressure = Math.min(1.0, avgCostPerSec / 0.30);

    // 7. Composite Cluster Load L = a1*CPU + a2*RAM + a3*Queue + a4*Overload
    const { a1Cpu, a2Ram, a3Queue, a4Overload } = config.loadCoefficients;
    const clusterLoad = Math.min(
      1.0,
      a1Cpu * avgCpu +
      a2Ram * avgRam +
      a3Queue * queuePressure +
      a4Overload * overloadFraction
    );

    // 8. Laxity and Deadline Urgency Calculation
    // Find T_best (minimum predicted execution time across feasible VMs)
    let tBest = 10.0;
    if (feasibleVms.length > 0) {
      const times = feasibleVms.map(v => predictions[v.id] || 10.0);
      tBest = Math.min(...times);
    }
    tBest = Math.max(0.5, tBest);

    let laxity = 5.0; // default comfortable laxity
    let laxityCategory: ContextSignals['laxityCategory'] = 'FEASIBLE';
    let deadlineUrgency = 0.1;

    if (task.deadline) {
      const deadlineMs = new Date(task.deadline).getTime();
      const nowMs = Date.now();
      const remainingSeconds = Math.max(0, (deadlineMs - nowMs) / 1000);
      laxity = remainingSeconds / tBest;

      if (laxity < 1.0) {
        laxityCategory = 'IMPOSSIBLE';
      } else if (laxity < 2.5) {
        laxityCategory = 'AT_RISK';
      } else {
        laxityCategory = 'FEASIBLE';
      }

      // Normalized Urgency: U = clip((lambda_max - lambda_i) / (lambda_max - 1), 0, 1)
      const lambdaMax = 5.0;
      const rawU = (lambdaMax - laxity) / (lambdaMax - 1.0);
      deadlineUrgency = Math.max(0.0, Math.min(1.0, rawU));
    } else {
      // If no explicit deadline, infer from priority (priority 10 => higher urgency)
      deadlineUrgency = (task.priority - 1) / 9;
    }

    return {
      cpuUtilization: Number(avgCpu.toFixed(3)),
      ramUtilization: Number(avgRam.toFixed(3)),
      queuePressure: Number(queuePressure.toFixed(3)),
      overloadFraction: Number(overloadFraction.toFixed(3)),
      energyPressure: Number(energyPressure.toFixed(3)),
      costPressure: Number(costPressure.toFixed(3)),
      clusterLoad: Number(clusterLoad.toFixed(3)),
      deadlineUrgency: Number(deadlineUrgency.toFixed(3)),
      laxity: Number(laxity.toFixed(2)),
      laxityCategory,
    };
  }
}
