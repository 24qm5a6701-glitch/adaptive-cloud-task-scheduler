import crypto from 'crypto';
import { db } from '../database/db';
import { Task, TaskProfile, VirtualMachine, ExecutionRecord } from '../database/types';
import { getExecutionTarget } from './CloudSimService';
import { eventBroadcaster } from './EventBroadcaster';

export class TaskDispatcher {
  public static async dispatch(
    task: Task,
    profile: TaskProfile,
    vm: VirtualMachine,
    schedulerRunId: string
  ): Promise<boolean> {
    // 1. Atomically Reserve VM
    const reserved = db.reserveVm(vm.id, task.id);
    if (!reserved) {
      db.updateTaskStatus(
        task.id,
        'WAITING_FOR_RESOURCE',
        `Target VM ${vm.id} was occupied before reservation could finalize. Requeued.`,
        schedulerRunId
      );
      db.addLog('WARN', 'DISPATCHER', `Failed to reserve VM ${vm.id} for Task ${task.id}.`);
      return false;
    }

    // 2. Transition Task: QUEUED -> ASSIGNED
    db.updateTaskStatus(task.id, 'ASSIGNED', `Assigned to ${vm.name} (${vm.id})`, schedulerRunId, {
      assignedVmId: vm.id,
    });
    eventBroadcaster.emit('TASK_ASSIGNED', { taskId: task.id, vmId: vm.id, vmName: vm.name });

    // 3. Mark VM as BUSY and Task as RUNNING
    db.updateVirtualMachine(vm.id, {
      status: 'BUSY',
      available: false,
      activeTaskCount: vm.activeTaskCount + 1,
      queueLength: Math.max(0, vm.queueLength),
    });

    const startTime = new Date().toISOString();
    db.updateTaskStatus(task.id, 'RUNNING', `Execution started on ${vm.id}`, schedulerRunId, {
      startTime,
    });
    eventBroadcaster.emit('TASK_STARTED', { taskId: task.id, vmId: vm.id, startTime });

    // 4. Asynchronously invoke execution target (CloudSim Plus or Real VM adapter)
    const target = getExecutionTarget(task.executionMode);

    target.execute(task, profile, vm)
      .then(result => {
        if (result.status === 'COMPLETED') {
          // Task Completed
          db.updateTaskStatus(task.id, 'COMPLETED', 'CloudSim simulation completed successfully', schedulerRunId, {
            actualExecutionTime: result.executionTime,
            waitingTime: result.waitingTime,
            completionTime: result.finishTime,
          });

          // Save Execution Record
          const execRec: ExecutionRecord = {
            id: 'exec_' + crypto.randomUUID().slice(0, 8),
            taskId: task.id,
            vmId: vm.id,
            executionTarget: target.name as 'CLOUDSIM_PLUS' | 'REAL_VM',
            simulationRunId: 'SIM-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
            startTime: result.startTime,
            finishTime: result.finishTime,
            executionTime: result.executionTime,
            waitingTime: result.waitingTime,
            energyConsumedJoules: result.energyJoules,
            costUsd: result.costUsd,
            deadlineMet: result.deadlineMet,
            peakCpuPercent: result.peakCpuPercent,
            peakRamPercent: result.peakRamPercent,
            createdAt: new Date().toISOString(),
          };
          db.recordExecution(execRec);

          // Release VM
          db.releaseVm(vm.id);

          db.addLog(
            'INFO',
            'SIMULATION',
            `Task ${task.id} finished on ${vm.name} [Duration: ${result.executionTime}s, Energy: ${result.energyJoules}J, Cost: $${result.costUsd}]`
          );

          eventBroadcaster.emit('TASK_COMPLETED', {
            taskId: task.id,
            vmId: vm.id,
            executionRecord: execRec,
          });
          eventBroadcaster.emit('VM_RELEASED', { vmId: vm.id });
        } else {
          // Failed Execution
          db.updateTaskStatus(task.id, 'FAILED', result.failureReason || 'Simulation execution failed', schedulerRunId, {
            failureReason: result.failureReason,
          });
          db.releaseVm(vm.id);
          db.addLog('ERROR', 'SIMULATION', `Task ${task.id} execution failed: ${result.failureReason}`);
          eventBroadcaster.emit('TASK_FAILED', { taskId: task.id, vmId: vm.id, reason: result.failureReason });
        }
      })
      .catch(err => {
        console.error(`Execution dispatcher error for task ${task.id}:`, err);
        db.updateTaskStatus(task.id, 'FAILED', `Dispatcher exception: ${err.message}`, schedulerRunId);
        db.releaseVm(vm.id);
        eventBroadcaster.emit('TASK_FAILED', { taskId: task.id, vmId: vm.id, reason: err.message });
      });

    return true;
  }
}
