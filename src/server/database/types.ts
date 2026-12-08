export type UserRole = 'ADMIN' | 'RESEARCHER' | 'APPLICATION_USER';

export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export type ApplicationStatus = 'ACTIVE' | 'SUSPENDED' | 'REVOKED';

export interface Application {
  id: string;
  name: string;
  description: string;
  apiKeyHash: string;
  apiKeyPreview: string; // e.g. "sk_live_...4a2b"
  rawApiKey?: string; // only provided on initial creation
  ownerId: string;
  status: ApplicationStatus;
  taskTypes: string[];
  createdAt: string;
  updatedAt: string;
}

export type VmType = 'COMPUTE_OPTIMIZED' | 'MEMORY_OPTIMIZED' | 'GENERAL_PURPOSE' | 'STORAGE_OPTIMIZED';
export type VmStatus = 'AVAILABLE' | 'BUSY' | 'OVERLOADED' | 'OFFLINE' | 'MAINTENANCE' | 'RESERVED';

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
  cpuUtilization: number; // 0 to 100
  ramUtilization: number; // 0 to 100
  queueLength: number;
  activeTaskCount: number;
  available: boolean;
  status: VmStatus;
  currentTaskId: string | null;
  estimatedFreeAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskType = 
  | 'IMAGE_PROCESSING'
  | 'VIDEO_PROCESSING'
  | 'DOCUMENT_ANALYSIS'
  | 'DATA_ANALYTICS'
  | 'ML_INFERENCE'
  | 'SYNTHETIC_BENCHMARK';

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

export type PriorityTag = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Task {
  id: string;
  externalTaskId?: string;
  applicationId: string;
  taskType: TaskType;
  status: TaskStatus;
  priority: number; // 1 to 10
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
  metadata: Record<string, unknown>;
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
  dataIntensity: number; // 0 to 1
  computeIntensity: number; // 0 to 1
  derivedCloudletLength: number;
  fileAttributes?: Record<string, unknown>;
  createdAt: string;
}

export type SchedulerType = 
  | 'ADAPTIVE_AI'
  | 'GA_ADAPTIVE_AI'
  | 'FIXED_WEIGHT'
  | 'FCFS'
  | 'ROUND_ROBIN'
  | 'MIN_MIN'
  | 'PRIORITY'
  | 'EARLIEST_FINISH';

export type WeightingMode = 'DYNAMIC' | 'FIXED' | 'RANDOM';

export interface SchedulerRun {
  id: string;
  schedulerType: SchedulerType;
  mode: WeightingMode;
  tasksEvaluated: number;
  tasksScheduled: number;
  executionTimeMs: number;
  status: 'COMPLETED' | 'FAILED';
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
  parameterSource?: 'MANUAL' | 'GA_OPTIMIZED';
  activeGaVersion?: string;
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
  executionTime: number; // in seconds
  waitingTime: number;
  energyConsumedJoules: number;
  costUsd: number;
  deadlineMet: boolean;
  peakCpuPercent: number;
  peakRamPercent: number;
  createdAt: string;
}

export type ScenarioType = 
  | 'LOW_LOAD'
  | 'MEDIUM_LOAD'
  | 'HIGH_LOAD'
  | 'BURSTY'
  | 'CPU_INTENSIVE'
  | 'MEMORY_INTENSIVE'
  | 'DEADLINE_SENSITIVE';

export interface Experiment {
  id: string;
  name: string;
  description: string;
  scenario: ScenarioType;
  scheduler: SchedulerType;
  taskCount: number;
  vmCount: number;
  seed: number;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  config: Record<string, unknown>;
  results?: ExperimentResults;
  createdAt: string;
  completedAt?: string;
}

export interface ExperimentResults {
  makespan: number; // in seconds
  averageWaitingTime: number;
  averageExecutionTime: number;
  throughput: number; // tasks/second
  cpuUtilizationMean: number;
  ramUtilizationMean: number;
  loadImbalanceDegree: number;
  deadlineViolationRate: number; // 0 to 1
  totalEnergyJoules: number;
  totalCostUsd: number;
  avgDecisionTimeMs: number;
  tasksCompleted: number;
  tasksFailed: number;
}

export interface SystemLog {
  id: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  category: 'SCHEDULER' | 'VM_MONITOR' | 'TASK_QUEUE' | 'DISPATCHER' | 'SIMULATION' | 'AUTH' | 'API';
  message: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface SchedulerConfig {
  maxCandidateVms: number; // default: 5
  schedulerIntervalMs: number; // default: 2500
  monitorIntervalMs: number; // default: 2000
  defaultScheduler: SchedulerType;
  weightingMode: WeightingMode;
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
  simulationTimeScale: number; // speedup factor for visualization
  customBMatrix?: Record<string, number[]>;
  activeGaVersion?: string;
  parameterSource?: 'MANUAL' | 'GA_OPTIMIZED';
  gaConfig?: Partial<GaOptimizationConfig>;
}

export interface GaChromosome {
  genes: number[]; // 42 genes: 6 base weights + 36 B_matrix coupling parameters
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
  populationSize: number; // default: 30
  generations: number; // default: 30
  crossoverRate: number; // default: 0.80
  mutationRate: number; // default: 0.10
  mutationStrength: number; // default: 0.08
  elitismCount: number; // default: 2
  tournamentSize: number; // default: 3
  selectionMethod: 'tournament' | 'roulette' | 'rank';
  crossoverMethod: 'arithmetic' | 'uniform' | 'single_point';
  mutationMethod: 'gaussian' | 'uniform';
  randomSeed: number; // default: 42
  trainingScenario: ScenarioType | 'MULTI_SCENARIO';
  taskCount: number; // default: 30 tasks per evaluation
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
  id: string; // e.g. 'adaptiveai-ga-v001'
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
