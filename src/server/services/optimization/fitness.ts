import {
  GaChromosome,
  ScenarioType,
  SchedulerConfig,
  VirtualMachine,
  Task,
  ExperimentResults,
} from '../../database/types';
import { db } from '../../database/db';
import { ExperimentRunner } from '../ExperimentRunner';
import { BaselineSchedulers } from '../BaselineSchedulers';
import { WorkloadProfiler } from '../WorkloadProfiler';

export interface FitnessWeights {
  makespan: number; // default 0.25
  waitingTime: number; // default 0.15
  deadlineViolation: number; // default 0.25
  energy: number; // default 0.15
  cost: number; // default 0.10
  loadImbalance: number; // default 0.10
}

export const DEFAULT_FITNESS_WEIGHTS: FitnessWeights = {
  makespan: 0.25,
  waitingTime: 0.15,
  deadlineViolation: 0.25,
  energy: 0.15,
  cost: 0.10,
  loadImbalance: 0.10,
};

export class FitnessEngine {
  /**
   * Reference normalizers derived from typical 30-task cluster runs
   */
  private static readonly REF_VALUES = {
    makespan: 80.0,           // Expected ~50-100s
    waitingTime: 12.0,        // Expected ~5-15s
    energyJoules: 150000.0,   // Expected ~100-200kJ
    costUsd: 10.0,            // Expected ~5-15 USD
    loadImbalance: 0.40,      // Expected ~0.2-0.5
  };

