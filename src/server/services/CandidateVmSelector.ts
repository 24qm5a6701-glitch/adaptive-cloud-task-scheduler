import { Task, VirtualMachine } from '../database/types';

export class CandidateVmSelector {
  /**
   * Filters VMs against hard constraints and restricts candidate pool to maximum 5 VMs.
   */
  public static selectCandidates(
    task: Task,
    allVms: VirtualMachine[],
    maxCandidates: number = 5
  ): {
    feasibleVms: VirtualMachine[];
    candidateVms: VirtualMachine[];
    rejectionReasons: Record<string, string>;
  } {
    const rejectionReasons: Record<string, string> = {};
    const feasibleVms: VirtualMachine[] = [];

    const cpuReq = task.cpuRequirement || 1;
    const ramReq = task.ramRequirement || 1;
    const storageReq = task.storageRequirement || 1;
    const bwReq = task.bandwidthRequirement || 10;

    for (const vm of allVms) {
      // Hard constraint 1: Operational Status
      if (vm.status === 'OFFLINE') {
        rejectionReasons[vm.id] = 'VM is OFFLINE';
        continue;
      }
      if (vm.status === 'MAINTENANCE') {
        rejectionReasons[vm.id] = 'VM is under scheduled MAINTENANCE';
        continue;
      }

      // Hard constraint 2: CPU cores capacity
      if (vm.cpuCores < cpuReq) {
        rejectionReasons[vm.id] = `Insufficient CPU cores (VM: ${vm.cpuCores}, Req: ${cpuReq})`;
        continue;
      }

      // Hard constraint 3: RAM capacity
      if (vm.ramGb < ramReq) {
        rejectionReasons[vm.id] = `Insufficient RAM (VM: ${vm.ramGb}GB, Req: ${ramReq}GB)`;
        continue;
      }

      // Hard constraint 4: Storage capacity
      if (vm.storageGb < storageReq) {
        rejectionReasons[vm.id] = `Insufficient Storage (VM: ${vm.storageGb}GB, Req: ${storageReq}GB)`;
        continue;
      }

      // Hard constraint 5: Bandwidth capacity
      if (vm.bandwidthMbps < bwReq) {
        rejectionReasons[vm.id] = `Insufficient Bandwidth (VM: ${vm.bandwidthMbps}Mbps, Req: ${bwReq}Mbps)`;
        continue;
      }

      // Hard constraint 6: Not permanently overloaded (overloaded VMs can accept tasks only if no available ones exist)
      if (vm.cpuUtilization > 96 && vm.queueLength >= 5) {
        rejectionReasons[vm.id] = `VM severely overloaded (CPU: ${vm.cpuUtilization}%, Queue: ${vm.queueLength})`;
        continue;
      }

      feasibleVms.push(vm);
    }

    if (feasibleVms.length <= maxCandidates) {
      return {
        feasibleVms,
        candidateVms: feasibleVms,
        rejectionReasons,
      };
    }

    // If more than maxCandidates (e.g. > 5) are feasible, rank and select top 5
    // Ranking heuristic:
    // 1. Available VMs preferred over busy
    // 2. Lower queue length
    // 3. Lower CPU utilization
    // 4. Closest CPU core fit (minimize fragmentation)
    const ranked = [...feasibleVms].sort((a, b) => {
      // Status priority
      const statusScoreA = a.status === 'AVAILABLE' ? 100 : a.status === 'BUSY' ? 50 : 10;
      const statusScoreB = b.status === 'AVAILABLE' ? 100 : b.status === 'BUSY' ? 50 : 10;
      if (statusScoreA !== statusScoreB) {
        return statusScoreB - statusScoreA;
      }

      // Queue length
      if (a.queueLength !== b.queueLength) {
        return a.queueLength - b.queueLength;
      }

      // CPU utilization
      if (Math.abs(a.cpuUtilization - b.cpuUtilization) > 5) {
        return a.cpuUtilization - b.cpuUtilization;
      }

      // Core fit penalty
      const fitA = Math.abs(a.cpuCores - cpuReq);
      const fitB = Math.abs(b.cpuCores - cpuReq);
      return fitA - fitB;
    });

    const candidateVms = ranked.slice(0, maxCandidates);

    // Record rejection reason for remaining feasible ones
    for (const v of ranked.slice(maxCandidates)) {
      rejectionReasons[v.id] = `Feasible but pruned by candidate pool limit (Top ${maxCandidates} selected)`;
    }

    return {
      feasibleVms,
      candidateVms,
      rejectionReasons,
    };
  }
}
