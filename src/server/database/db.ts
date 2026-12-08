import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  User,
  Application,
  VirtualMachine,
  Task,
  TaskStatusHistory,
  TaskProfile,
  SchedulerRun,
  SchedulerDecision,
  ExecutionRecord,
  Experiment,
  SystemLog,
  SchedulerConfig,
  TaskStatus,
  VmStatus,
  GaRun,
  GaConfigurationVersion
} from './types';

export const DEFAULT_SCHEDULER_CONFIG: SchedulerConfig = {
  maxCandidateVms: 5,
  schedulerIntervalMs: 2500,
  monitorIntervalMs: 2000,
  defaultScheduler: 'ADAPTIVE_AI',
  weightingMode: 'DYNAMIC',
  queuePolicy: 'PRIORITY_DEADLINE_AGING',
  agingFactor: 0.05,
  urgencyFactor: 2.0,
  loadCoefficients: {
    a1Cpu: 0.35,
    a2Ram: 0.25,
    a3Queue: 0.25,
    a4Overload: 0.15,
  },
  baseWeights: {
    time: 0.25,
    utilization: 0.20,
    loadBalance: 0.20,
    energy: 0.15,
    cost: 0.10,
    deadline: 0.10,
  },
  minWeight: 0.05,
  maxWeight: 0.50,
  smoothingAlpha: 0.70,
  simulationTimeScale: 1.0,
};

interface DatabaseState {
  users: User[];
  applications: Application[];
  virtualMachines: VirtualMachine[];
  tasks: Task[];
  taskStatusHistory: TaskStatusHistory[];
  taskProfiles: TaskProfile[];
  schedulerRuns: SchedulerRun[];
  schedulerDecisions: SchedulerDecision[];
  executionRecords: ExecutionRecord[];
  experiments: Experiment[];
  systemLogs: SystemLog[];
  config: SchedulerConfig;
  gaRuns: GaRun[];
  gaVersions: GaConfigurationVersion[];
}

class Database {
  private state: DatabaseState;
  private filePath: string;
  private isSaving: boolean = false;
  private hasPendingSave: boolean = false;

