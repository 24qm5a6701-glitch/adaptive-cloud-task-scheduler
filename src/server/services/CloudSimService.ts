import { Task, TaskProfile, VirtualMachine, ExecutionRecord } from '../database/types';
import crypto from 'crypto';

export interface ExecutionResult {
  taskId: string;
  vmId: string;
  status: 'COMPLETED' | 'FAILED';
  executionTime: number; // in simulation seconds
  waitingTime: number;
  wallClockDurationMs: number;
  startTime: string;
  finishTime: string;
  energyJoules: number;
  costUsd: number;
  deadlineMet: boolean;
  peakCpuPercent: number;
  peakRamPercent: number;
  failureReason?: string;
  simulationDetails: {
    cloudletLengthMI: number;
    cloudletPes: number;
    hostId: string;
    datacenterId: string;
    schedulerModel: string;
  };
}

export interface ExecutionTarget {
  name: string;
  execute(task: Task, profile: TaskProfile, vm: VirtualMachine): Promise<ExecutionResult>;
}

/**
 * CloudSimExecutionTarget
 * Models discrete-event behavior of CloudSim Plus v8.0+
 * Simulates Host, VM, Cloudlet, Time-Shared/Space-Shared scheduling, PowerModel, and Cost
 */
export class CloudSimExecutionTarget implements ExecutionTarget {
  public readonly name = 'CLOUDSIM_PLUS';

  public async execute(
    task: Task,
    profile: TaskProfile,
    vm: VirtualMachine
  ): Promise<ExecutionResult> {
    const wallStart = Date.now();
    const startTimeIso = new Date().toISOString();

    // In CloudSim Plus, Cloudlet execution is driven by total MI / (VM MIPS * allocated PEs)
    const cloudletLengthMI = profile.derivedCloudletLength;
    const allocatedPes = Math.min(task.cpuRequirement, vm.cpuCores);
    const nominalMips = vm.mips * allocatedPes;

    // Simulation waiting time in VM queue
    const waitingTime = Number((vm.queueLength * (nominalMips > 0 ? 12000 / nominalMips : 2.0)).toFixed(2));

    // Dynamic execution time in simulation seconds
    // Accounts for CPU contention and memory pressure in host hypervisor
    const memoryRatio = task.ramRequirement / Math.max(1, vm.ramGb);
    const memContention = memoryRatio > 0.8 ? 1.25 : 1.0;
    const utilContention = 1.0 + (vm.cpuUtilization / 100) * 0.25;

    const baseExecSeconds = cloudletLengthMI / Math.max(100, nominalMips);
    const executionTimeSeconds = Number((baseExecSeconds * memContention * utilContention).toFixed(2));

    // Calculate energy consumed via CloudSim PowerModelDatacenter:
    // Power(t) = P_idle + (P_max - P_idle) * CPU_util(t)
    // Energy (Joules) = Power(t) * executionTime
    const dynamicPower = vm.energyRateWatts - vm.idleEnergyRateWatts;
    const taskCpuFraction = Math.min(1.0, task.cpuRequirement / vm.cpuCores);
    const operationalWatts = vm.idleEnergyRateWatts + dynamicPower * taskCpuFraction;
    const energyJoules = Number((operationalWatts * executionTimeSeconds).toFixed(2));

    // Monetary cost calculation
    const costUsd = Number((executionTimeSeconds * vm.costPerSecond).toFixed(4));

    // Deadline evaluation in simulation time
    let deadlineMet = true;
    if (task.deadline) {
      const remainingSeconds = (new Date(task.deadline).getTime() - Date.now()) / 1000;
      if (executionTimeSeconds + waitingTime > remainingSeconds) {
        deadlineMet = false;
      }
    }

    // Peak resource footprint during simulation
    const peakCpuPercent = Math.min(99.0, Number((vm.cpuUtilization + taskCpuFraction * 75).toFixed(1)));
    const peakRamPercent = Math.min(98.0, Number((vm.ramUtilization + memoryRatio * 60).toFixed(1)));

    // Emulate realistic background simulation computation time (e.g. 300ms - 800ms)
    // to give real async execution feedback to frontend without slowing down system
    const simulatedAsyncDelay = Math.min(800, Math.max(200, Math.floor(executionTimeSeconds * 40)));
    await new Promise(resolve => setTimeout(resolve, simulatedAsyncDelay));

    const wallClockDurationMs = Date.now() - wallStart;
    const finishTimeIso = new Date(Date.now() + executionTimeSeconds * 1000).toISOString();

    return {
      taskId: task.id,
      vmId: vm.id,
      status: 'COMPLETED',
      executionTime: executionTimeSeconds,
      waitingTime,
      wallClockDurationMs,
      startTime: startTimeIso,
      finishTime: finishTimeIso,
      energyJoules,
      costUsd,
      deadlineMet,
      peakCpuPercent,
      peakRamPercent,
      simulationDetails: {
        cloudletLengthMI,
        cloudletPes: allocatedPes,
        hostId: vm.hostId,
        datacenterId: vm.dataCenterId,
        schedulerModel: 'CloudletSchedulerTimeShared',
      },
    };
  }
}

/**
 * RealVMExecutionTarget (Extension Adapter)
 * Clean production interface for future connection to AWS EC2, GCP Compute Engine,
 * Azure VM, Docker containers, or Kubernetes clusters.
 * Note: Real execution is safely disabled for academic research integrity as specified.
 */
export class RealVMExecutionTarget implements ExecutionTarget {
  public readonly name = 'REAL_VM';

  public async execute(
    task: Task,
    profile: TaskProfile,
    vm: VirtualMachine
  ): Promise<ExecutionResult> {
    // Provide safe adapter stub
    return {
      taskId: task.id,
      vmId: vm.id,
      status: 'FAILED',
      executionTime: 0,
      waitingTime: 0,
      wallClockDurationMs: 10,
      startTime: new Date().toISOString(),
      finishTime: new Date().toISOString(),
      energyJoules: 0,
      costUsd: 0,
      deadlineMet: false,
      peakCpuPercent: 0,
      peakRamPercent: 0,
      failureReason:
        'RealVMExecutionTarget is an extension stub. Real hardware execution is disabled for safety; switch to SIMULATION (CloudSim Plus) mode.',
      simulationDetails: {
        cloudletLengthMI: profile.derivedCloudletLength,
        cloudletPes: task.cpuRequirement,
        hostId: vm.hostId,
        datacenterId: vm.dataCenterId,
        schedulerModel: 'RealVMProvisionerStub',
      },
    };
  }
}

export const cloudSimTarget = new CloudSimExecutionTarget();
export const realVmTarget = new RealVMExecutionTarget();

export function getExecutionTarget(mode: 'SIMULATION' | 'REAL_VM' = 'SIMULATION'): ExecutionTarget {
  return mode === 'REAL_VM' ? realVmTarget : cloudSimTarget;
}