  /**
   * Evaluates a chromosome on a specific workload and returns real simulation metrics
   */
  public static evaluateOnWorkload(
    chromosome: GaChromosome,
    tasks: Task[],
    baseConfig: SchedulerConfig
  ): ExperimentResults {
    // Clone initial VM states to guarantee isolated, pristine conditions
    const initialVms: VirtualMachine[] = db.getVirtualMachines().map(vm => ({
      ...vm,
      cpuUtilization: 10.0,
      ramUtilization: 15.0,
      queueLength: 0,
      activeTaskCount: 0,
      status: 'AVAILABLE',
      available: true,
      currentTaskId: null,
    }));

    // Configure temporary scheduler config with candidate chromosome parameters
    const candidateConfig: SchedulerConfig = {
      ...baseConfig,
      baseWeights: { ...chromosome.baseWeights },
      customBMatrix: { ...chromosome.sensitivityMatrix },
      weightingMode: 'DYNAMIC',
    };

    let simTime = 0.0;
    const vmQueues: Record<string, { finishTime: number; task: Task }[]> = {};
    for (const vm of initialVms) {
      vmQueues[vm.id] = [];
    }

    const decisionTimes: number[] = [];
    const executionTimes: number[] = [];
    const waitingTimes: number[] = [];
    let deadlineViolations = 0;
    let totalEnergyJoules = 0;
    let totalCostUsd = 0;

    for (const task of tasks) {
      const taskArrivalSec = (new Date(task.arrivalTime).getTime() - new Date(tasks[0].arrivalTime).getTime()) / 1000;
      simTime = Math.max(simTime, taskArrivalSec);

      // Clean finished tasks at current simulation time
      for (const vm of initialVms) {
        vmQueues[vm.id] = vmQueues[vm.id].filter(q => q.finishTime > simTime);
        vm.queueLength = vmQueues[vm.id].length;
        vm.activeTaskCount = vm.queueLength > 0 ? 1 : 0;
        vm.cpuUtilization = vm.queueLength > 0 ? Math.min(95, 20 + vm.queueLength * 22) : 10;
        vm.ramUtilization = vm.queueLength > 0 ? Math.min(90, 25 + vm.queueLength * 18) : 15;
        vm.status = vm.cpuUtilization >= 90 ? 'OVERLOADED' : vm.queueLength > 0 ? 'BUSY' : 'AVAILABLE';
        vm.available = vm.status === 'AVAILABLE';
      }

      const profile = WorkloadProfiler.profileTask(task);

      // Execute AdaptiveAI scheduler with candidate chromosome parameters
      const decision = BaselineSchedulers.schedule(
        'ADAPTIVE_AI',
        task,
        profile,
        initialVms,
        candidateConfig
      );

      if (!decision) continue;

      decisionTimes.push(decision.decisionTimeMs);
      const chosenVm = decision.selectedVm;

      // Simulate execution
      const allocatedCores = Math.min(task.cpuRequirement, chosenVm.cpuCores);
      const effectiveMips = chosenVm.mips * allocatedCores;
      const baseExec = profile.derivedCloudletLength / Math.max(100, effectiveMips);
      const execDuration = Number((baseExec * (1 + (chosenVm.cpuUtilization / 100) * 0.2)).toFixed(2));

      const currentVmQueue = vmQueues[chosenVm.id];
      const startExecutionTime = currentVmQueue.length > 0
        ? Math.max(simTime, currentVmQueue[currentVmQueue.length - 1].finishTime)
        : simTime;

      const waitDuration = startExecutionTime - simTime;
      const finishExecutionTime = startExecutionTime + execDuration;

      currentVmQueue.push({ finishTime: finishExecutionTime, task });

      const dynPower = chosenVm.energyRateWatts - chosenVm.idleEnergyRateWatts;
      const watts = chosenVm.idleEnergyRateWatts + dynPower * (allocatedCores / chosenVm.cpuCores);
      const energy = watts * execDuration;
      const cost = execDuration * chosenVm.costPerSecond;

      executionTimes.push(execDuration);
      waitingTimes.push(waitDuration);
      totalEnergyJoules += energy;
      totalCostUsd += cost;

      if (task.deadline) {
        const deadlineSec = (new Date(task.deadline).getTime() - new Date(tasks[0].arrivalTime).getTime()) / 1000;
        if (finishExecutionTime > deadlineSec) {
          deadlineViolations++;
        }
      }
    }

    // Compute makespan
    let makespan = 0;
    for (const vm of initialVms) {
      for (const item of vmQueues[vm.id]) {
        if (item.finishTime > makespan) makespan = item.finishTime;
      }
    }
    makespan = Number(makespan.toFixed(2));

    const avgWait = waitingTimes.length > 0
      ? Number((waitingTimes.reduce((a, b) => a + b, 0) / waitingTimes.length).toFixed(2))
      : 0;

    const avgExec = executionTimes.length > 0
      ? Number((executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length).toFixed(2))
      : 0;

    const vmLoads = initialVms.map(v => v.cpuUtilization);
    const meanLoad = vmLoads.reduce((a, b) => a + b, 0) / initialVms.length;
    const variance = vmLoads.reduce((a, b) => a + Math.pow(b - meanLoad, 2), 0) / initialVms.length;
    const loadImbalanceDegree = Number((Math.sqrt(variance) / Math.max(1, meanLoad)).toFixed(3));

    return {
      makespan,
      averageWaitingTime: avgWait,
      averageExecutionTime: avgExec,
      throughput: makespan > 0 ? Number((tasks.length / makespan).toFixed(3)) : 0,
      cpuUtilizationMean: Number(meanLoad.toFixed(1)),
      ramUtilizationMean: Number((meanLoad * 0.88).toFixed(1)),
      loadImbalanceDegree,
      deadlineViolationRate: Number((deadlineViolations / Math.max(1, tasks.length)).toFixed(3)),
      totalEnergyJoules: Number(totalEnergyJoules.toFixed(1)),
      totalCostUsd: Number(totalCostUsd.toFixed(2)),
      avgDecisionTimeMs: decisionTimes.length > 0 ? decisionTimes.reduce((a, b) => a + b, 0) / decisionTimes.length : 1.0,
      tasksCompleted: tasks.length,
      tasksFailed: 0,
    };
  }

