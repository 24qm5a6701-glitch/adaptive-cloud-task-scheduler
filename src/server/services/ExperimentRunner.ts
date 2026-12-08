import {
  Experiment,
  ExperimentResults,
  SchedulerType,
  ScenarioType,
  Task,
  VirtualMachine,
  TaskType,
  SchedulerConfig
} from '../database/types';
import { db } from '../database/db';
import { WorkloadProfiler } from './WorkloadProfiler';
import { BaselineSchedulers } from './BaselineSchedulers';
import crypto from 'crypto';

/**
 * Seedable Linear Congruential Generator for strictly reproducible experiments
 */
class SeededRandom {
  private state: number;

  constructor(seed: number) {
    this.state = seed % 2147483647;
    if (this.state <= 0) this.state += 2147483646;
  }

  public next(): number {
    this.state = (this.state * 16807) % 2147483647;
    return (this.state - 1) / 2147483646;
  }

  public nextRange(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  public nextInt(min: number, max: number): number {
    return Math.floor(this.nextRange(min, max + 1));
  }
}

export class ExperimentRunner {
  /**
   * Generates a deterministic workload stream of tasks for a given scenario and seed
   */
  public static generateWorkload(scenario: ScenarioType, count: number, seed: number): Task[] {
    const rng = new SeededRandom(seed);
    const tasks: Task[] = [];
    const now = Date.now();

    const taskTypes: TaskType[] = [
      'IMAGE_PROCESSING',
      'VIDEO_PROCESSING',
      'DATA_ANALYTICS',
      'DOCUMENT_ANALYSIS',
      'ML_INFERENCE',
      'SYNTHETIC_BENCHMARK',
    ];

    let currentArrivalTime = 0;

    for (let i = 0; i < count; i++) {
      let type = taskTypes[rng.nextInt(0, taskTypes.length - 1)];
      let cpuReq = rng.nextInt(2, 8);
      let ramReq = rng.nextInt(4, 32);
      let inputSize = rng.nextInt(20, 600);
      let operations = rng.nextInt(20000000, 600000000);
      let priority = rng.nextInt(1, 10);
      let interArrival = rng.nextRange(0.5, 3.0);

      // Scenario specialized adjustments
      switch (scenario) {
        case 'LOW_LOAD':
          interArrival = rng.nextRange(3.0, 8.0);
          break;
        case 'HIGH_LOAD':
          interArrival = rng.nextRange(0.1, 0.8);
          break;
        case 'BURSTY':
          // 30% chance of tight batch
          interArrival = rng.next() < 0.35 ? rng.nextRange(0.01, 0.1) : rng.nextRange(2.0, 5.0);
          break;
        case 'CPU_INTENSIVE':
          type = rng.next() < 0.6 ? 'VIDEO_PROCESSING' : 'ML_INFERENCE';
          cpuReq = rng.nextInt(4, 16);
          operations = rng.nextInt(250000000, 900000000);
          break;
        case 'MEMORY_INTENSIVE':
          type = rng.next() < 0.7 ? 'DATA_ANALYTICS' : 'IMAGE_PROCESSING';
          ramReq = rng.nextInt(16, 64);
          inputSize = rng.nextInt(200, 1500);
          break;
        case 'DEADLINE_SENSITIVE':
          priority = rng.nextInt(7, 10);
          break;
      }

      currentArrivalTime += interArrival;
      const nominalDurationEst = operations / 25000000; // rough baseline seconds
      const deadlineSlack = scenario === 'DEADLINE_SENSITIVE' ? rng.nextRange(1.1, 1.8) : rng.nextRange(1.8, 4.5);
      const deadlineSeconds = currentArrivalTime + nominalDurationEst * deadlineSlack;

      tasks.push({
        id: `EXP-TASK-${i + 1}`,
        externalTaskId: `EXT-SIM-${seed}-${i + 1}`,
        applicationId: 'app_image_proc',
        taskType: type,
        status: 'QUEUED',
        priority,
        arrivalTime: new Date(now + currentArrivalTime * 1000).toISOString(),
        deadline: new Date(now + deadlineSeconds * 1000).toISOString(),
        cpuRequirement: cpuReq,
        ramRequirement: ramReq,
        storageRequirement: rng.nextInt(10, 80),
        bandwidthRequirement: rng.nextInt(20, 200),
        inputSizeMb: inputSize,
        estimatedOperations: operations,
        waitingTime: 0,
        executionMode: 'SIMULATION',
        metadata: { scenario, seedIndex: i, seed },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    return tasks;
  }

  /**
   * Runs an experiment synchronously or as an asynchronous evaluation task
   */
  public static async runExperiment(
    schedulerType: SchedulerType,
    scenario: ScenarioType,
    taskCount: number,
    seed: number = 42,
    ablationOption?: string
  ): Promise<ExperimentResults> {
    const config: SchedulerConfig = db.getConfig();
    const tasks = this.generateWorkload(scenario, taskCount, seed);

    // Deep clone initial VM state to ensure pristine, isolated, identical starting conditions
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

    // Local simulation clock and metrics tracking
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

    // Simulate timeline event queue
    for (const task of tasks) {
      const taskArrivalSec = (new Date(task.arrivalTime).getTime() - new Date(tasks[0].arrivalTime).getTime()) / 1000;
      simTime = Math.max(simTime, taskArrivalSec);

      // Clean up finished tasks from VM queues at current simTime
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

      // Run Scheduler
      const decision = BaselineSchedulers.schedule(
        schedulerType,
        task,
        profile,
        initialVms,
        config,
        ablationOption
      );

      if (!decision) {
        continue;
      }

      decisionTimes.push(decision.decisionTimeMs);
      const chosenVm = decision.selectedVm;

      // CloudSim execution simulation
      const allocatedCores = Math.min(task.cpuRequirement, chosenVm.cpuCores);
      const effectiveMips = chosenVm.mips * allocatedCores;
      const baseExec = profile.derivedCloudletLength / Math.max(100, effectiveMips);
      const execDuration = Number((baseExec * (1 + (chosenVm.cpuUtilization / 100) * 0.2)).toFixed(2));

      // Calculate queue wait
      const currentVmQueue = vmQueues[chosenVm.id];
      const startExecutionTime = currentVmQueue.length > 0
        ? Math.max(simTime, currentVmQueue[currentVmQueue.length - 1].finishTime)
        : simTime;

      const waitDuration = startExecutionTime - simTime;
      const finishExecutionTime = startExecutionTime + execDuration;

      // Add to VM queue
      currentVmQueue.push({ finishTime: finishExecutionTime, task });

      // Energy and Cost
      const dynPower = chosenVm.energyRateWatts - chosenVm.idleEnergyRateWatts;
      const watts = chosenVm.idleEnergyRateWatts + dynPower * (allocatedCores / chosenVm.cpuCores);
      const energy = watts * execDuration;
      const cost = execDuration * chosenVm.costPerSecond;

      executionTimes.push(execDuration);
      waitingTimes.push(waitDuration);
      totalEnergyJoules += energy;
      totalCostUsd += cost;

      // Deadline check
      const deadlineSec = (new Date(task.deadline!).getTime() - new Date(tasks[0].arrivalTime).getTime()) / 1000;
      if (finishExecutionTime > deadlineSec) {
        deadlineViolations++;
      }
    }

    // Determine final makespan: maximum finish time among all VM queues
    let makespan = 0;
    for (const vm of initialVms) {
      for (const item of vmQueues[vm.id]) {
        if (item.finishTime > makespan) {
          makespan = item.finishTime;
        }
      }
    }
    makespan = Number(makespan.toFixed(2));

    const avgWait = waitingTimes.length > 0
      ? Number((waitingTimes.reduce((a, b) => a + b, 0) / waitingTimes.length).toFixed(2))
      : 0;

    const avgExec = executionTimes.length > 0
      ? Number((executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length).toFixed(2))
      : 0;

    const throughput = makespan > 0 ? Number((tasks.length / makespan).toFixed(3)) : 0;
    const avgDecision = decisionTimes.length > 0
      ? Number((decisionTimes.reduce((a, b) => a + b, 0) / decisionTimes.length).toFixed(2))
      : 1.0;

    // Load imbalance degree: std dev of VM loads divided by mean
    const vmLoads = initialVms.map(v => v.cpuUtilization);
    const meanLoad = vmLoads.reduce((a, b) => a + b, 0) / initialVms.length;
    const variance = vmLoads.reduce((a, b) => a + Math.pow(b - meanLoad, 2), 0) / initialVms.length;
    const loadImbalanceDegree = Number((Math.sqrt(variance) / Math.max(1, meanLoad)).toFixed(3));

    return {
      makespan,
      averageWaitingTime: avgWait,
      averageExecutionTime: avgExec,
      throughput,
      cpuUtilizationMean: Number(meanLoad.toFixed(1)),
      ramUtilizationMean: Number((meanLoad * 0.88).toFixed(1)),
      loadImbalanceDegree,
      deadlineViolationRate: Number((deadlineViolations / Math.max(1, tasks.length)).toFixed(3)),
      totalEnergyJoules: Number(totalEnergyJoules.toFixed(1)),
      totalCostUsd: Number(totalCostUsd.toFixed(2)),
      avgDecisionTimeMs: avgDecision,
      tasksCompleted: tasks.length,
      tasksFailed: 0,
    };
  }
}
