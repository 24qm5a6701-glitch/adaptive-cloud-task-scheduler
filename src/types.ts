export type TaskType = 
  | 'IMAGE_PROCESSING'
  | 'VIDEO_PROCESSING'
  | 'DOCUMENT_ANALYSIS'
  | 'DATA_ANALYTICS'
  | 'ML_INFERENCE'
  | 'SYNTHETIC_BENCHMARK';

export type SchedulerType = 
  | 'ADAPTIVE_AI'
  | 'GA_ADAPTIVE_AI'
  | 'FIXED_WEIGHT'
  | 'FCFS'
  | 'ROUND_ROBIN'
  | 'MIN_MIN'
  | 'PRIORITY'
  | 'EARLIEST_FINISH';

export type ScenarioType = 
  | 'LOW_LOAD'
  | 'MEDIUM_LOAD'
  | 'HIGH_LOAD'
  | 'BURSTY'
  | 'CPU_INTENSIVE'
  | 'MEMORY_INTENSIVE'
  | 'DEADLINE_SENSITIVE';

export type TaskStatus = 
  | 'SUBMITTED'
  | 'QUEUED'
  | 'PROFILING'
  | 'PREDICTING'
  | 'WAITING_FOR_RESOURCE'
  | 'SCHEDULING'
  | 'ASSIGNED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type VmStatus = 'AVAILABLE' | 'BUSY' | 'OVERLOADED' | 'OFFLINE' | 'MAINTENANCE' | 'RESERVED';
export type VmType = 'COMPUTE_OPTIMIZED' | 'MEMORY_OPTIMIZED' | 'GENERAL_PURPOSE' | 'STORAGE_OPTIMIZED';

