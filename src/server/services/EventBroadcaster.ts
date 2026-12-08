import { Response } from 'express';

export interface SchedulerEvent {
  type:
    | 'TASK_RECEIVED'
    | 'TASK_QUEUED'
    | 'TASK_PROFILED'
    | 'PREDICTION_COMPLETED'
    | 'RESOURCE_SCAN'
    | 'CANDIDATES_SELECTED'
    | 'CONTEXT_ANALYZED'
    | 'WEIGHTS_CALCULATED'
    | 'VM_SCORED'
    | 'VM_SELECTED'
    | 'TASK_ASSIGNED'
    | 'TASK_STARTED'
    | 'TASK_COMPLETED'
    | 'TASK_FAILED'
    | 'VM_RELEASED'
    | 'VM_STATE_CHANGED'
    | 'SCHEDULER_CYCLE'
    | 'EXPERIMENT_UPDATE'
    | 'GA_RUN_STARTED'
    | 'GA_GENERATION_COMPLETED'
    | 'GA_BEST_SOLUTION_UPDATED'
    | 'GA_RUN_COMPLETED'
    | 'GA_RUN_FAILED'
    | 'GA_SOLUTION_APPLIED'
    | 'GA_SOLUTION_ROLLED_BACK';
  payload: Record<string, unknown>;
  timestamp: string;
}

class EventBroadcaster {
  private clients: Set<Response> = new Set();

  public addClient(res: Response): void {
    this.clients.add(res);
  }

  public removeClient(res: Response): void {
    this.clients.delete(res);
  }

  public broadcast(event: SchedulerEvent): void {
    const data = `data: ${JSON.stringify(event)}\n\n`;
    for (const client of this.clients) {
      try {
        client.write(data);
      } catch (err) {
        this.clients.delete(client);
      }
    }
  }

  public emit(type: SchedulerEvent['type'], payload: Record<string, unknown>): void {
    const event: SchedulerEvent = {
      type,
      payload,
      timestamp: new Date().toISOString(),
    };
    this.broadcast(event);
  }

  public getClientCount(): number {
    return this.clients.size;
  }
}

export const eventBroadcaster = new EventBroadcaster();
