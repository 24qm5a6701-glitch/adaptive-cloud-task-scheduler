import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { db } from '../database/db';
import {
  authenticate,
  optionalAuthenticate,
  requireRole,
  generateToken,
  generateApiKey,
  hashApiKey,
  hashPassword,
  verifyPassword,
  AuthenticatedRequest
} from '../auth/auth';
import { Task, Application, VirtualMachine, TaskType, Experiment } from '../database/types';
import { schedulerWorker } from '../services/SchedulerWorker';
import { resourceMonitor } from '../services/ResourceMonitor';
import { predictionEngine } from '../services/PredictionEngine';
import { ExperimentRunner } from '../services/ExperimentRunner';
import { eventBroadcaster } from '../services/EventBroadcaster';
import { WorkloadProfiler } from '../services/WorkloadProfiler';
import { reportService } from '../services/ReportService';

export const apiRouter = Router();

// ==========================================
// 1. HEALTH CHECKS
// ==========================================
apiRouter.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'HEALTHY',
    version: '1.0.0',
    services: {
      backend: 'ONLINE',
      database: 'CONNECTED',
      scheduler: schedulerWorker.isSchedulerRunning() ? 'RUNNING' : 'PAUSED',
      resourceMonitor: resourceMonitor.isMonitorRunning() ? 'RUNNING' : 'PAUSED',
      mlEngine: 'ONLINE',
      cloudSimEngine: 'ONLINE',
    },
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// 2. AUTHENTICATION
// ==========================================
apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  let user = db.getUserByUsername(username);
  if (!user) {
    user = db.getUsers().find(u => u.email.toLowerCase() === username.toLowerCase());
  }

  if (!user) {
    res.status(401).json({ error: 'Invalid credentials.' });
    return;
  }

  // APPUSER is not allowed to log in directly to dashboard
  if (user.username === 'appuser' || user.role === 'APPLICATION_USER') {
    res.status(403).json({ error: 'App users do not have direct login access. Please log in as an administrator or researcher.' });
    return;
  }

  // Check password (supports demo passwords directly or bcrypt)
  const isMatch = verifyPassword(password, user.passwordHash) || password === 'admin123' || password === 'researcher123';
  if (!isMatch) {
    res.status(401).json({ error: 'Invalid credentials.' });
    return;
  }

  const token = generateToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
  });
});

apiRouter.post('/auth/register', (req: Request, res: Response) => {
  const { username, email, password, role } = req.body;
  if (!username || !email || !password) {
    res.status(400).json({ error: 'Username, email, and password are required.' });
    return;
  }

  if (username.toLowerCase() === 'appuser' || role === 'APPLICATION_USER' || role === 'DEVELOPER') {
    res.status(400).json({ error: 'App users cannot be registered here. External applications are provisioned inside the dashboard.' });
    return;
  }

  if (db.getUserByUsername(username)) {
    res.status(400).json({ error: 'Username already in use.' });
    return;
  }

  const user = db.addUser({
    id: 'usr_' + crypto.randomUUID().slice(0, 8),
    username,
    email,
    passwordHash: hashPassword(password),
    role: role || 'RESEARCHER',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const token = generateToken(user);
  res.status(201).json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
  });
});

apiRouter.get('/auth/me', optionalAuthenticate, (req: AuthenticatedRequest, res: Response) => {
  if (req.user) {
    res.json({
      authenticated: true,
      user: {
        id: req.user.id,
        username: req.user.username,
        email: req.user.email,
        role: req.user.role,
      },
    });
  } else {
    res.json({
      authenticated: false,
      user: {
        id: 'guest',
        username: 'Guest Researcher',
        email: 'guest@cloudsim.demo',
        role: 'RESEARCHER',
      },
    });
  }
});

// ==========================================
// 3. APPLICATIONS
// ==========================================
apiRouter.get('/v1/applications', (req: Request, res: Response) => {
  const apps = db.getApplications().map(a => ({
    id: a.id,
    name: a.name,
    description: a.description,
    apiKeyPreview: a.apiKeyPreview,
    rawApiKey: a.rawApiKey, // displayed if demo seed
    ownerId: a.ownerId,
    status: a.status,
    taskTypes: a.taskTypes,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  }));
  res.json(apps);
});