export interface VirtualMachine {
  id: string;
  name: string;
  vmType: VmType;
  hostId: string;
  dataCenterId: string;
  cpuCores: number;
  ramGb: number;
  storageGb: number;
  bandwidthMbps: number;
  mips: number;
  costPerSecond: number;
  energyRateWatts: number;
  idleEnergyRateWatts: number;
  cpuUtilization: number;
  ramUtilization: number;
  queueLength: number;
  activeTaskCount: number;
  available: boolean;
  status: VmStatus;
  currentTaskId: string | null;
  estimatedFreeAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PriorityTag = 'LOW' | 'MEDIUM' | 'HIGH';

export function resolvePriorityTag(priority?: number, explicitTag?: PriorityTag): PriorityTag {
  if (explicitTag) return explicitTag;
  const p = priority ?? 5;
  if (p >= 8) return 'HIGH';
  if (p >= 4) return 'MEDIUM';
  return 'LOW';
}

export interface Task {
  id: string;
  externalTaskId?: string;
  applicationId: string;
  taskType: TaskType;
  status: TaskStatus;
  priority: number;
  priorityTag?: PriorityTag;
  arrivalTime: string;
  deadline?: string;
  cpuRequirement: number;
  ramRequirement: number;
  storageRequirement: number;
  bandwidthRequirement: number;
  inputSizeMb: number;
  estimatedOperations: number;
  predictedExecutionTime?: number;
  actualExecutionTime?: number;
  waitingTime: number;
  startTime?: string;
  completionTime?: string;
  assignedVmId?: string;
  executionMode: 'SIMULATION' | 'REAL_VM';
  failureReason?: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface TaskStatusHistory {
  id: string;
  taskId: string;
  previousStatus: TaskStatus | null;
  newStatus: TaskStatus;
  timestamp: string;
  reason?: string;
  schedulerRunId?: string;
}

export interface TaskProfile {
  id: string;
  taskId: string;
  taskType: TaskType;
  inputSizeMb: number;
  cpuRequirement: number;
  ramRequirement: number;
  storageRequirement: number;
  estimatedOperations: number;
  parallelism: number;
  complexityClass: 'O(N)' | 'O(N log N)' | 'O(N^2)' | 'O(2^N)';
  dataIntensity: number;
  computeIntensity: number;
  derivedCloudletLength: number;
  fileAttributes?: Record<string, any>;
  createdAt: string;
}

export interface DynamicWeights {
  time: number;
  utilization: number;
  loadBalance: number;
  energy: number;
  cost: number;
  deadline: number;
}

export interface ContextSignals {
  cpuUtilization: number;
  ramUtilization: number;
  queuePressure: number;
  overloadFraction: number;
  energyPressure: number;
  costPressure: number;
  clusterLoad: number;
  deadlineUrgency: number;
  laxity: number;
  laxityCategory: 'IMPOSSIBLE' | 'AT_RISK' | 'FEASIBLE';
}

export interface CandidateVmEvaluation {
  vmId: string;
  vmName: string;
  predictedExecutionTime: number;
  estimatedFinishTime: number;
  cpuUtilizationImpact: number;
  loadImbalanceMetric: number;
  energyJoules: number;
  costUsd: number;
  deadlineTardiness: number;
  normalizedScores: {
    time: number;
    utilization: number;
    loadBalance: number;
    energy: number;
    cost: number;
    deadline: number;
  };
  compositeScore: number;
}

export interface SchedulerDecision {
  id: string;
  schedulerRunId: string;
  taskId: string;
  candidateVmIds: string[];
  candidateEvaluations: CandidateVmEvaluation[];
  predictions: Record<string, number>;
  contextSignals: ContextSignals;
  dynamicWeights: DynamicWeights;
  selectedVmId: string;
  selectionReason: string;
  decisionTimeMs: number;
  createdAt: string;
}

export interface ExecutionRecord {
  id: string;
  taskId: string;
  vmId: string;
  executionTarget: 'CLOUDSIM_PLUS' | 'REAL_VM';
  simulationRunId?: string;
  startTime: string;
  finishTime: string;
  executionTime: number;
  waitingTime: number;
  energyConsumedJoules: number;
  costUsd: number;
  deadlineMet: boolean;
  peakCpuPercent: number;
  peakRamPercent: number;
  createdAt: string;
}

export interface Application {
  id: string;
  name: string;
  description: string;
  apiKeyPreview: string;
  rawApiKey?: string;
  ownerId: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  taskTypes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ExperimentResults {
  makespan: number;
  averageWaitingTime: number;
  averageExecutionTime: number;
  throughput: number;
  cpuUtilizationMean: number;
  ramUtilizationMean: number;
  loadImbalanceDegree: number;
  deadlineViolationRate: number;
  totalEnergyJoules: number;
  totalCostUsd: number;
  avgDecisionTimeMs: number;
  tasksCompleted: number;
  tasksFailed: number;
}

export interface Experiment {
  id: string;
  name: string;
  description: string;
  scenario: string;
  scheduler: string;
  taskCount: number;
  vmCount: number;
  seed: number;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  config: Record<string, any>;
  results?: ExperimentResults;
  createdAt: string;
  completedAt?: string;
}

export interface SystemLog {
  id: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  category: string;
  message: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface SchedulerConfig {
  maxCandidateVms: number;
  schedulerIntervalMs: number;
  monitorIntervalMs: number;
  defaultScheduler: string;
  weightingMode: 'DYNAMIC' | 'FIXED' | 'RANDOM';
  queuePolicy: 'FIFO' | 'PRIORITY' | 'DEADLINE' | 'PRIORITY_DEADLINE_AGING';
  agingFactor: number;
  urgencyFactor: number;
  loadCoefficients: {
    a1Cpu: number;
    a2Ram: number;
    a3Queue: number;
    a4Overload: number;
  };
  baseWeights: DynamicWeights;
  minWeight: number;
  maxWeight: number;
  smoothingAlpha: number;
  simulationTimeScale: number;
  customBMatrix?: Record<string, number[]>;
  activeGaVersion?: string;
  parameterSource?: 'MANUAL' | 'GA_OPTIMIZED';
  gaConfig?: Partial<GaOptimizationConfig>;
}

export interface OverviewMetrics {
  vms: {
    total: number;
    available: number;
    busy: number;
    overloaded: number;
    offline: number;
    avgCpuUtilization: number;
    avgRamUtilization: number;
  };
  tasks: {
    total: number;
    queued: number;
    running: number;
    completed: number;
    failed: number;
  };
  timestamp: string;
}

export type ReportFrequency = 'HOURLY' | 'DAILY' | 'WEEKLY' | 'CUSTOM_CRON';
export type ReportFormat = 'HTML' | 'JSON' | 'CSV' | 'MARKDOWN';

export interface HealthReportConfig {
  enabled: boolean;
  frequency: ReportFrequency;
  cronExpression?: string;
  preferredTime: string; // e.g. "08:00"
  preferredDay: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
  emailDelivery: {
    enabled: boolean;
    recipients: string[];
    subjectPrefix: string;
    sendCriticalAlertsImmediately: boolean;
  };
  periodicDownload: {
    enabled: boolean;
    format: ReportFormat;
    retentionDays: number;
    autoArchive: boolean;
  };
  sections: {
    clusterHealth: boolean;
    vmUtilization: boolean;
    taskSlaMetrics: boolean;
    multiObjectivePerformance: boolean;
    energyAndCarbon: boolean;
    costAudit: boolean;
    systemLogsAndWarnings: boolean;
  };
  lastRunAt?: string;
  nextRunAt?: string;
}

export interface GeneratedReportItem {
  id: string;
  title: string;
  format: ReportFormat;
  sizeBytes: number;
  generatedAt: string;
  triggeredBy: 'SCHEDULE' | 'MANUAL_TEST' | 'EMAIL_DISPATCH';
  deliveryStatus: 'SENT' | 'DOWNLOADED' | 'ARCHIVED' | 'FAILED';
  recipients?: string[];
  summarySnippet: string;
  downloadUrl: string;
  content?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  timestamp: string;
  read: boolean;
  linkTab?: string;
  targetId?: string;
}

export interface DatacenterHost {
  id: string;
  name: string;
  datacenterId: string;
  rack: string;
  totalCores: number;
  totalRamGb: number;
  totalStorageGb: number;
  mipsPerCore: number;
  powerSupplyWatts: number;
  status: 'ONLINE' | 'DEGRADED' | 'MAINTENANCE';
  vmIds: string[];
}

export interface GaChromosome {
  genes: number[];
  baseWeights: DynamicWeights;
  sensitivityMatrix: Record<string, number[]>;
  fitness?: number;
  metrics?: {
    makespan: number;
    averageWaitingTime: number;
    averageExecutionTime: number;
    deadlineViolationRate: number;
    totalEnergyJoules: number;
    totalCostUsd: number;
    loadImbalanceDegree: number;
  };
}

export interface GaGenerationStats {
  generation: number;
  bestFitness: number;
  averageFitness: number;
  worstFitness: number;
  bestChromosomeMetrics?: GaChromosome['metrics'];
  timestamp: string;
}

export interface GaOptimizationConfig {
  populationSize: number;
  generations: number;
  crossoverRate: number;
  mutationRate: number;
  mutationStrength: number;
  elitismCount: number;
  tournamentSize: number;
  selectionMethod: 'tournament' | 'roulette' | 'rank';
  crossoverMethod: 'arithmetic' | 'uniform' | 'single_point';
  mutationMethod: 'gaussian' | 'uniform';
  randomSeed: number;
  trainingScenario: ScenarioType | 'MULTI_SCENARIO';
  taskCount: number;
  fitnessWeights: {
    makespan: number;
    waitingTime: number;
    deadlineViolation: number;
    energy: number;
    cost: number;
    loadImbalance: number;
  };
}

export interface GaRun {
  id: string;
  name: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'STOPPED' | 'FAILED';
  config: GaOptimizationConfig;
  currentGeneration: number;
  totalGenerations: number;
  bestFitness: number;
  initialFitness?: number;
  improvementPercent: number;
  bestSolution?: GaChromosome;
  generationHistory: GaGenerationStats[];
  trainingScenario: string;
  evaluationScenario?: string;
  evaluationResults?: {
    baselineAdaptiveAi: ExperimentResults;
    gaOptimizedAdaptiveAi: ExperimentResults;
    improvementPercent: {
      makespan: number;
      waitingTime: number;
      deadlineViolationRate: number;
      energy: number;
      cost: number;
    };
  };
  startTime: string;
  completedAt?: string;
  executionTimeMs: number;
  appliedAt?: string;
  versionId?: string;
}

export interface GaConfigurationVersion {
  id: string;
  versionNumber: number;
  source: 'MANUAL' | 'GA_OPTIMIZED';
  runId?: string;
  fitness: number;
  scenario: string;
  baseWeights: DynamicWeights;
  sensitivityMatrix: Record<string, number[]>;
  status: 'ACTIVE' | 'ARCHIVED' | 'ROLLED_BACK';
  appliedBy: string;
  appliedAt: string;
  description: string;
}

