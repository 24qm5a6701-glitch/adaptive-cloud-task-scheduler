/**
 * Demo External Application Client
 * Simulates external applications (e.g., Image Processing Service, Video Transcoder)
 * submitting computational tasks to the AdaptiveAI Cloud Scheduler via REST API.
 */

export interface ExternalTaskPayload {
  externalTaskId: string;
  applicationId: string;
  taskType: 'IMAGE_PROCESSING' | 'VIDEO_PROCESSING' | 'DOCUMENT_ANALYSIS' | 'DATA_ANALYTICS' | 'ML_INFERENCE' | 'SYNTHETIC_BENCHMARK';
  priority: number;
  deadline?: string;
  cpuRequirement: number;
  ramRequirement: number;
  storageRequirement: number;
  bandwidthRequirement: number;
  inputSizeMb: number;
  estimatedOperations: number;
  metadata?: Record<string, unknown>;
}

export class WorkloadGeneratorClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(baseUrl: string = 'http://localhost:3000/api', apiKey: string = 'sk_live_adaptive_image_processor_key_2026') {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
  }

  public async submitTask(payload: ExternalTaskPayload): Promise<any> {
    const res = await fetch(`${this.baseUrl}/v1/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `HTTP ${res.status}`);
    }

    return res.json();
  }

  public async submitImageProcessingTask(options?: Partial<ExternalTaskPayload>): Promise<any> {
    const taskId = `EXT-IMG-${Date.now().toString().slice(-5)}`;
    return this.submitTask({
      externalTaskId: taskId,
      applicationId: 'app_image_proc',
      taskType: 'IMAGE_PROCESSING',
      priority: options?.priority || 8,
      deadline: options?.deadline || new Date(Date.now() + 60000).toISOString(),
      cpuRequirement: options?.cpuRequirement || 4,
      ramRequirement: options?.ramRequirement || 8,
      storageRequirement: options?.storageRequirement || 20,
      bandwidthRequirement: options?.bandwidthRequirement || 50,
      inputSizeMb: options?.inputSizeMb || 250,
      estimatedOperations: options?.estimatedOperations || 160000000,
      metadata: {
        source: 'demo-external-app',
        resolution: '4K_UHD',
        filter: 'LANCZOS_RESCALE_AND_BILATERAL_DENOISE',
        ...options?.metadata,
      },
    });
  }

  public async submitVideoTranscodeTask(options?: Partial<ExternalTaskPayload>): Promise<any> {
    const taskId = `EXT-VID-${Date.now().toString().slice(-5)}`;
    return this.submitTask({
      externalTaskId: taskId,
      applicationId: 'app_video_proc',
      taskType: 'VIDEO_PROCESSING',
      priority: options?.priority || 9,
      deadline: options?.deadline || new Date(Date.now() + 90000).toISOString(),
      cpuRequirement: options?.cpuRequirement || 8,
      ramRequirement: options?.ramRequirement || 16,
      storageRequirement: options?.storageRequirement || 60,
      bandwidthRequirement: options?.bandwidthRequirement || 150,
      inputSizeMb: options?.inputSizeMb || 650,
      estimatedOperations: options?.estimatedOperations || 480000000,
      metadata: {
        source: 'demo-external-app',
        codec: 'H265_AV1',
        fps: 60,
        ...options?.metadata,
      },
    });
  }

  public async submitAnalyticsTask(options?: Partial<ExternalTaskPayload>): Promise<any> {
    const taskId = `EXT-DATA-${Date.now().toString().slice(-5)}`;
    return this.submitTask({
      externalTaskId: taskId,
      applicationId: 'app_data_analytics',
      taskType: 'DATA_ANALYTICS',
      priority: options?.priority || 6,
      deadline: options?.deadline || new Date(Date.now() + 120000).toISOString(),
      cpuRequirement: options?.cpuRequirement || 4,
      ramRequirement: options?.ramRequirement || 32,
      storageRequirement: options?.storageRequirement || 40,
      bandwidthRequirement: options?.bandwidthRequirement || 100,
      inputSizeMb: options?.inputSizeMb || 450,
      estimatedOperations: options?.estimatedOperations || 300000000,
      metadata: {
        source: 'demo-external-app',
        queryPlan: 'DISTRIBUTED_HASH_JOIN',
        ...options?.metadata,
      },
    });
  }

  public async submitBurst(count: number = 5): Promise<any[]> {
    const promises: Promise<any>[] = [];
    for (let i = 0; i < count; i++) {
      if (i % 3 === 0) promises.push(this.submitImageProcessingTask());
      else if (i % 3 === 1) promises.push(this.submitVideoTranscodeTask());
      else promises.push(this.submitAnalyticsTask());
    }
    return Promise.all(promises);
  }
}

export const demoClient = new WorkloadGeneratorClient();