  /**
   * Calculates normalized multi-objective scalar fitness:
   * Fitness = 1 / (1 + ObjectiveLoss)
   */
  public static calculateFitness(
    metrics: ExperimentResults,
    weights: FitnessWeights = DEFAULT_FITNESS_WEIGHTS
  ): number {
    const normMakespan = metrics.makespan / this.REF_VALUES.makespan;
    const normWait = metrics.averageWaitingTime / this.REF_VALUES.waitingTime;
    const normDeadline = metrics.deadlineViolationRate * 3.0; // Violation rate scaled [0, 3]
    const normEnergy = metrics.totalEnergyJoules / this.REF_VALUES.energyJoules;
    const normCost = metrics.totalCostUsd / this.REF_VALUES.costUsd;
    const normImbalance = metrics.loadImbalanceDegree / this.REF_VALUES.loadImbalance;

    const objectiveLoss =
      weights.makespan * normMakespan +
      weights.waitingTime * normWait +
      weights.deadlineViolation * normDeadline +
      weights.energy * normEnergy +
      weights.cost * normCost +
      weights.loadImbalance * normImbalance;

    // Maximization fitness bounded in (0, 1]
    const fitness = 1.0 / (1.0 + Math.max(0, objectiveLoss));
    return Number(fitness.toFixed(4));
  }

  /**
   * Full fitness evaluation on scenario workload(s)
   */
  public static evaluateChromosome(
    chromosome: GaChromosome,
    trainingScenario: ScenarioType | 'MULTI_SCENARIO',
    taskCount: number,
    seed: number,
    fitnessWeights: FitnessWeights = DEFAULT_FITNESS_WEIGHTS,
    baseConfig: SchedulerConfig = db.getConfig()
  ): number {
    if (trainingScenario === 'MULTI_SCENARIO') {
      // Evaluate on 3 representative scenarios: Medium, Bursty, Deadline Critical
      const scenarios: { type: ScenarioType; weight: number }[] = [
        { type: 'MEDIUM_LOAD', weight: 0.40 },
        { type: 'BURSTY', weight: 0.30 },
        { type: 'DEADLINE_SENSITIVE', weight: 0.30 },
      ];

      let combinedFitness = 0.0;
      let aggregateMetrics: ExperimentResults | null = null;

      for (const s of scenarios) {
        const tasks = ExperimentRunner.generateWorkload(s.type, taskCount, seed);
        const metrics = this.evaluateOnWorkload(chromosome, tasks, baseConfig);
        const fit = this.calculateFitness(metrics, fitnessWeights);
        combinedFitness += s.weight * fit;

        if (!aggregateMetrics) {
          aggregateMetrics = metrics;
        }
      }

      chromosome.fitness = Number(combinedFitness.toFixed(4));
      if (aggregateMetrics) {
        chromosome.metrics = {
          makespan: aggregateMetrics.makespan,
          averageWaitingTime: aggregateMetrics.averageWaitingTime,
          averageExecutionTime: aggregateMetrics.averageExecutionTime,
          deadlineViolationRate: aggregateMetrics.deadlineViolationRate,
          totalEnergyJoules: aggregateMetrics.totalEnergyJoules,
          totalCostUsd: aggregateMetrics.totalCostUsd,
          loadImbalanceDegree: aggregateMetrics.loadImbalanceDegree,
        };
      }
      return chromosome.fitness;
    }

    // Single Scenario
    const tasks = ExperimentRunner.generateWorkload(trainingScenario as ScenarioType, taskCount, seed);
    const metrics = this.evaluateOnWorkload(chromosome, tasks, baseConfig);
    const fit = this.calculateFitness(metrics, fitnessWeights);

    chromosome.fitness = fit;
    chromosome.metrics = {
      makespan: metrics.makespan,
      averageWaitingTime: metrics.averageWaitingTime,
      averageExecutionTime: metrics.averageExecutionTime,
      deadlineViolationRate: metrics.deadlineViolationRate,
      totalEnergyJoules: metrics.totalEnergyJoules,
      totalCostUsd: metrics.totalCostUsd,
      loadImbalanceDegree: metrics.loadImbalanceDegree,
    };

    return fit;
  }
}
