import {
  Task,
  VirtualMachine,
  Application,
  SchedulerDecision,
  Experiment,
  SystemLog,
  SchedulerConfig,
  OverviewMetrics,
  TaskProfile,
  TaskStatusHistory,
  ExecutionRecord,
  HealthReportConfig,
  GeneratedReportItem,
  ReportFormat
} from './types';

const BASE_URL = '/api';

export class ApiClient {
  private static getHeaders(apiKey?: string): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const storedApiKey = localStorage.getItem('adaptiveai_api_key');
    const effectiveApiKey = apiKey || storedApiKey;
    if (effectiveApiKey) {
      headers['X-API-Key'] = effectiveApiKey;
    }
    const token = localStorage.getItem('adaptiveai_jwt_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  // Health
  public static async getHealth() {
    const res = await fetch(`${BASE_URL}/health`);
    return res.json();
  }

  // Overview Metrics
  public static async getOverviewMetrics(): Promise<OverviewMetrics> {
    const res = await fetch(`${BASE_URL}/v1/monitor/overview`);
    return res.json();
  }

  // Tasks
  public static async getTasks(filters?: { status?: string; taskType?: string; assignedVmId?: string }): Promise<Task[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.taskType) params.set('taskType', filters.taskType);
    if (filters?.assignedVmId) params.set('assignedVmId', filters.assignedVmId);

    const res = await fetch(`${BASE_URL}/v1/tasks?${params.toString()}`);
    return res.json();
  }

  public static async getTaskDetails(taskId: string): Promise<{
    task: Task;
    profile?: TaskProfile;
    history: TaskStatusHistory[];
    decision?: SchedulerDecision;
    executionRecord?: ExecutionRecord;
  }> {
    const res = await fetch(`${BASE_URL}/v1/tasks/${taskId}`);
    return res.json();
  }