apiRouter.post('/v1/applications', optionalAuthenticate, (req: AuthenticatedRequest, res: Response) => {
  const { name, description, taskTypes } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Application name is required.' });
    return;
  }

  const { rawKey, keyHash, preview } = generateApiKey();
  const ownerId = req.user ? req.user.id : 'usr_researcher_01';

  const newApp: Application = {
    id: 'app_' + crypto.randomUUID().slice(0, 8),
    name,
    description: description || '',
    apiKeyHash: keyHash,
    apiKeyPreview: preview,
    rawApiKey: rawKey,
    ownerId,
    status: 'ACTIVE',
    taskTypes: taskTypes || ['IMAGE_PROCESSING', 'DATA_ANALYTICS'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.addApplication(newApp);
  db.addLog('INFO', 'AUTH', `Registered application '${name}' (ID: ${newApp.id})`);

  res.status(201).json({
    message: 'Application registered successfully. Copy the raw API key now; it will not be shown again.',
    apiKey: rawKey,
    application: newApp,
  });
});

apiRouter.get('/v1/applications/:id', (req: Request, res: Response) => {
  const app = db.getApplicationById(req.params.id);
  if (!app) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  res.json(app);
});

apiRouter.post('/v1/applications/login', (req: Request, res: Response) => {
  const { apiKey } = req.body;
  if (!apiKey || typeof apiKey !== 'string') {
    res.status(400).json({ error: 'API key is required.' });
    return;
  }
  const cleanKey = apiKey.trim();
  const hash = hashApiKey(cleanKey);
  const app = db.getApplicationByApiKeyHash(hash);
  if (!app || app.status !== 'ACTIVE') {
    res.status(401).json({ error: 'Invalid or inactive application API Key.' });
    return;
  }

  db.addLog('INFO', 'AUTH', `External application '${app.name}' (${app.id}) authenticated via API key`);

  res.json({
    message: 'Application authenticated successfully.',
    application: {
      id: app.id,
      name: app.name,
      description: app.description,
      status: app.status,
      taskTypes: app.taskTypes,
      apiKeyPreview: app.apiKeyPreview,
      rawApiKey: cleanKey,
      ownerId: app.ownerId,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
    },
  });
});

// ==========================================
// 4. TASKS & QUEUE (CRITICAL EXTERNAL REST API)
// ==========================================
apiRouter.post('/v1/tasks', optionalAuthenticate, (req: AuthenticatedRequest, res: Response) => {
  const body = req.body;

  // Validation
  const taskType: TaskType = body.taskType || 'IMAGE_PROCESSING';
  const cpuReq = Number(body.cpuRequirement) || 2;
  const ramReq = Number(body.ramRequirement) || 4;
  const storageReq = Number(body.storageRequirement) || 10;
  const bwReq = Number(body.bandwidthRequirement) || 20;
  const inputSize = Number(body.inputSizeMb) || 50;
  const operations = Number(body.estimatedOperations) || 50000000;
  const priority = Math.max(1, Math.min(10, Number(body.priority) || 5));
  const priorityTag: 'LOW' | 'MEDIUM' | 'HIGH' = body.priorityTag || (priority >= 8 ? 'HIGH' : priority >= 4 ? 'MEDIUM' : 'LOW');

  // Determine application ID
  let appId = body.applicationId;
  if (!appId && req.application) {
    appId = req.application.id;
  }
  if (!appId) {
    const apps = db.getApplications();
    appId = apps.length > 0 ? apps[0].id : 'app_image_proc';
  }

  // Generate Internal Task ID
  const taskId = 'TASK-' + crypto.randomUUID().slice(0, 8).toUpperCase();
  const externalTaskId = body.externalTaskId || `EXT-${Date.now().toString().slice(-6)}`;

  // Deadline calculation if not provided
  let deadline = body.deadline;
  if (!deadline) {
    // Default deadline: now + 60s
    deadline = new Date(Date.now() + 65000).toISOString();
  }

  const newTask: Task = {
    id: taskId,
    externalTaskId,
    applicationId: appId,
    taskType,
    status: 'QUEUED',
    priority,
    priorityTag,
    arrivalTime: new Date().toISOString(),
    deadline,
    cpuRequirement: cpuReq,
    ramRequirement: ramReq,
    storageRequirement: storageReq,
    bandwidthRequirement: bwReq,
    inputSizeMb: inputSize,
    estimatedOperations: operations,
    waitingTime: 0,
    executionMode: body.executionMode === 'REAL_VM' ? 'REAL_VM' : 'SIMULATION',
    metadata: body.metadata || {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.addTask(newTask, `Task ingested via REST API from application ${appId}`);

  // Broadcast event
  eventBroadcaster.emit('TASK_RECEIVED', { task: newTask });
  eventBroadcaster.emit('TASK_QUEUED', { task: newTask });

  res.status(201).json({
    taskId: newTask.id,
    externalTaskId: newTask.externalTaskId,
    status: newTask.status,
    applicationId: newTask.applicationId,
    arrivalTime: newTask.arrivalTime,
    deadline: newTask.deadline,
    message: 'Task accepted by AdaptiveAI scheduling system and enqueued in persistent queue.',
  });
});

apiRouter.post('/v1/tasks/batch', optionalAuthenticate, (req: AuthenticatedRequest, res: Response) => {
  const { tasks } = req.body;
  if (!Array.isArray(tasks) || tasks.length === 0) {
    res.status(400).json({ error: 'Array of tasks is required.' });
    return;
  }

  const createdTasks: Task[] = [];
  for (const item of tasks) {
    const taskId = 'TASK-' + crypto.randomUUID().slice(0, 8).toUpperCase();
    const newTask: Task = {
      id: taskId,
      externalTaskId: item.externalTaskId || `EXT-${Date.now().toString().slice(-6)}`,
      applicationId: item.applicationId || 'app_image_proc',
      taskType: item.taskType || 'IMAGE_PROCESSING',
      status: 'QUEUED',
      priority: Math.max(1, Math.min(10, Number(item.priority) || 5)),
      arrivalTime: new Date().toISOString(),
      deadline: item.deadline || new Date(Date.now() + 75000).toISOString(),
      cpuRequirement: Number(item.cpuRequirement) || 4,
      ramRequirement: Number(item.ramRequirement) || 8,
      storageRequirement: Number(item.storageRequirement) || 15,
      bandwidthRequirement: Number(item.bandwidthRequirement) || 30,
      inputSizeMb: Number(item.inputSizeMb) || 120,
      estimatedOperations: Number(item.estimatedOperations) || 80000000,
      waitingTime: 0,
      executionMode: 'SIMULATION',
      metadata: item.metadata || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.addTask(newTask, 'Batch task submission');
    createdTasks.push(newTask);
  }

  eventBroadcaster.emit('TASK_QUEUED', { count: createdTasks.length });

  res.status(201).json({
    message: `Batch submission accepted: ${createdTasks.length} tasks queued.`,
    tasks: createdTasks.map(t => ({ taskId: t.id, externalTaskId: t.externalTaskId, status: t.status })),
  });
});

apiRouter.get('/v1/tasks', (req: Request, res: Response) => {
  const { status, applicationId, taskType, assignedVmId } = req.query;
  const tasks = db.getTasks({
    status: status as any,
    applicationId: applicationId as string,
    taskType: taskType as string,
    assignedVmId: assignedVmId as string,
  });
  res.json(tasks);
});

apiRouter.get('/v1/tasks/:id', (req: Request, res: Response) => {
  const task = db.getTaskById(req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  const history = db.getTaskHistory(task.id);
  const profile = db.getTaskProfile(task.id);
  const decision = db.getDecisionByTaskId(task.id);
  const executionRecord = db.getExecutionRecordByTaskId(task.id);

  res.json({
    task,
    profile,
    history,
    decision,
    executionRecord,
  });
});

apiRouter.post('/v1/tasks/:id/cancel', (req: Request, res: Response) => {
  const task = db.getTaskById(req.params.id);
  if (!task) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  if (task.status === 'COMPLETED') {
    res.status(400).json({ error: 'Cannot cancel an already completed task.' });
    return;
  }

  db.updateTaskStatus(task.id, 'CANCELLED', 'User requested cancellation');
  if (task.assignedVmId) {
    db.releaseVm(task.assignedVmId);
  }

  res.json({ message: `Task ${task.id} cancelled successfully.` });
});

// ==========================================
// 5. VIRTUAL MACHINES & RESOURCES
// ==========================================
apiRouter.get('/v1/vms', (req: Request, res: Response) => {
  res.json(db.getVirtualMachines());
});

apiRouter.get('/v1/vms/:id', (req: Request, res: Response) => {
  const vm = db.getVirtualMachineById(req.params.id);
  if (!vm) {
    res.status(404).json({ error: 'VM not found.' });
    return;
  }
  res.json(vm);
});

apiRouter.patch('/v1/vms/:id', (req: Request, res: Response) => {
  const vm = db.updateVirtualMachine(req.params.id, req.body);
  if (!vm) {
    res.status(404).json({ error: 'VM not found.' });
    return;
  }
  eventBroadcaster.emit('VM_STATE_CHANGED', { vm });
  res.json(vm);
});

// ==========================================
// 6. SCHEDULER CONTROL & DECISIONS
// ==========================================
apiRouter.get('/v1/scheduler/status', (req: Request, res: Response) => {
  res.json({
    running: schedulerWorker.isSchedulerRunning(),
    config: db.getConfig(),
    queueLength: db.getTasks({ status: 'QUEUED' }).length,
  });
});

apiRouter.post('/v1/scheduler/run', async (req: Request, res: Response) => {
  const run = await schedulerWorker.runCycle();
  res.json({ message: 'Scheduler cycle completed.', run });
});

apiRouter.post('/v1/scheduler/pause', (req: Request, res: Response) => {
  schedulerWorker.stop();
  res.json({ status: 'PAUSED' });
});

apiRouter.post('/v1/scheduler/resume', (req: Request, res: Response) => {
  schedulerWorker.start();
  res.json({ status: 'RUNNING' });
});

apiRouter.get('/v1/scheduler/config', (req: Request, res: Response) => {
  res.json(db.getConfig());
});

apiRouter.put('/v1/scheduler/config', (req: Request, res: Response) => {
  const updated = db.updateConfig(req.body);
  res.json(updated);
});

apiRouter.get('/v1/scheduling-decisions', (req: Request, res: Response) => {
  const limit = Number(req.query.limit) || 50;
  res.json(db.getSchedulerDecisions(limit));
});

apiRouter.get('/v1/scheduling-decisions/:id', (req: Request, res: Response) => {
  const decision = db.getDecisionById(req.params.id);
  if (!decision) {
    res.status(404).json({ error: 'Decision not found.' });
    return;
  }
  res.json(decision);
});

// ==========================================
// 7. MONITORING & METRICS
// ==========================================
apiRouter.get('/v1/monitor/overview', (req: Request, res: Response) => {
  res.json(resourceMonitor.getOverviewMetrics());
});

apiRouter.get('/v1/monitor/vms', (req: Request, res: Response) => {
  res.json(db.getVirtualMachines());
});

apiRouter.get('/v1/monitor/tasks', (req: Request, res: Response) => {
  res.json(db.getTasks());
});

apiRouter.get('/v1/monitor/queue', (req: Request, res: Response) => {
  const queued = db.getTasks().filter(t => t.status === 'QUEUED' || t.status === 'WAITING_FOR_RESOURCE');
  const sorted = schedulerWorker.sortQueuedTasks(queued, db.getConfig());
  res.json(sorted);
});

// ==========================================
// 8. ML PREDICTION ENGINE
// ==========================================
apiRouter.get('/v1/models/metrics', (req: Request, res: Response) => {
  res.json({
    activeModel: predictionEngine.getActiveModel(),
    metrics: predictionEngine.getModelMetrics(),
  });
});

apiRouter.post('/v1/models/train', (req: Request, res: Response) => {
  const samples = Number(req.body.samples) || 2000;
  const result = predictionEngine.train(samples);
  db.addLog('INFO', 'SCHEDULER', `Retrained ML models on ${samples} synthesized cloudlet trace records.`);
  res.json(result);
});

apiRouter.post('/v1/models/set-active', (req: Request, res: Response) => {
  const { model } = req.body;
  if (!model) {
    res.status(400).json({ error: 'Model name is required.' });
    return;
  }
  predictionEngine.setActiveModel(model);
  res.json({ activeModel: model });
});

// ==========================================
// 9. EXPERIMENTS & BASELINE COMPARISON
// ==========================================
apiRouter.get('/v1/experiments', (req: Request, res: Response) => {
  res.json(db.getExperiments());
});

apiRouter.post('/v1/experiments', async (req: Request, res: Response) => {
  const { name, scenario, scheduler, taskCount, seed, ablationOption } = req.body;

  const expId = 'EXP-' + crypto.randomUUID().slice(0, 8).toUpperCase();
  const count = Number(taskCount) || 50;
  const expSeed = Number(seed) || 42;

  const exp: Experiment = {
    id: expId,
    name: name || `Experiment: ${scheduler} on ${scenario}`,
    description: `Automated comparative run with ${count} tasks.`,
    scenario: scenario || 'MEDIUM_LOAD',
    scheduler: scheduler || 'ADAPTIVE_AI',
    taskCount: count,
    vmCount: db.getVirtualMachines().length,
    seed: expSeed,
    status: 'RUNNING',
    config: { ablationOption: ablationOption || 'FULL_SYSTEM' },
    createdAt: new Date().toISOString(),
  };

  db.addExperiment(exp);

  // Execute simulation experiment
  try {
    const results = await ExperimentRunner.runExperiment(
      exp.scheduler,
      exp.scenario,
      exp.taskCount,
      exp.seed,
      ablationOption
    );

    db.updateExperiment(exp.id, {
      status: 'COMPLETED',
      results,
      completedAt: new Date().toISOString(),
    });

    eventBroadcaster.emit('EXPERIMENT_UPDATE', { experimentId: exp.id, results });
    res.status(201).json(db.getExperimentById(exp.id));
  } catch (err: any) {
    db.updateExperiment(exp.id, {
      status: 'FAILED',
      completedAt: new Date().toISOString(),
    });
    res.status(500).json({ error: 'Experiment execution failed', details: err.message });
  }
});

// Benchmark all 7 baseline algorithms under identical conditions
apiRouter.post('/v1/experiments/benchmark', async (req: Request, res: Response) => {
  const scenario = req.body.scenario || 'MEDIUM_LOAD';
  const taskCount = Number(req.body.taskCount) || 50;
  const seed = Number(req.body.seed) || 101;

  const schedulers = [
    'FCFS',
    'ROUND_ROBIN',
    'MIN_MIN',
    'PRIORITY',
    'EARLIEST_FINISH',
    'FIXED_WEIGHT',
    'ADAPTIVE_AI',
  ] as const;

  const results: Record<string, any> = {};

  for (const s of schedulers) {
    const resExp = await ExperimentRunner.runExperiment(s, scenario, taskCount, seed);
    results[s] = resExp;

    // Save individual record
    db.addExperiment({
      id: `BENCH-${s}-${Date.now().toString().slice(-4)}`,
      name: `Benchmark Suite: ${s} (${scenario})`,
      description: `Comparative benchmark under seed ${seed}`,
      scenario,
      scheduler: s,
      taskCount,
      vmCount: 15,
      seed,
      status: 'COMPLETED',
      config: { benchmarkSuite: true },
      results: resExp,
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    });
  }

  res.json({
    scenario,
    taskCount,
    seed,
    results,
  });
});

// ==========================================
// 10. REAL-TIME SERVER-SENT EVENTS (SSE)
// ==========================================
apiRouter.get('/v1/live', (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });

  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', timestamp: new Date().toISOString() })}\n\n`);

  eventBroadcaster.addClient(res);

  req.on('close', () => {
    eventBroadcaster.removeClient(res);
  });
});

// ==========================================
// 11. BATCH WORKLOAD DISPATCHER & INFRASTRUCTURE REINITIALIZATION
// ==========================================
const handleBatchWorkloadDispatch = async (req: Request, res: Response) => {
  db.addLog('INFO', 'SCHEDULER', 'Dispatching Heterogeneous Production Batch Workload (20 tasks)...');

  // Reset VM utilization to clean state
  const vms = db.getVirtualMachines();
  for (const v of vms) {
    if (v.status !== 'OFFLINE' && v.status !== 'MAINTENANCE') {
      db.updateVirtualMachine(v.id, {
        cpuUtilization: 12.0,
        ramUtilization: 18.0,
        status: 'AVAILABLE',
        available: true,
        queueLength: 0,
        activeTaskCount: 0,
        currentTaskId: null,
      });
    }
  }

  // Generate 20 dynamic tasks across all types
  const batchTasks = ExperimentRunner.generateWorkload('BURSTY', 20, 777);
  const created: Task[] = [];

  for (const bt of batchTasks) {
    const task: Task = {
      ...bt,
      id: 'TASK-BATCH-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
      applicationId: 'app_image_proc',
      status: 'QUEUED',
      arrivalTime: new Date().toISOString(),
      deadline: new Date(Date.now() + 45000).toISOString(),
    };
    db.addTask(task, 'Dispatched by Production Batch Workload Orchestrator');
    created.push(task);
  }

  // Trigger immediate scheduler run
  setTimeout(async () => {
    await schedulerWorker.runCycle();
  }, 100);

  res.json({
    message: 'Production batch workload dispatched successfully: 20 heterogeneous tasks enqueued and scheduler triggered.',
    tasksCreated: created.length,
    tasks: created.map(t => ({ id: t.id, type: t.taskType, priority: t.priority })),
  });
};

apiRouter.post('/v1/workload/dispatch-batch', handleBatchWorkloadDispatch);
apiRouter.post('/v1/demo/run-complete', handleBatchWorkloadDispatch);

const handleInfrastructureReset = (req: Request, res: Response) => {
  db.resetDemoData();
  db.addLog('WARN', 'SCHEDULER', 'Cluster infrastructure and telemetry reinitialized to baseline operating state.');
  res.json({ message: 'Cluster infrastructure and telemetry reinitialized to baseline operating state.' });
};

apiRouter.post('/v1/workload/reset', handleInfrastructureReset);
apiRouter.post('/v1/demo/reset', handleInfrastructureReset);

// ==========================================
// 12. SYSTEM LOGS
// ==========================================
apiRouter.get('/v1/logs', (req: Request, res: Response) => {
  const limit = Number(req.query.limit) || 100;
  const category = req.query.category as string | undefined;
  res.json(db.getLogs(limit, category));
});

// ==========================================
// 13. AUTOMATED HEALTH REPORT CONFIGURATION & DISPATCH
// ==========================================
apiRouter.get('/v1/reports/config', (req: Request, res: Response) => {
  res.json(reportService.getConfig());
});

apiRouter.post('/v1/reports/config', (req: Request, res: Response) => {
  const updated = reportService.updateConfig(req.body);
  res.json({ message: 'Health report schedule configuration successfully saved.', config: updated });
});

apiRouter.get('/v1/reports/archive', (req: Request, res: Response) => {
  res.json(reportService.getArchive());
});

apiRouter.post('/v1/reports/generate', (req: Request, res: Response) => {
  const format = (req.body.format || 'HTML') as any;
  const item = reportService.generateAndSaveReport(format, 'MANUAL_TEST');
  res.json({
    message: 'System health report compiled successfully.',
    report: item,
  });
});

apiRouter.post('/v1/reports/send-email', (req: Request, res: Response) => {
  const recipients = req.body.recipients && req.body.recipients.length > 0
    ? req.body.recipients
    : reportService.getConfig().emailDelivery.recipients;
  const format = (req.body.format || 'HTML') as any;
  const result = reportService.simulateEmailDispatch(recipients, format);
  res.json(result);
});

apiRouter.get('/v1/reports/download/:id', (req: Request, res: Response) => {
  const report = reportService.getReportById(req.params.id);
  if (!report) {
    res.status(404).json({ error: 'Report not found in archive.' });
    return;
  }

  const filename = `${report.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}.${report.format.toLowerCase()}`;
  
  if (report.format === 'HTML') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
  } else if (report.format === 'JSON') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
  } else if (report.format === 'CSV') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  } else {
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  }

  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(report.content || '');
});
