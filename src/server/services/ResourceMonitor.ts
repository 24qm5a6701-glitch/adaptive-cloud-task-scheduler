import { db } from '../database/db';
import { eventBroadcaster } from './EventBroadcaster';

export class ResourceMonitor {
  private timer: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.scheduleNextScan();
    console.log('[ResourceMonitor] Background monitoring daemon started.');
  }

  public stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
    console.log('[ResourceMonitor] Daemon paused.');
  }

  public isMonitorRunning(): boolean {
    return this.isRunning;
  }

  private scheduleNextScan(): void {
    if (!this.isRunning) return;
    const config = db.getConfig();
    const interval = Math.max(1000, config.monitorIntervalMs || 2000);

    this.timer = setTimeout(async () => {
      try {
        await this.scanResources();
      } catch (err) {
        console.error('[ResourceMonitor] Error in scan cycle:', err);
      } finally {
        this.scheduleNextScan();
      }
    }, interval);
  }

  public async scanResources(): Promise<void> {
    const vms = db.getVirtualMachines();
    const runningTasks = db.getTasks({ status: 'RUNNING' });

    let updatedCount = 0;

    for (const vm of vms) {
      if (vm.status === 'OFFLINE' || vm.status === 'MAINTENANCE') {
        continue;
      }

      // Find tasks actively mapped to this VM
      const vmRunningTasks = runningTasks.filter(t => t.assignedVmId === vm.id);
      const activeCount = vmRunningTasks.length;

      // Realistic utilization drift based on running workload
      let targetCpu = 8.0; // baseline idle
      let targetRam = 12.0;

      if (activeCount > 0) {
        const totalCoresUsed = vmRunningTasks.reduce((acc, t) => acc + t.cpuRequirement, 0);
        const totalRamUsed = vmRunningTasks.reduce((acc, t) => acc + t.ramRequirement, 0);

        targetCpu = Math.min(98.0, 15.0 + (totalCoresUsed / vm.cpuCores) * 75.0);
        targetRam = Math.min(95.0, 20.0 + (totalRamUsed / vm.ramGb) * 70.0);
      }

      // Smooth interpolation towards target
      const alpha = 0.35;
      const newCpu = Number((vm.cpuUtilization * (1 - alpha) + targetCpu * alpha).toFixed(1));
      const newRam = Number((vm.ramUtilization * (1 - alpha) + targetRam * alpha).toFixed(1));

      // Determine state transitions
      let newStatus = vm.status;
      let isAvail = vm.available;

      if (newCpu >= 90.0 || newRam >= 90.0) {
        newStatus = 'OVERLOADED';
        isAvail = false;
      } else if (activeCount > 0 || vm.status === 'RESERVED') {
        newStatus = vm.status === 'RESERVED' ? 'RESERVED' : 'BUSY';
        isAvail = false;
      } else {
        newStatus = 'AVAILABLE';
        isAvail = true;
      }

      if (
        newCpu !== vm.cpuUtilization ||
        newRam !== vm.ramUtilization ||
        newStatus !== vm.status ||
        activeCount !== vm.activeTaskCount
      ) {
        db.updateVirtualMachine(vm.id, {
          cpuUtilization: newCpu,
          ramUtilization: newRam,
          activeTaskCount: activeCount,
          status: newStatus,
          available: isAvail,
        });
        updatedCount++;
      }
    }

    if (updatedCount > 0) {
      eventBroadcaster.emit('RESOURCE_SCAN', {
        timestamp: new Date().toISOString(),
        vms: db.getVirtualMachines(),
      });
    }
  }

  public getOverviewMetrics() {
    const vms = db.getVirtualMachines();
    const tasks = db.getTasks();

    const totalVms = vms.length;
    const availableVms = vms.filter(v => v.status === 'AVAILABLE').length;
    const busyVms = vms.filter(v => v.status === 'BUSY' || v.status === 'RESERVED').length;
    const overloadedVms = vms.filter(v => v.status === 'OVERLOADED').length;
    const offlineVms = vms.filter(v => v.status === 'OFFLINE' || v.status === 'MAINTENANCE').length;

    const queuedTasks = tasks.filter(t => t.status === 'QUEUED' || t.status === 'WAITING_FOR_RESOURCE').length;
    const runningTasks = tasks.filter(t => t.status === 'RUNNING' || t.status === 'ASSIGNED').length;
    const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
    const failedTasks = tasks.filter(t => t.status === 'FAILED').length;

    const avgCpu = vms.reduce((a, b) => a + b.cpuUtilization, 0) / Math.max(1, totalVms);
    const avgRam = vms.reduce((a, b) => a + b.ramUtilization, 0) / Math.max(1, totalVms);

    return {
      vms: {
        total: totalVms,
        available: availableVms,
        busy: busyVms,
        overloaded: overloadedVms,
        offline: offlineVms,
        avgCpuUtilization: Number(avgCpu.toFixed(1)),
        avgRamUtilization: Number(avgRam.toFixed(1)),
      },
      tasks: {
        total: tasks.length,
        queued: queuedTasks,
        running: runningTasks,
        completed: completedTasks,
        failed: failedTasks,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

export const resourceMonitor = new ResourceMonitor();