  public static async submitTask(payload: any, apiKey?: string): Promise<{
    taskId: string;
    externalTaskId: string;
    status: string;
    message: string;
  }> {
    const res = await fetch(`${BASE_URL}/v1/tasks`, {
      method: 'POST',
      headers: this.getHeaders(apiKey),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to submit task (HTTP ${res.status})`);
    }
    return res.json();
  }

  public static async submitBatchTasks(tasks: any[], apiKey?: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/tasks/batch`, {
      method: 'POST',
      headers: this.getHeaders(apiKey),
      body: JSON.stringify({ tasks }),
    });
    return res.json();
  }

  public static async cancelTask(taskId: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/tasks/${taskId}/cancel`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return res.json();
  }

  // Virtual Machines
  public static async getVms(): Promise<VirtualMachine[]> {
    const res = await fetch(`${BASE_URL}/v1/vms`);
    return res.json();
  }

  public static async updateVm(id: string, updates: Partial<VirtualMachine>): Promise<VirtualMachine> {
    const res = await fetch(`${BASE_URL}/v1/vms/${id}`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify(updates),
    });
    return res.json();
  }

  // Applications
  public static async getApplications(): Promise<Application[]> {
    const res = await fetch(`${BASE_URL}/v1/applications`);
    return res.json();
  }

  public static async createApplication(name: string, description: string, taskTypes: string[]): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/applications`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ name, description, taskTypes }),
    });
    return res.json();
  }

  // Scheduler Control & Decisions
  public static async getSchedulerStatus(): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/scheduler/status`);
    return res.json();
  }

  public static async runSchedulerCycle(): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/scheduler/run`, { method: 'POST' });
    return res.json();
  }

  public static async pauseScheduler(): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/scheduler/pause`, { method: 'POST' });
    return res.json();
  }

  public static async resumeScheduler(): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/scheduler/resume`, { method: 'POST' });
    return res.json();
  }

  public static async getSchedulerConfig(): Promise<SchedulerConfig> {
    const res = await fetch(`${BASE_URL}/v1/scheduler/config`);
    return res.json();
  }

  public static async updateSchedulerConfig(config: Partial<SchedulerConfig>): Promise<SchedulerConfig> {
    const res = await fetch(`${BASE_URL}/v1/scheduler/config`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(config),
    });
    return res.json();
  }

  public static async getDecisions(limit: number = 50): Promise<SchedulerDecision[]> {
    const res = await fetch(`${BASE_URL}/v1/scheduling-decisions?limit=${limit}`);
    return res.json();
  }

  public static async getDecisionById(id: string): Promise<SchedulerDecision> {
    const res = await fetch(`${BASE_URL}/v1/scheduling-decisions/${id}`);
    return res.json();
  }

  // ML Models
  public static async getModelMetrics(): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/models/metrics`);
    return res.json();
  }

  public static async trainModels(samples: number = 2000): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/models/train`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ samples }),
    });
    return res.json();
  }

  public static async setActiveModel(model: string): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/models/set-active`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ model }),
    });
    return res.json();
  }

  // Experiments
  public static async getExperiments(): Promise<Experiment[]> {
    const res = await fetch(`${BASE_URL}/v1/experiments`);
    return res.json();
  }

  public static async runExperiment(params: {
    name?: string;
    scenario: string;
    scheduler: string;
    taskCount: number;
    seed: number;
    ablationOption?: string;
  }): Promise<Experiment> {
    const res = await fetch(`${BASE_URL}/v1/experiments`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(params),
    });
    return res.json();
  }

  public static async runBenchmarkSuite(params: {
    scenario: string;
    taskCount: number;
    seed: number;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/experiments/benchmark`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(params),
    });
    return res.json();
  }

  // Logs
  public static async getLogs(category?: string, limit: number = 100): Promise<SystemLog[]> {
    const url = category
      ? `${BASE_URL}/v1/logs?category=${category}&limit=${limit}`
      : `${BASE_URL}/v1/logs?limit=${limit}`;
    const res = await fetch(url);
    return res.json();
  }

  // Production Batch Workload Dispatcher
  public static async dispatchBatchWorkload(): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/workload/dispatch-batch`, { method: 'POST' });
    return res.json();
  }

  public static async runCompleteDemo(): Promise<any> {
    return this.dispatchBatchWorkload();
  }

  public static async resetInfrastructure(): Promise<any> {
    const res = await fetch(`${BASE_URL}/v1/workload/reset`, { method: 'POST' });
    return res.json();
  }

  public static async resetDemo(): Promise<any> {
    return this.resetInfrastructure();
  }

  // ==========================================
  // Health Reports & Scheduled Dispatch
  // ==========================================
  public static async getReportConfig(): Promise<HealthReportConfig> {
    const res = await fetch(`${BASE_URL}/v1/reports/config`);
    return res.json();
  }

  public static async saveReportConfig(config: Partial<HealthReportConfig>): Promise<{ message: string; config: HealthReportConfig }> {
    const res = await fetch(`${BASE_URL}/v1/reports/config`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(config),
    });
    return res.json();
  }

  public static async getReportArchive(): Promise<GeneratedReportItem[]> {
    const res = await fetch(`${BASE_URL}/v1/reports/archive`);
    return res.json();
  }

  public static async generateReport(format: ReportFormat): Promise<{ message: string; report: GeneratedReportItem }> {
    const res = await fetch(`${BASE_URL}/v1/reports/generate`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ format }),
    });
    return res.json();
  }

  public static async sendTestEmailReport(recipients: string[], format: ReportFormat = 'HTML'): Promise<{ success: boolean; message: string; report: GeneratedReportItem }> {
    const res = await fetch(`${BASE_URL}/v1/reports/send-email`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ recipients, format }),
    });
    return res.json();
  }

  // Authentication: Dashboard user login
  public static async loginUser(credentials: { username: string; password: string }): Promise<{ token?: string; user?: any; error?: string }> {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    return res.json();
  }

  public static async loginAdmin(credentials: { username: string; password: string }) {
    return this.loginUser(credentials);
  }

  // Authentication: Dashboard user registration
  public static async registerUser(payload: { username: string; email: string; password: string; role?: string }): Promise<{ token?: string; user?: any; error?: string }> {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  // Authentication: External Client Application login
  public static async loginApplication(apiKey: string): Promise<{ message?: string; application?: any; error?: string }> {
    const res = await fetch(`${BASE_URL}/v1/applications/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey }),
    });
    return res.json();
  }

  // Authentication: Current User
  public static async getCurrentAuthUser(): Promise<any> {
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: this.getHeaders(),
    });
    return res.json();
  }
}

