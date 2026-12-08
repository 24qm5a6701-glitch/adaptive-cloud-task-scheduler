import crypto from 'crypto';
import { db } from '../database/db';
import {
  Task,
  SchedulerRun,
  SchedulerDecision,
  SchedulerConfig
} from '../database/types';
import { WorkloadProfiler } from './WorkloadProfiler';
import { BaselineSchedulers } from './BaselineSchedulers';
import { TaskDispatcher } from './TaskDispatcher';
import { eventBroadcaster } from './EventBroadcaster';

export class SchedulerWorker {
  private timer: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;
  private isProcessingCycle: boolean = false;

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.scheduleNextCycle();
    console.log('[SchedulerWorker] AdaptiveAI Scheduler loop running.');
  }

  public stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
    console.log('[SchedulerWorker] AdaptiveAI Scheduler loop paused.');
  }

  public isSchedulerRunning(): boolean {
    return this.isRunning;
  }

  private scheduleNextCycle(): void {
    if (!this.isRunning) return;
    const config = db.getConfig();
    const interval = Math.max(1000, config.schedulerIntervalMs || 2500);

    this.timer = setTimeout(async () => {
      try {
        await this.runCycle();
      } catch (err) {
        console.error('[SchedulerWorker] Error in cycle:', err);
      } finally {
        this.scheduleNextCycle();
      }
    }, interval);
  }

  /**
   * Sort queued tasks by priority policy: Priority + Deadline + Aging
   */
  public sortQueuedTasks(tasks: Task[], config: SchedulerConfig): Task[] {
    const now = Date.now();
    const { agingFactor, urgencyFactor, queuePolicy } = config;

    return [...tasks].sort((a, b) => {
      if (queuePolicy === 'FIFO') {
        return new Date(a.arrivalTime).getTime() - new Date(b.arrivalTime).getTime();
      }

      if (queuePolicy === 'PRIORITY') {
        return b.priority - a.priority;
      }

      if (queuePolicy === 'DEADLINE') {
        const deadA = a.deadline ? new Date(a.deadline).getTime() : now + 999999;
        const deadB = b.deadline ? new Date(b.deadline).getTime() : now + 999999;
        return deadA - deadB;
      }

      // Default: PRIORITY_DEADLINE_AGING
      // QueuePriority = basePriority + agingFactor * waitingTime + urgencyFactor * urgency
      const waitingA = (now - new Date(a.arrivalTime).getTime()) / 1000;
      const waitingB = (now - new Date(b.arrivalTime).getTime()) / 1000;

      let urgencyA = 0;
      if (a.deadline) {
        const remA = Math.max(0, (new Date(a.deadline).getTime() - now) / 1000);
        urgencyA = Math.max(0, Math.min(1.0, (60 - remA) / 60));
      }

      let urgencyB = 0;
      if (b.deadline) {
        const remB = Math.max(0, (new Date(b.deadline).getTime() - now) / 1000);
        urgencyB = Math.max(0, Math.min(1.0, (60 - remB) / 60));
      }

      const scoreA = a.priority + (agingFactor || 0.05) * waitingA + (urgencyFactor || 2.0) * urgencyA;
      const scoreB = b.priority + (agingFactor || 0.05) * waitingB + (urgencyFactor || 2.0) * urgencyB;

      return scoreB - scoreA;
    });
  }

  /**
   * Executes a single scheduler evaluation cycle
   */
  public async runCycle(): Promise<SchedulerRun> {
    if (this.isProcessingCycle) {
      return {
        id: 'skip',
        schedulerType: db.getConfig().defaultScheduler,
        mode: db.getConfig().weightingMode,
        tasksEvaluated: 0,
        tasksScheduled: 0,
        executionTimeMs: 0,
        status: 'COMPLETED',
        createdAt: new Date().toISOString(),
      };
    }

    this.isProcessingCycle = true;
    const cycleStart = performance.now();
    const runId = 'RUN-' + crypto.randomUUID().slice(0, 8).toUpperCase();
    const config = db.getConfig();

    // 1. Fetch pending tasks
    const queuedTasks = db.getTasks().filter(t => t.status === 'QUEUED' || t.status === 'WAITING_FOR_RESOURCE');
    const sortedTasks = this.sortQueuedTasks(queuedTasks, config);

    let scheduledCount = 0;
    const allVms = db.getVirtualMachines();

    for (const task of sortedTasks) {
      // Check if any available VMs remain
      const currentAvailable = db.getVirtualMachines().filter(v => v.status === 'AVAILABLE' && v.available);
      if (currentAvailable.length === 0) {
        // No available VMs to schedule right now; remaining tasks wait
        break;
      }

      // Step A: Workload Profiling
      db.updateTaskStatus(task.id, 'PROFILING', 'Analyzing workload computational profile (cloudlet length & complexity)', runId);
      const profile = WorkloadProfiler.profileTask(task);
      db.setTaskProfile(profile);
      eventBroadcaster.emit('TASK_PROFILED', { taskId: task.id, profile });
      await new Promise(resolve => setTimeout(resolve, 150));

      // Step B: Runtime Prediction across Candidate Nodes
      db.updateTaskStatus(task.id, 'PREDICTING', 'Predicting expected execution runtimes across candidate VMs', runId);
      eventBroadcaster.emit('PREDICTION_COMPLETED', { taskId: task.id });
      await new Promise(resolve => setTimeout(resolve, 150));

      // Step C: Dynamic Weight Optimization & Scheduling
      db.updateTaskStatus(task.id, 'SCHEDULING', 'Evaluating candidate pool and dynamic context-aware weights', runId);
      eventBroadcaster.emit('WEIGHTS_CALCULATED', { taskId: task.id });
      await new Promise(resolve => setTimeout(resolve, 150));

      // Step D: Run Scheduler Pipeline
      const decisionResult = BaselineSchedulers.schedule(
        config.defaultScheduler,
        task,
        profile,
        db.getVirtualMachines(),
        config
      );

      if (!decisionResult) {
        // No feasible candidates met hard constraints
        db.updateTaskStatus(
          task.id,
          'WAITING_FOR_RESOURCE',
          'No candidate VM satisfied hard resource constraints (CPU/RAM/Bandwidth).',
          runId
        );
        continue;
      }

      // Step D: Record Decision
      const decision: SchedulerDecision = {
        id: 'DEC-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
        schedulerRunId: runId,
        taskId: task.id,
        candidateVmIds: decisionResult.candidateVms.map(v => v.id),
        candidateEvaluations: decisionResult.evaluations,
        predictions: decisionResult.predictions,
        contextSignals: decisionResult.contextSignals,
        dynamicWeights: decisionResult.weights,
        selectedVmId: decisionResult.selectedVm.id,
        selectionReason: decisionResult.reason,
        decisionTimeMs: decisionResult.decisionTimeMs,
        parameterSource: config.parameterSource || 'MANUAL',
        activeGaVersion: config.activeGaVersion,
        createdAt: new Date().toISOString(),
      };
      db.recordSchedulerDecision(decision);

      eventBroadcaster.emit('VM_SELECTED', {
        taskId: task.id,
        decision,
      });

      // Step E: Dispatch Task to Selected VM
      const dispatched = await TaskDispatcher.dispatch(task, profile, decisionResult.selectedVm, runId);
      if (dispatched) {
        scheduledCount++;
      }
    }

    const duration = performance.now() - cycleStart;
    const run: SchedulerRun = {
      id: runId,
      schedulerType: config.defaultScheduler,
      mode: config.weightingMode,
      tasksEvaluated: sortedTasks.length,
      tasksScheduled: scheduledCount,
      executionTimeMs: Number(duration.toFixed(2)),
      status: 'COMPLETED',
      createdAt: new Date().toISOString(),
    };

    db.recordSchedulerRun(run);
    eventBroadcaster.emit('SCHEDULER_CYCLE', { run });

    this.isProcessingCycle = false;
    return run;
  }
}

export const schedulerWorker = new SchedulerWorker();
