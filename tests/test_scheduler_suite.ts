import { db } from '../src/server/database/db';
import { WorkloadProfiler } from '../src/server/services/WorkloadProfiler';
import { CandidateVmSelector } from '../src/server/services/CandidateVmSelector';
import { DynamicWeightCalculator } from '../src/server/services/DynamicWeightCalculator';
import { MultiObjectiveScorer } from '../src/server/services/MultiObjectiveScorer';
import { BaselineSchedulers } from '../src/server/services/BaselineSchedulers';
import { CloudSimExecutionTarget } from '../src/server/services/CloudSimService';
import { ExperimentRunner } from '../src/server/services/ExperimentRunner';
import { Task, VirtualMachine } from '../src/server/database/types';

let totalTests = 0;
let passedTests = 0;

function assert(condition: boolean, testName: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`[PASS] ${testName}`);
  } else {
    console.error(`[FAIL] ${testName}`);
  }
}

async function runTestSuite() {
  console.log('========================================================');
  console.log(' Starting AdaptiveAI Cloud Scheduler Test Suite');
  console.log('========================================================');

  // Test 1: Database Seed Integrity
  const vms = db.getVirtualMachines();
  assert(vms.length >= 15, 'Database seeded with at least 15 heterogeneous VMs');

  const apps = db.getApplications();
  assert(apps.length >= 3, 'Database seeded with at least 3 demo applications');

  // Test 2: Workload Profiling
  const mockTask: Task = {
    id: 'TEST-TASK-01',
    applicationId: 'app_image_proc',
    taskType: 'IMAGE_PROCESSING',
    status: 'QUEUED',
    priority: 8,
    arrivalTime: new Date().toISOString(),
    deadline: new Date(Date.now() + 60000).toISOString(),
    cpuRequirement: 4,
    ramRequirement: 8,
    storageRequirement: 10,
    bandwidthRequirement: 30,
    inputSizeMb: 250,
    estimatedOperations: 150000000,
    waitingTime: 0,
    executionMode: 'SIMULATION',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const profile = WorkloadProfiler.profileTask(mockTask);
  assert(profile.derivedCloudletLength === 150, 'Derived cloudlet length correctly scaled in MI');
  assert(profile.complexityClass === 'O(N)', 'Image processing recognized as O(N) complexity');

  // Test 3: Candidate Selection & Strict 5-Candidate Limit
  const { candidateVms, feasibleVms } = CandidateVmSelector.selectCandidates(mockTask, vms, 5);
  assert(candidateVms.length <= 5, 'Candidate pool strictly bounded by max 5 candidate VMs');
  assert(candidateVms.length > 0, 'Found feasible candidates meeting CPU >= 4 and RAM >= 8');

  // Verify candidate hard constraints
  for (const c of candidateVms) {
    assert(c.cpuCores >= mockTask.cpuRequirement, `Candidate ${c.id} satisfies CPU hard constraint`);
    assert(c.ramGb >= mockTask.ramRequirement, `Candidate ${c.id} satisfies RAM hard constraint`);
    assert(c.status !== 'OFFLINE' && c.status !== 'MAINTENANCE', `Candidate ${c.id} is operational`);
  }

  // Test 4: Dynamic Weight Calculation
  const mockSignals = {
    cpuUtilization: 0.85,
    ramUtilization: 0.75,
    queuePressure: 0.60,
    overloadFraction: 0.30,
    energyPressure: 0.80,
    costPressure: 0.40,
    clusterLoad: 0.78,
    deadlineUrgency: 0.90,
    laxity: 1.2,
    laxityCategory: 'AT_RISK' as const,
  };

  const weights = DynamicWeightCalculator.calculateWeights(mockSignals, db.getConfig());
  const weightSum = Number((Object.values(weights).reduce((a, b) => a + b, 0)).toFixed(2));
  assert(weightSum === 1.0, 'Dynamic weights normalized to sum exactly 1.0');
  assert(weights.deadline > weights.cost, 'Urgent AT_RISK task allocates higher weight to Deadline than Cost');

  // Test 5: Multi-Objective Candidate Scoring
  const mockPredictions: Record<string, number> = {};
  for (const c of candidateVms) {
    mockPredictions[c.id] = 15.0 + Math.random() * 5.0;
  }

  const evalResult = MultiObjectiveScorer.evaluateCandidates(
    mockTask,
    profile,
    candidateVms,
    mockPredictions,
    weights,
    vms
  );

  assert(evalResult.evaluations.length === candidateVms.length, 'All candidate VMs evaluated and scored');
  assert(evalResult.bestCandidate.compositeScore >= evalResult.evaluations[evalResult.evaluations.length - 1].compositeScore, 'Selected best candidate has highest multi-objective score');

  // Test 6: CloudSim Discrete-Event Execution
  const cloudSim = new CloudSimExecutionTarget();
  const execResult = await cloudSim.execute(mockTask, profile, evalResult.bestVm);
  assert(execResult.status === 'COMPLETED', 'CloudSim Plus simulation target completes task execution');
  assert(execResult.executionTime > 0, 'CloudSim computes non-zero realistic execution time');
  assert(execResult.energyJoules > 0, 'CloudSim PowerModel calculates energy in Joules');
  assert(execResult.costUsd > 0, 'CloudSim calculates monetary cost in USD');

  // Test 7: Baseline Schedulers Execution & Isolation
  const schedulers = ['FCFS', 'ROUND_ROBIN', 'MIN_MIN', 'PRIORITY', 'EARLIEST_FINISH', 'FIXED_WEIGHT', 'ADAPTIVE_AI'] as const;
  for (const s of schedulers) {
    const res = BaselineSchedulers.schedule(s, mockTask, profile, vms, db.getConfig());
    assert(res !== null, `Baseline scheduler ${s} successfully scheduled task to a feasible VM`);
  }

  // Test 8: Experiment Runner & Reproducibility
  const expResults = await ExperimentRunner.runExperiment('ADAPTIVE_AI', 'LOW_LOAD', 10, 42);
  assert(expResults.tasksCompleted === 10, 'Experiment runner completed all 10 tasks in batch');
  assert(expResults.makespan > 0, 'Experiment makespan is positive');

  console.log('========================================================');
  console.log(` Test Suite Complete: ${passedTests} / ${totalTests} assertions passed.`);
  console.log('========================================================');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTestSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