  constructor() {
    const dataDir = path.resolve(process.cwd(), '.data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.filePath = path.join(dataDir, 'db_store.json');
    this.state = this.loadOrInitialize();
  }

  private loadOrInitialize(): DatabaseState {
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed.virtualMachines && parsed.virtualMachines.length > 0) {
          if (!parsed.gaRuns) parsed.gaRuns = [];
          if (!parsed.gaVersions) parsed.gaVersions = [];
          return parsed;
        }
      } catch (err) {
        console.error('Failed to parse existing db_store.json, re-seeding...', err);
      }
    }
    const seeded = this.createSeedData();
    this.persistSync(seeded);
    return seeded;
  }

  private persistSync(state: DatabaseState): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(state, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write database file', err);
    }
  }

  public save(): void {
    if (this.isSaving) {
      this.hasPendingSave = true;
      return;
    }
    this.isSaving = true;
    fs.writeFile(this.filePath, JSON.stringify(this.state, null, 2), 'utf-8', (err) => {
      this.isSaving = false;
      if (err) {
        console.error('Async DB save failed:', err);
      }
      if (this.hasPendingSave) {
        this.hasPendingSave = false;
        this.save();
      }
    });
  }

  private hashKey(key: string): string {
    return crypto.createHash('sha256').update(key).digest('hex');
  }

  private createSeedData(): DatabaseState {
    const now = new Date().toISOString();

    const users: User[] = [
      {
        id: 'usr_admin_01',
        username: 'admin',
        email: 'admin@cloudsim.internal',
        passwordHash: '$2a$10$wT2M.xOQ3p5OqI4y6F7lre0Y9S5e6/Z7z/4Qp.n4eM2lD9y7B/12e', // bcrypt for admin123
        role: 'ADMIN',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'usr_researcher_01',
        username: 'researcher',
        email: 'researcher@academic.edu',
        passwordHash: '$2a$10$wT2M.xOQ3p5OqI4y6F7lre0Y9S5e6/Z7z/4Qp.n4eM2lD9y7B/12e', // bcrypt for researcher123
        role: 'RESEARCHER',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'usr_app_01',
        username: 'appuser',
        email: 'client@imageproc.ai',
        passwordHash: '$2a$10$wT2M.xOQ3p5OqI4y6F7lre0Y9S5e6/Z7z/4Qp.n4eM2lD9y7B/12e',
        role: 'APPLICATION_USER',
        createdAt: now,
        updatedAt: now,
      },
    ];

    // Seed Applications with predefined API keys for easy demo testing
    const defaultKey = 'sk_live_adaptive_image_processor_key_2026';
    const videoKey = 'sk_live_adaptive_video_streamer_key_2026';
    const analyticsKey = 'sk_live_adaptive_data_analytics_key_2026';

    const applications: Application[] = [
      {
        id: 'app_image_proc',
        name: 'Image Processing Application',
        description: 'High-throughput computer vision, image filtering, and facial landmark recognition pipeline.',
        apiKeyHash: this.hashKey(defaultKey),
        apiKeyPreview: 'sk_live_...2026',
        rawApiKey: defaultKey,
        ownerId: 'usr_app_01',
        status: 'ACTIVE',
        taskTypes: ['IMAGE_PROCESSING'],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'app_video_proc',
        name: 'Video Transcoding Cluster',
        description: '4K/H.265 chunked video encoding, frame extraction, and automated content tagging.',
        apiKeyHash: this.hashKey(videoKey),
        apiKeyPreview: 'sk_live_...2026',
        rawApiKey: videoKey,
        ownerId: 'usr_app_01',
        status: 'ACTIVE',
        taskTypes: ['VIDEO_PROCESSING'],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'app_data_analytics',
        name: 'Distributed Analytics Platform',
        description: 'Real-time telemetry aggregation, OLAP map-reduce aggregations, and log pattern anomaly detection.',
        apiKeyHash: this.hashKey(analyticsKey),
        apiKeyPreview: 'sk_live_...2026',
        rawApiKey: analyticsKey,
        ownerId: 'usr_researcher_01',
        status: 'ACTIVE',
        taskTypes: ['DATA_ANALYTICS', 'DOCUMENT_ANALYSIS', 'ML_INFERENCE'],
        createdAt: now,
        updatedAt: now,
      },
    ];

    // 15 Heterogeneous Virtual Machines across 3 Datacenters & 5 Host types
    const virtualMachines: VirtualMachine[] = [
      {
        id: 'VM-01',
        name: 'c6g.xlarge-dc1-01',
        vmType: 'COMPUTE_OPTIMIZED',
        hostId: 'HOST-DC1-ALPHA',
        dataCenterId: 'DC-US-EAST',
        cpuCores: 4,
        ramGb: 8,
        storageGb: 80,
        bandwidthMbps: 1000,
        mips: 3200,
        costPerSecond: 0.038,
        energyRateWatts: 95,
        idleEnergyRateWatts: 35,
        cpuUtilization: 14.5,
        ramUtilization: 22.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: true,
        status: 'AVAILABLE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-02',
        name: 'c6g.2xlarge-dc1-02',
        vmType: 'COMPUTE_OPTIMIZED',
        hostId: 'HOST-DC1-ALPHA',
        dataCenterId: 'DC-US-EAST',
        cpuCores: 8,
        ramGb: 16,
        storageGb: 160,
        bandwidthMbps: 2500,
        mips: 3600,
        costPerSecond: 0.076,
        energyRateWatts: 140,
        idleEnergyRateWatts: 45,
        cpuUtilization: 68.0,
        ramUtilization: 55.4,
        queueLength: 1,
        activeTaskCount: 1,
        available: false,
        status: 'BUSY',
        currentTaskId: 'TASK-DEMO-02',
        estimatedFreeAt: new Date(Date.now() + 14000).toISOString(),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-03',
        name: 'r6g.xlarge-dc1-03',
        vmType: 'MEMORY_OPTIMIZED',
        hostId: 'HOST-DC1-BETA',
        dataCenterId: 'DC-US-EAST',
        cpuCores: 4,
        ramGb: 32,
        storageGb: 120,
        bandwidthMbps: 1500,
        mips: 3000,
        costPerSecond: 0.062,
        energyRateWatts: 110,
        idleEnergyRateWatts: 40,
        cpuUtilization: 18.2,
        ramUtilization: 31.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: true,
        status: 'AVAILABLE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-04',
        name: 'm6g.xlarge-dc1-04',
        vmType: 'GENERAL_PURPOSE',
        hostId: 'HOST-DC1-BETA',
        dataCenterId: 'DC-US-EAST',
        cpuCores: 4,
        ramGb: 16,
        storageGb: 100,
        bandwidthMbps: 1000,
        mips: 2800,
        costPerSecond: 0.045,
        energyRateWatts: 105,
        idleEnergyRateWatts: 38,
        cpuUtilization: 93.4,
        ramUtilization: 89.1,
        queueLength: 4,
        activeTaskCount: 2,
        available: false,
        status: 'OVERLOADED',
        currentTaskId: 'TASK-DEMO-04',
        estimatedFreeAt: new Date(Date.now() + 38000).toISOString(),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-05',
        name: 'm6g.2xlarge-dc2-05',
        vmType: 'GENERAL_PURPOSE',
        hostId: 'HOST-DC2-GAMMA',
        dataCenterId: 'DC-EU-CENTRAL',
        cpuCores: 8,
        ramGb: 32,
        storageGb: 200,
        bandwidthMbps: 3000,
        mips: 3400,
        costPerSecond: 0.088,
        energyRateWatts: 160,
        idleEnergyRateWatts: 50,
        cpuUtilization: 42.0,
        ramUtilization: 38.5,
        queueLength: 0,
        activeTaskCount: 0,
        available: true,
        status: 'AVAILABLE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-06',
        name: 'c6g.4xlarge-dc2-06',
        vmType: 'COMPUTE_OPTIMIZED',
        hostId: 'HOST-DC2-GAMMA',
        dataCenterId: 'DC-EU-CENTRAL',
        cpuCores: 16,
        ramGb: 32,
        storageGb: 300,
        bandwidthMbps: 5000,
        mips: 4000,
        costPerSecond: 0.152,
        energyRateWatts: 240,
        idleEnergyRateWatts: 65,
        cpuUtilization: 8.0,
        ramUtilization: 15.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: true,
        status: 'AVAILABLE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-07',
        name: 'r6g.2xlarge-dc2-07',
        vmType: 'MEMORY_OPTIMIZED',
        hostId: 'HOST-DC2-DELTA',
        dataCenterId: 'DC-EU-CENTRAL',
        cpuCores: 8,
        ramGb: 64,
        storageGb: 250,
        bandwidthMbps: 3500,
        mips: 3200,
        costPerSecond: 0.124,
        energyRateWatts: 175,
        idleEnergyRateWatts: 55,
        cpuUtilization: 25.0,
        ramUtilization: 42.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: true,
        status: 'AVAILABLE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-08',
        name: 'i3en.xlarge-dc2-08',
        vmType: 'STORAGE_OPTIMIZED',
        hostId: 'HOST-DC2-DELTA',
        dataCenterId: 'DC-EU-CENTRAL',
        cpuCores: 4,
        ramGb: 32,
        storageGb: 1200,
        bandwidthMbps: 2000,
        mips: 2600,
        costPerSecond: 0.095,
        energyRateWatts: 150,
        idleEnergyRateWatts: 48,
        cpuUtilization: 55.0,
        ramUtilization: 60.0,
        queueLength: 1,
        activeTaskCount: 1,
        available: false,
        status: 'BUSY',
        currentTaskId: 'TASK-DEMO-08',
        estimatedFreeAt: new Date(Date.now() + 18000).toISOString(),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-09',
        name: 'c6g.xlarge-dc3-09',
        vmType: 'COMPUTE_OPTIMIZED',
        hostId: 'HOST-DC3-EPSILON',
        dataCenterId: 'DC-AP-EAST',
        cpuCores: 4,
        ramGb: 8,
        storageGb: 80,
        bandwidthMbps: 1200,
        mips: 3100,
        costPerSecond: 0.039,
        energyRateWatts: 92,
        idleEnergyRateWatts: 34,
        cpuUtilization: 10.0,
        ramUtilization: 19.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: true,
        status: 'AVAILABLE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-10',
        name: 'm6g.xlarge-dc3-10',
        vmType: 'GENERAL_PURPOSE',
        hostId: 'HOST-DC3-EPSILON',
        dataCenterId: 'DC-AP-EAST',
        cpuCores: 4,
        ramGb: 16,
        storageGb: 120,
        bandwidthMbps: 1500,
        mips: 2900,
        costPerSecond: 0.046,
        energyRateWatts: 102,
        idleEnergyRateWatts: 36,
        cpuUtilization: 74.0,
        ramUtilization: 68.0,
        queueLength: 2,
        activeTaskCount: 1,
        available: false,
        status: 'BUSY',
        currentTaskId: 'TASK-DEMO-10',
        estimatedFreeAt: new Date(Date.now() + 22000).toISOString(),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-11',
        name: 'c6g.2xlarge-dc3-11',
        vmType: 'COMPUTE_OPTIMIZED',
        hostId: 'HOST-DC3-ZETA',
        dataCenterId: 'DC-AP-EAST',
        cpuCores: 8,
        ramGb: 16,
        storageGb: 180,
        bandwidthMbps: 2800,
        mips: 3500,
        costPerSecond: 0.078,
        energyRateWatts: 145,
        idleEnergyRateWatts: 46,
        cpuUtilization: 12.0,
        ramUtilization: 24.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: true,
        status: 'AVAILABLE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-12',
        name: 'r6g.xlarge-dc3-12',
        vmType: 'MEMORY_OPTIMIZED',
        hostId: 'HOST-DC3-ZETA',
        dataCenterId: 'DC-AP-EAST',
        cpuCores: 4,
        ramGb: 32,
        storageGb: 150,
        bandwidthMbps: 1800,
        mips: 3050,
        costPerSecond: 0.064,
        energyRateWatts: 112,
        idleEnergyRateWatts: 42,
        cpuUtilization: 31.0,
        ramUtilization: 45.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: true,
        status: 'AVAILABLE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-13',
        name: 't4g.medium-dc1-13',
        vmType: 'GENERAL_PURPOSE',
        hostId: 'HOST-DC1-ALPHA',
        dataCenterId: 'DC-US-EAST',
        cpuCores: 2,
        ramGb: 4,
        storageGb: 40,
        bandwidthMbps: 600,
        mips: 2200,
        costPerSecond: 0.018,
        energyRateWatts: 60,
        idleEnergyRateWatts: 22,
        cpuUtilization: 0.0,
        ramUtilization: 0.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: false,
        status: 'MAINTENANCE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-14',
        name: 'c6g.metal-dc2-14',
        vmType: 'COMPUTE_OPTIMIZED',
        hostId: 'HOST-DC2-GAMMA',
        dataCenterId: 'DC-EU-CENTRAL',
        cpuCores: 32,
        ramGb: 64,
        storageGb: 800,
        bandwidthMbps: 10000,
        mips: 4800,
        costPerSecond: 0.320,
        energyRateWatts: 420,
        idleEnergyRateWatts: 110,
        cpuUtilization: 19.5,
        ramUtilization: 28.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: true,
        status: 'AVAILABLE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'VM-15',
        name: 'i3en.2xlarge-dc3-15',
        vmType: 'STORAGE_OPTIMIZED',
        hostId: 'HOST-DC3-ZETA',
        dataCenterId: 'DC-AP-EAST',
        cpuCores: 8,
        ramGb: 64,
        storageGb: 2500,
        bandwidthMbps: 4000,
        mips: 2900,
        costPerSecond: 0.180,
        energyRateWatts: 220,
        idleEnergyRateWatts: 70,
        cpuUtilization: 0.0,
        ramUtilization: 0.0,
        queueLength: 0,
        activeTaskCount: 0,
        available: false,
        status: 'OFFLINE',
        currentTaskId: null,
        estimatedFreeAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ];

    // Seed Tasks representing different dynamic workloads
    const tasks: Task[] = [
      {
        id: 'TASK-1001',
        externalTaskId: 'EXT-IMG-901',
        applicationId: 'app_image_proc',
        taskType: 'IMAGE_PROCESSING',
        status: 'QUEUED',
        priority: 8,
        arrivalTime: new Date(Date.now() - 30000).toISOString(),
        deadline: new Date(Date.now() + 45000).toISOString(),
        cpuRequirement: 4,
        ramRequirement: 8,
        storageRequirement: 15,
        bandwidthRequirement: 50,
        inputSizeMb: 245,
        estimatedOperations: 180000000,
        waitingTime: 30.0,
        executionMode: 'SIMULATION',
        metadata: { filterType: 'GAUSSIAN_BLUR_PYRAMID', resolution: '3840x2160' },
        createdAt: new Date(Date.now() - 30000).toISOString(),
        updatedAt: now,
      },
      {
        id: 'TASK-1002',
        externalTaskId: 'EXT-VID-402',
        applicationId: 'app_video_proc',
        taskType: 'VIDEO_PROCESSING',
        status: 'QUEUED',
        priority: 9,
        arrivalTime: new Date(Date.now() - 22000).toISOString(),
        deadline: new Date(Date.now() + 60000).toISOString(),
        cpuRequirement: 8,
        ramRequirement: 16,
        storageRequirement: 50,
        bandwidthRequirement: 150,
        inputSizeMb: 620,
        estimatedOperations: 450000000,
        waitingTime: 22.0,
        executionMode: 'SIMULATION',
        metadata: { codec: 'HEVC', frameCount: 1800, targetBitrate: '8Mbps' },
        createdAt: new Date(Date.now() - 22000).toISOString(),
        updatedAt: now,
      },
      {
        id: 'TASK-1003',
        externalTaskId: 'EXT-DATA-110',
        applicationId: 'app_data_analytics',
        taskType: 'DATA_ANALYTICS',
        status: 'QUEUED',
        priority: 6,
        arrivalTime: new Date(Date.now() - 15000).toISOString(),
        deadline: new Date(Date.now() + 90000).toISOString(),
        cpuRequirement: 4,
        ramRequirement: 12,
        storageRequirement: 30,
        bandwidthRequirement: 80,
        inputSizeMb: 350,
        estimatedOperations: 220000000,
        waitingTime: 15.0,
        executionMode: 'SIMULATION',
        metadata: { aggregation: 'ROLLING_WINDOW_QUANTILES', partitions: 16 },
        createdAt: new Date(Date.now() - 15000).toISOString(),
        updatedAt: now,
      },
      {
        id: 'TASK-1004',
        externalTaskId: 'EXT-DOC-808',
        applicationId: 'app_data_analytics',
        taskType: 'DOCUMENT_ANALYSIS',
        status: 'QUEUED',
        priority: 4,
        arrivalTime: new Date(Date.now() - 8000).toISOString(),
        deadline: new Date(Date.now() + 180000).toISOString(),
        cpuRequirement: 2,
        ramRequirement: 4,
        storageRequirement: 10,
        bandwidthRequirement: 20,
        inputSizeMb: 45,
        estimatedOperations: 65000000,
        waitingTime: 8.0,
        executionMode: 'SIMULATION',
        metadata: { ocrEngine: 'TESSERACT_ENHANCED', pages: 120 },
        createdAt: new Date(Date.now() - 8000).toISOString(),
        updatedAt: now,
      },
      {
        id: 'TASK-1005',
        externalTaskId: 'EXT-ML-552',
        applicationId: 'app_data_analytics',
        taskType: 'ML_INFERENCE',
        status: 'QUEUED',
        priority: 7,
        arrivalTime: new Date(Date.now() - 4000).toISOString(),
        deadline: new Date(Date.now() + 35000).toISOString(),
        cpuRequirement: 4,
        ramRequirement: 16,
        storageRequirement: 20,
        bandwidthRequirement: 60,
        inputSizeMb: 180,
        estimatedOperations: 280000000,
        waitingTime: 4.0,
        executionMode: 'SIMULATION',
        metadata: { model: 'RESNET_50_FEATURE_EXTRACT', batchSize: 32 },
        createdAt: new Date(Date.now() - 4000).toISOString(),
        updatedAt: now,
      },
      {
        id: 'TASK-DEMO-02',
        externalTaskId: 'EXT-VID-301',
        applicationId: 'app_video_proc',
        taskType: 'VIDEO_PROCESSING',
        status: 'RUNNING',
        priority: 8,
        arrivalTime: new Date(Date.now() - 18000).toISOString(),
        deadline: new Date(Date.now() + 40000).toISOString(),
        cpuRequirement: 6,
        ramRequirement: 12,
        storageRequirement: 40,
        bandwidthRequirement: 120,
        inputSizeMb: 480,
        estimatedOperations: 380000000,
        predictedExecutionTime: 22.4,
        waitingTime: 4.0,
        startTime: new Date(Date.now() - 14000).toISOString(),
        assignedVmId: 'VM-02',
        executionMode: 'SIMULATION',
        metadata: { codec: 'H264' },
        createdAt: new Date(Date.now() - 18000).toISOString(),
        updatedAt: now,
      },
      {
        id: 'TASK-DEMO-04',
        externalTaskId: 'EXT-DATA-099',
        applicationId: 'app_data_analytics',
        taskType: 'DATA_ANALYTICS',
        status: 'RUNNING',
        priority: 7,
        arrivalTime: new Date(Date.now() - 45000).toISOString(),
        deadline: new Date(Date.now() + 50000).toISOString(),
        cpuRequirement: 4,
        ramRequirement: 14,
        storageRequirement: 80,
        bandwidthRequirement: 90,
        inputSizeMb: 520,
        estimatedOperations: 410000000,
        predictedExecutionTime: 36.8,
        waitingTime: 8.2,
        startTime: new Date(Date.now() - 36800).toISOString(),
        assignedVmId: 'VM-04',
        executionMode: 'SIMULATION',
        metadata: { query: 'MULTI_INDEX_SHUFFLE' },
        createdAt: new Date(Date.now() - 45000).toISOString(),
        updatedAt: now,
      },
      {
        id: 'TASK-COMPLETED-01',
        externalTaskId: 'EXT-IMG-880',
        applicationId: 'app_image_proc',
        taskType: 'IMAGE_PROCESSING',
        status: 'COMPLETED',
        priority: 7,
        arrivalTime: new Date(Date.now() - 90000).toISOString(),
        deadline: new Date(Date.now() - 10000).toISOString(),
        cpuRequirement: 4,
        ramRequirement: 8,
        storageRequirement: 10,
        bandwidthRequirement: 40,
        inputSizeMb: 180,
        estimatedOperations: 120000000,
        predictedExecutionTime: 18.5,
        actualExecutionTime: 17.8,
        waitingTime: 3.2,
        startTime: new Date(Date.now() - 86800).toISOString(),
        completionTime: new Date(Date.now() - 69000).toISOString(),
        assignedVmId: 'VM-01',
        executionMode: 'SIMULATION',
        metadata: { filter: 'DENOISE' },
        createdAt: new Date(Date.now() - 90000).toISOString(),
        updatedAt: new Date(Date.now() - 69000).toISOString(),
      },
      {
        id: 'TASK-COMPLETED-02',
        externalTaskId: 'EXT-DOC-701',
        applicationId: 'app_data_analytics',
        taskType: 'DOCUMENT_ANALYSIS',
        status: 'COMPLETED',
        priority: 5,
        arrivalTime: new Date(Date.now() - 120000).toISOString(),
        deadline: new Date(Date.now() - 20000).toISOString(),
        cpuRequirement: 2,
        ramRequirement: 4,
        storageRequirement: 10,
        bandwidthRequirement: 20,
        inputSizeMb: 60,
        estimatedOperations: 70000000,
        predictedExecutionTime: 12.2,
        actualExecutionTime: 11.9,
        waitingTime: 2.1,
        startTime: new Date(Date.now() - 117900).toISOString(),
        completionTime: new Date(Date.now() - 106000).toISOString(),
        assignedVmId: 'VM-03',
        executionMode: 'SIMULATION',
        metadata: { pages: 80 },
        createdAt: new Date(Date.now() - 120000).toISOString(),
        updatedAt: new Date(Date.now() - 106000).toISOString(),
      },
    ];

    const taskStatusHistory: TaskStatusHistory[] = [
      {
        id: 'hist_01',
        taskId: 'TASK-1001',
        previousStatus: null,
        newStatus: 'SUBMITTED',
        timestamp: new Date(Date.now() - 30000).toISOString(),
        reason: 'External REST submission via /api/v1/tasks',
      },
      {
        id: 'hist_02',
        taskId: 'TASK-1001',
        previousStatus: 'SUBMITTED',
        newStatus: 'QUEUED',
        timestamp: new Date(Date.now() - 29900).toISOString(),
        reason: 'Validated and enqueued in persistent priority queue',
      },
      {
        id: 'hist_03',
        taskId: 'TASK-COMPLETED-01',
        previousStatus: 'SUBMITTED',
        newStatus: 'QUEUED',
        timestamp: new Date(Date.now() - 90000).toISOString(),
      },
      {
        id: 'hist_04',
        taskId: 'TASK-COMPLETED-01',
        previousStatus: 'QUEUED',
        newStatus: 'SCHEDULING',
        timestamp: new Date(Date.now() - 87000).toISOString(),
        reason: 'Selected by AdaptiveAI Scheduler cycle',
      },
      {
        id: 'hist_05',
        taskId: 'TASK-COMPLETED-01',
        previousStatus: 'SCHEDULING',
        newStatus: 'ASSIGNED',
        timestamp: new Date(Date.now() - 86900).toISOString(),
        reason: 'Assigned to VM-01 (Score: 0.884)',
      },
      {
        id: 'hist_06',
        taskId: 'TASK-COMPLETED-01',
        previousStatus: 'ASSIGNED',
        newStatus: 'RUNNING',
        timestamp: new Date(Date.now() - 86800).toISOString(),
        reason: 'Dispatched to CloudSim Plus execution target',
      },
      {
        id: 'hist_07',
        taskId: 'TASK-COMPLETED-01',
        previousStatus: 'RUNNING',
        newStatus: 'COMPLETED',
        timestamp: new Date(Date.now() - 69000).toISOString(),
        reason: 'Cloudlet simulation finished successfully',
      },
    ];

    const executionRecords: ExecutionRecord[] = [
      {
        id: 'exec_rec_01',
        taskId: 'TASK-COMPLETED-01',
        vmId: 'VM-01',
        executionTarget: 'CLOUDSIM_PLUS',
        simulationRunId: 'SIM-RUN-SEED-01',
        startTime: new Date(Date.now() - 86800).toISOString(),
        finishTime: new Date(Date.now() - 69000).toISOString(),
        executionTime: 17.8,
        waitingTime: 3.2,
        energyConsumedJoules: 1691.0,
        costUsd: 0.6764,
        deadlineMet: true,
        peakCpuPercent: 78.4,
        peakRamPercent: 44.0,
        createdAt: new Date(Date.now() - 69000).toISOString(),
      },
      {
        id: 'exec_rec_02',
        taskId: 'TASK-COMPLETED-02',
        vmId: 'VM-03',
        executionTarget: 'CLOUDSIM_PLUS',
        simulationRunId: 'SIM-RUN-SEED-02',
        startTime: new Date(Date.now() - 117900).toISOString(),
        finishTime: new Date(Date.now() - 106000).toISOString(),
        executionTime: 11.9,
        waitingTime: 2.1,
        energyConsumedJoules: 1309.0,
        costUsd: 0.7378,
        deadlineMet: true,
        peakCpuPercent: 62.0,
        peakRamPercent: 38.5,
        createdAt: new Date(Date.now() - 106000).toISOString(),
      },
    ];

    // Pre-seeded Comparative Experiments for Research Analysis
    const experiments: Experiment[] = [
      {
        id: 'exp_adaptive_ai_medium',
        name: 'Evaluation: Adaptive AI Scheduler (Medium Load)',
        description: 'Multi-objective dynamic weighting across 100 heterogeneous tasks on 15 VMs.',
        scenario: 'MEDIUM_LOAD',
        scheduler: 'ADAPTIVE_AI',
        taskCount: 100,
        vmCount: 15,
        seed: 42,
        status: 'COMPLETED',
        config: {
          workloadType: 'MIXED',
          arrivalDistribution: 'POISSON',
          weightingMode: 'DYNAMIC',
        },
        results: {
          makespan: 218.4,
          averageWaitingTime: 8.6,
          averageExecutionTime: 21.2,
          throughput: 0.458,
          cpuUtilizationMean: 74.2,
          ramUtilizationMean: 66.8,
          loadImbalanceDegree: 0.162,
          deadlineViolationRate: 0.02,
          totalEnergyJoules: 412800,
          totalCostUsd: 26.45,
          avgDecisionTimeMs: 4.8,
          tasksCompleted: 98,
          tasksFailed: 0,
        },
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        completedAt: new Date(Date.now() - 86000000).toISOString(),
      },
      {
        id: 'exp_fixed_weight_medium',
        name: 'Evaluation: Fixed-Weight Multi-Objective (Medium Load)',
        description: 'Static multi-objective scheduler with fixed base weights (No Dynamic Weight Adaptation).',
        scenario: 'MEDIUM_LOAD',
        scheduler: 'FIXED_WEIGHT',
        taskCount: 100,
        vmCount: 15,
        seed: 42,
        status: 'COMPLETED',
        config: {
          workloadType: 'MIXED',
          arrivalDistribution: 'POISSON',
          weightingMode: 'FIXED',
        },
        results: {
          makespan: 254.1,
          averageWaitingTime: 14.8,
          averageExecutionTime: 23.4,
          throughput: 0.393,
          cpuUtilizationMean: 66.5,
          ramUtilizationMean: 59.2,
          loadImbalanceDegree: 0.285,
          deadlineViolationRate: 0.08,
          totalEnergyJoules: 498200,
          totalCostUsd: 32.80,
          avgDecisionTimeMs: 4.2,
          tasksCompleted: 92,
          tasksFailed: 0,
        },
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        completedAt: new Date(Date.now() - 86000000).toISOString(),
      },
      {
        id: 'exp_fcfs_medium',
        name: 'Baseline: First-Come First-Served (FCFS)',
        description: 'Standard FIFO queuing with first available feasible VM assignment.',
        scenario: 'MEDIUM_LOAD',
        scheduler: 'FCFS',
        taskCount: 100,
        vmCount: 15,
        seed: 42,
        status: 'COMPLETED',
        config: {
          workloadType: 'MIXED',
          arrivalDistribution: 'POISSON',
        },
        results: {
          makespan: 342.6,
          averageWaitingTime: 28.4,
          averageExecutionTime: 26.8,
          throughput: 0.292,
          cpuUtilizationMean: 54.8,
          ramUtilizationMean: 48.0,
          loadImbalanceDegree: 0.542,
          deadlineViolationRate: 0.24,
          totalEnergyJoules: 648000,
          totalCostUsd: 46.12,
          avgDecisionTimeMs: 0.8,
          tasksCompleted: 76,
          tasksFailed: 0,
        },
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        completedAt: new Date(Date.now() - 86000000).toISOString(),
      },
      {
        id: 'exp_round_robin_medium',
        name: 'Baseline: Round Robin (RR)',
        description: 'Cyclic VM assignment without runtime or capacity awareness.',
        scenario: 'MEDIUM_LOAD',
        scheduler: 'ROUND_ROBIN',
        taskCount: 100,
        vmCount: 15,
        seed: 42,
        status: 'COMPLETED',
        config: {
          workloadType: 'MIXED',
          arrivalDistribution: 'POISSON',
        },
        results: {
          makespan: 318.0,
          averageWaitingTime: 24.2,
          averageExecutionTime: 25.5,
          throughput: 0.314,
          cpuUtilizationMean: 58.1,
          ramUtilizationMean: 51.4,
          loadImbalanceDegree: 0.480,
          deadlineViolationRate: 0.19,
          totalEnergyJoules: 615000,
          totalCostUsd: 42.50,
          avgDecisionTimeMs: 0.9,
          tasksCompleted: 81,
          tasksFailed: 0,
        },
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        completedAt: new Date(Date.now() - 86000000).toISOString(),
      },
      {
        id: 'exp_min_min_medium',
        name: 'Baseline: Min-Min Heuristic',
        description: 'Greedy smallest completion time prioritization across feasible VMs.',
        scenario: 'MEDIUM_LOAD',
        scheduler: 'MIN_MIN',
        taskCount: 100,
        vmCount: 15,
        seed: 42,
        status: 'COMPLETED',
        config: {
          workloadType: 'MIXED',
          arrivalDistribution: 'POISSON',
        },
        results: {
          makespan: 246.8,
          averageWaitingTime: 16.5,
          averageExecutionTime: 22.9,
          throughput: 0.405,
          cpuUtilizationMean: 68.9,
          ramUtilizationMean: 61.2,
          loadImbalanceDegree: 0.364,
          deadlineViolationRate: 0.11,
          totalEnergyJoules: 485000,
          totalCostUsd: 31.90,
          avgDecisionTimeMs: 2.1,
          tasksCompleted: 89,
          tasksFailed: 0,
        },
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        completedAt: new Date(Date.now() - 86000000).toISOString(),
      },
      {
        id: 'exp_earliest_finish_medium',
        name: 'Baseline: Earliest Finish Time (EFT)',
        description: 'Minimizes expected completion time using current VM queue finish forecasts.',
        scenario: 'MEDIUM_LOAD',
        scheduler: 'EARLIEST_FINISH',
        taskCount: 100,
        vmCount: 15,
        seed: 42,
        status: 'COMPLETED',
        config: {
          workloadType: 'MIXED',
          arrivalDistribution: 'POISSON',
        },
        results: {
          makespan: 238.2,
          averageWaitingTime: 12.3,
          averageExecutionTime: 22.1,
          throughput: 0.420,
          cpuUtilizationMean: 71.0,
          ramUtilizationMean: 63.5,
          loadImbalanceDegree: 0.312,
          deadlineViolationRate: 0.07,
          totalEnergyJoules: 462000,
          totalCostUsd: 29.80,
          avgDecisionTimeMs: 3.2,
          tasksCompleted: 93,
          tasksFailed: 0,
        },
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        completedAt: new Date(Date.now() - 86000000).toISOString(),
      },
    ];

    const systemLogs: SystemLog[] = [
      {
        id: 'log_boot_01',
        level: 'INFO',
        category: 'SCHEDULER',
        message: 'AdaptiveAI Cloud Scheduler daemon initialized. Default policy: Priority + Deadline + Aging.',
        metadata: { version: '1.0.0', simulationEngine: 'CloudSim Plus v8.0.0-compat' },
        createdAt: new Date(Date.now() - 100000).toISOString(),
      },
      {
        id: 'log_boot_02',
        level: 'INFO',
        category: 'VM_MONITOR',
        message: 'Resource catalogue synchronized: 15 VMs active across 3 datacenters (US-East, EU-Central, AP-East).',
        metadata: { available: 8, busy: 4, overloaded: 1, maintenance: 1, offline: 1 },
        createdAt: new Date(Date.now() - 98000).toISOString(),
      },
    ];

    return {
      users,
      applications,
      virtualMachines,
      tasks,
      taskStatusHistory,
      taskProfiles: [],
      schedulerRuns: [],
      schedulerDecisions: [],
      executionRecords,
      experiments,
      systemLogs,
      config: DEFAULT_SCHEDULER_CONFIG,
      gaRuns: [],
      gaVersions: [
        {
          id: 'adaptiveai-ga-v001',
          versionNumber: 1,
          source: 'MANUAL',
          fitness: 0.724,
          scenario: 'Baseline Balanced',
          baseWeights: { ...DEFAULT_SCHEDULER_CONFIG.baseWeights },
          sensitivityMatrix: {
            time: [0.40, -0.20, -0.15, 0.85, 0.50, 0.30],
            utilization: [0.35, -0.10, -0.10, -0.10, 0.25, -0.20],
            loadBalance: [0.60, -0.05, -0.05, 0.10, 0.65, 0.75],
            energy: [-0.20, 0.90, 0.15, -0.40, -0.10, 0.10],
            cost: [-0.15, 0.15, 0.85, -0.30, -0.10, -0.05],
            deadline: [0.20, -0.30, -0.20, 1.40, 0.40, 0.25],
          },
          status: 'ACTIVE',
          appliedBy: 'System Initializer',
          appliedAt: new Date(Date.now() - 86400000).toISOString(),
          description: 'Default empirical sensitivity coupling matrix and balanced objective base weights.',
        }
      ],
    };
  }

  // --- Transactional Query and Mutation Methods ---

  public getUsers(): User[] {
    return [...this.state.users];
  }

  public getUserByUsername(username: string): User | undefined {
    return this.state.users.find(u => u.username === username);
  }

  public getUserById(id: string): User | undefined {
    return this.state.users.find(u => u.id === id);
  }

  public addUser(user: User): User {
    this.state.users.push(user);
    this.save();
    return user;
  }

  public getApplications(): Application[] {
    return [...this.state.applications];
  }

  public getApplicationById(id: string): Application | undefined {
    return this.state.applications.find(a => a.id === id);
  }

  public getApplicationByApiKeyHash(hash: string): Application | undefined {
    return this.state.applications.find(a => a.apiKeyHash === hash);
  }

  public addApplication(app: Application): Application {
    this.state.applications.push(app);
    this.save();
    return app;
  }

  public updateApplication(id: string, updates: Partial<Application>): Application | undefined {
    const app = this.state.applications.find(a => a.id === id);
    if (!app) return undefined;
    Object.assign(app, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return app;
  }

  public getVirtualMachines(): VirtualMachine[] {
    return [...this.state.virtualMachines];
  }

  public getVirtualMachineById(id: string): VirtualMachine | undefined {
    return this.state.virtualMachines.find(v => v.id === id);
  }

  public updateVirtualMachine(id: string, updates: Partial<VirtualMachine>): VirtualMachine | undefined {
    const vm = this.state.virtualMachines.find(v => v.id === id);
    if (!vm) return undefined;
    Object.assign(vm, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return vm;
  }

  public addVirtualMachine(vm: VirtualMachine): VirtualMachine {
    this.state.virtualMachines.push(vm);
    this.save();
    return vm;
  }

  // Atomic reservation to prevent race conditions
  public reserveVm(vmId: string, taskId: string): boolean {
    const vm = this.state.virtualMachines.find(v => v.id === vmId);
    if (!vm) return false;
    if (vm.status !== 'AVAILABLE' || !vm.available) {
      return false;
    }
    vm.status = 'RESERVED';
    vm.available = false;
    vm.currentTaskId = taskId;
    vm.updatedAt = new Date().toISOString();
    this.save();
    return true;
  }

  public releaseVm(vmId: string): void {
    const vm = this.state.virtualMachines.find(v => v.id === vmId);
    if (!vm) return;
    vm.status = 'AVAILABLE';
    vm.available = true;
    vm.currentTaskId = null;
    vm.queueLength = Math.max(0, vm.queueLength - 1);
    vm.activeTaskCount = Math.max(0, vm.activeTaskCount - 1);
    vm.updatedAt = new Date().toISOString();
    this.save();
  }

  public getTasks(filters?: {
    status?: TaskStatus;
    applicationId?: string;
    taskType?: string;
    assignedVmId?: string;
  }): Task[] {
    let list = [...this.state.tasks];
    if (filters) {
      if (filters.status) list = list.filter(t => t.status === filters.status);
      if (filters.applicationId) list = list.filter(t => t.applicationId === filters.applicationId);
      if (filters.taskType) list = list.filter(t => t.taskType === filters.taskType);
      if (filters.assignedVmId) list = list.filter(t => t.assignedVmId === filters.assignedVmId);
    }
    return list;
  }

  public getTaskById(id: string): Task | undefined {
    return this.state.tasks.find(t => t.id === id || t.externalTaskId === id);
  }

  public addTask(task: Task, reason: string = 'Initial task submission'): Task {
    this.state.tasks.push(task);
    this.recordTaskHistory(task.id, null, task.status, reason);
    this.save();
    return task;
  }

  public updateTaskStatus(
    taskId: string,
    newStatus: TaskStatus,
    reason?: string,
    schedulerRunId?: string,
    extraUpdates?: Partial<Task>
  ): Task | undefined {
    const task = this.state.tasks.find(t => t.id === taskId);
    if (!task) return undefined;
    const prevStatus = task.status;
    task.status = newStatus;
    task.updatedAt = new Date().toISOString();

    if (extraUpdates) {
      Object.assign(task, extraUpdates);
    }

    this.recordTaskHistory(taskId, prevStatus, newStatus, reason, schedulerRunId);
    this.save();
    return task;
  }

  public updateTask(taskId: string, updates: Partial<Task>): Task | undefined {
    const task = this.state.tasks.find(t => t.id === taskId);
    if (!task) return undefined;
    Object.assign(task, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return task;
  }

  public recordTaskHistory(
    taskId: string,
    previousStatus: TaskStatus | null,
    newStatus: TaskStatus,
    reason?: string,
    schedulerRunId?: string
  ): void {
    const historyEntry: TaskStatusHistory = {
      id: 'hist_' + crypto.randomUUID().slice(0, 8),
      taskId,
      previousStatus,
      newStatus,
      timestamp: new Date().toISOString(),
      reason,
      schedulerRunId,
    };
    this.state.taskStatusHistory.push(historyEntry);
  }

  public getTaskHistory(taskId: string): TaskStatusHistory[] {
    return this.state.taskStatusHistory.filter(h => h.taskId === taskId);
  }

  public setTaskProfile(profile: TaskProfile): void {
    const idx = this.state.taskProfiles.findIndex(p => p.taskId === profile.taskId);
    if (idx >= 0) {
      this.state.taskProfiles[idx] = profile;
    } else {
      this.state.taskProfiles.push(profile);
    }
    this.save();
  }

  public getTaskProfile(taskId: string): TaskProfile | undefined {
    return this.state.taskProfiles.find(p => p.taskId === taskId);
  }

  public recordSchedulerRun(run: SchedulerRun): void {
    this.state.schedulerRuns.unshift(run);
    if (this.state.schedulerRuns.length > 200) {
      this.state.schedulerRuns = this.state.schedulerRuns.slice(0, 200);
    }
    this.save();
  }

  public getSchedulerRuns(): SchedulerRun[] {
    return [...this.state.schedulerRuns];
  }

  public recordSchedulerDecision(decision: SchedulerDecision): void {
    this.state.schedulerDecisions.unshift(decision);
    if (this.state.schedulerDecisions.length > 200) {
      this.state.schedulerDecisions = this.state.schedulerDecisions.slice(0, 200);
    }
    this.save();
  }

  public getSchedulerDecisions(limit: number = 50): SchedulerDecision[] {
    return this.state.schedulerDecisions.slice(0, limit);
  }

  public getDecisionById(id: string): SchedulerDecision | undefined {
    return this.state.schedulerDecisions.find(d => d.id === id);
  }

  public getDecisionByTaskId(taskId: string): SchedulerDecision | undefined {
    return this.state.schedulerDecisions.find(d => d.taskId === taskId);
  }

  public recordExecution(record: ExecutionRecord): void {
    this.state.executionRecords.unshift(record);
    this.save();
  }

  public getExecutionRecords(limit: number = 50): ExecutionRecord[] {
    return this.state.executionRecords.slice(0, limit);
  }

  public getExecutionRecordByTaskId(taskId: string): ExecutionRecord | undefined {
    return this.state.executionRecords.find(e => e.taskId === taskId);
  }

  public getExperiments(): Experiment[] {
    return [...this.state.experiments];
  }

  public getExperimentById(id: string): Experiment | undefined {
    return this.state.experiments.find(e => e.id === id);
  }

  public addExperiment(exp: Experiment): Experiment {
    this.state.experiments.unshift(exp);
    this.save();
    return exp;
  }

  public updateExperiment(id: string, updates: Partial<Experiment>): Experiment | undefined {
    const exp = this.state.experiments.find(e => e.id === id);
    if (!exp) return undefined;
    Object.assign(exp, updates);
    this.save();
    return exp;
  }

  public addLog(level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG', category: SystemLog['category'], message: string, metadata?: Record<string, unknown>): void {
    const log: SystemLog = {
      id: 'log_' + crypto.randomUUID().slice(0, 8),
      level,
      category,
      message,
      metadata,
      createdAt: new Date().toISOString(),
    };
    this.state.systemLogs.unshift(log);
    if (this.state.systemLogs.length > 500) {
      this.state.systemLogs = this.state.systemLogs.slice(0, 500);
    }
    this.save();
  }

  public getLogs(limit: number = 100, category?: string): SystemLog[] {
    let logs = this.state.systemLogs;
    if (category) {
      logs = logs.filter(l => l.category === category);
    }
    return logs.slice(0, limit);
  }

  public getConfig(): SchedulerConfig {
    return { ...this.state.config };
  }

  public updateConfig(updates: Partial<SchedulerConfig>): SchedulerConfig {
    this.state.config = { ...this.state.config, ...updates };
    this.save();
    return this.state.config;
  }

  public getGaRuns(): GaRun[] {
    if (!this.state.gaRuns) this.state.gaRuns = [];
    return [...this.state.gaRuns];
  }

  public getGaRunById(id: string): GaRun | undefined {
    if (!this.state.gaRuns) this.state.gaRuns = [];
    return this.state.gaRuns.find(r => r.id === id);
  }

  public addGaRun(run: GaRun): GaRun {
    if (!this.state.gaRuns) this.state.gaRuns = [];
    this.state.gaRuns.unshift(run);
    this.save();
    return run;
  }

  public updateGaRun(id: string, updates: Partial<GaRun>): GaRun | undefined {
    if (!this.state.gaRuns) this.state.gaRuns = [];
    const run = this.state.gaRuns.find(r => r.id === id);
    if (!run) return undefined;
    Object.assign(run, updates);
    this.save();
    return run;
  }

  public getGaVersions(): GaConfigurationVersion[] {
    if (!this.state.gaVersions) this.state.gaVersions = [];
    return [...this.state.gaVersions];
  }

  public getGaVersionById(id: string): GaConfigurationVersion | undefined {
    if (!this.state.gaVersions) this.state.gaVersions = [];
    return this.state.gaVersions.find(v => v.id === id);
  }

  public getActiveGaVersion(): GaConfigurationVersion | undefined {
    if (!this.state.gaVersions) this.state.gaVersions = [];
    return this.state.gaVersions.find(v => v.status === 'ACTIVE');
  }

  public addGaVersion(version: GaConfigurationVersion): GaConfigurationVersion {
    if (!this.state.gaVersions) this.state.gaVersions = [];
    // If new version is ACTIVE, set previous ACTIVE versions to ARCHIVED
    if (version.status === 'ACTIVE') {
      for (const v of this.state.gaVersions) {
        if (v.status === 'ACTIVE') {
          v.status = 'ARCHIVED';
        }
      }
    }
    this.state.gaVersions.unshift(version);
    this.save();
    return version;
  }

  public updateGaVersion(id: string, updates: Partial<GaConfigurationVersion>): GaConfigurationVersion | undefined {
    if (!this.state.gaVersions) this.state.gaVersions = [];
    const ver = this.state.gaVersions.find(v => v.id === id);
    if (!ver) return undefined;
    Object.assign(ver, updates);
    this.save();
    return ver;
  }

  public resetDemoData(): void {
    this.state = this.createSeedData();
    this.persistSync(this.state);
  }
}

export const db = new Database();
