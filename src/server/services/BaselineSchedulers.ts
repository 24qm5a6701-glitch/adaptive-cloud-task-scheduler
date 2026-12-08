import {
  Task,
  TaskProfile,
  VirtualMachine,
  SchedulerType,
  CandidateVmEvaluation,
  DynamicWeights,
  ContextSignals,
  SchedulerConfig
} from '../database/types';
import { CandidateVmSelector } from './CandidateVmSelector';
import { MultiObjectiveScorer } from './MultiObjectiveScorer';
import { predictionEngine } from './PredictionEngine';
import { ContextAnalyzer } from './ContextAnalyzer';
import { DynamicWeightCalculator } from './DynamicWeightCalculator';

export interface SchedulerDecisionResult {
  schedulerType: SchedulerType;
  selectedVm: VirtualMachine;
  candidateVms: VirtualMachine[];
  evaluations: CandidateVmEvaluation[];
  predictions: Record<string, number>;
  contextSignals: ContextSignals;
  weights: DynamicWeights;
  reason: string;
  decisionTimeMs: number;
}

export class BaselineSchedulers {
  private static roundRobinIndex = 0;

  public static schedule(
    schedulerType: SchedulerType,
    task: Task,
    profile: TaskProfile,
    allVms: VirtualMachine[],
    config: SchedulerConfig,
    ablationOption?: string
  ): SchedulerDecisionResult | null {
    const startTime = performance.now();

    // 1. Hard constraint candidate selection (Max 5)
    const { feasibleVms, candidateVms, rejectionReasons } = CandidateVmSelector.selectCandidates(
      task,
      allVms,
      config.maxCandidateVms || 5
    );

    if (candidateVms.length === 0) {
      return null;
    }

    // 2. Predictions per candidate
    const predictions: Record<string, number> = {};
    for (const vm of candidateVms) {
      if (ablationOption === 'NO_ML_PREDICTION') {
        predictions[vm.id] = predictionEngine.fallbackPrediction(task, profile, vm);
      } else {
        predictions[vm.id] = predictionEngine.predict(task, profile, vm);
      }
    }

    // 3. Context signals
    let signals = ContextAnalyzer.analyzeContext(task, allVms, feasibleVms, predictions, config);

    // Apply ablation modifications if specified
    if (ablationOption === 'NO_DEADLINE_SIGNAL') {
      signals = { ...signals, deadlineUrgency: 0.1, laxity: 5.0, laxityCategory: 'FEASIBLE' };
    }
    if (ablationOption === 'NO_ENERGY_SIGNAL') {
      signals = { ...signals, energyPressure: 0.2 };
    }
    if (ablationOption === 'NO_COST_SIGNAL') {
      signals = { ...signals, costPressure: 0.2 };
    }

    // 4. Algorithm specific logic
    switch (schedulerType) {
      case 'FCFS': {
        // First feasible candidate in catalogue
        const selectedVm = candidateVms[0];
        const decisionTimeMs = performance.now() - startTime;
        return {
          schedulerType: 'FCFS',
          selectedVm,
          candidateVms,
          evaluations: [],
          predictions,
          contextSignals: signals,
          weights: config.baseWeights,
          reason: `FCFS assigned first available feasible candidate ${selectedVm.name} (${selectedVm.id})`,
          decisionTimeMs: Number(decisionTimeMs.toFixed(3)),
        };
      }

      case 'ROUND_ROBIN': {
        // Cyclic pointer across candidate VMs
        const idx = this.roundRobinIndex % candidateVms.length;
        this.roundRobinIndex = (this.roundRobinIndex + 1) % 10000;
        const selectedVm = candidateVms[idx];
        const decisionTimeMs = performance.now() - startTime;
        return {
          schedulerType: 'ROUND_ROBIN',
          selectedVm,
          candidateVms,
          evaluations: [],
          predictions,
          contextSignals: signals,
          weights: config.baseWeights,
          reason: `Round Robin cyclically selected index ${idx} -> ${selectedVm.name} (${selectedVm.id})`,
          decisionTimeMs: Number(decisionTimeMs.toFixed(3)),
        };
      }

      case 'MIN_MIN': {
        // Selects candidate with minimum execution time
        let bestVm = candidateVms[0];
        let minTime = predictions[bestVm.id] || 9999;
        for (const vm of candidateVms) {
          const t = predictions[vm.id] || 9999;
          if (t < minTime) {
            minTime = t;
            bestVm = vm;
          }
        }
        const decisionTimeMs = performance.now() - startTime;
        return {
          schedulerType: 'MIN_MIN',
          selectedVm: bestVm,
          candidateVms,
          evaluations: [],
          predictions,
          contextSignals: signals,
          weights: config.baseWeights,
          reason: `Min-Min greedily selected candidate with minimum predicted execution time (${minTime}s) -> ${bestVm.name}`,
          decisionTimeMs: Number(decisionTimeMs.toFixed(3)),
        };
      }

      case 'PRIORITY': {
        // Sorts candidate VMs by computing capacity (MIPS * cores) and assigns highest capacity to high priority
        const sortedByPower = [...candidateVms].sort(
          (a, b) => b.mips * b.cpuCores - a.mips * a.cpuCores
        );
        const selectedVm = task.priority >= 7 ? sortedByPower[0] : sortedByPower[sortedByPower.length - 1];
        const decisionTimeMs = performance.now() - startTime;
        return {
          schedulerType: 'PRIORITY',
          selectedVm,
          candidateVms,
          evaluations: [],
          predictions,
          contextSignals: signals,
          weights: config.baseWeights,
          reason: `Priority Scheduler matched task priority ${task.priority} with VM capacity profile -> ${selectedVm.name}`,
          decisionTimeMs: Number(decisionTimeMs.toFixed(3)),
        };
      }

      case 'EARLIEST_FINISH': {
        // Picks VM with earliest finish time (predicted runtime + queue delay)
        let bestVm = candidateVms[0];
        let earliestFinish = 99999;
        for (const vm of candidateVms) {
          const pred = predictions[vm.id] || 10;
          const finish = pred + vm.queueLength * (pred * 0.45);
          if (finish < earliestFinish) {
            earliestFinish = finish;
            bestVm = vm;
          }
        }
        const decisionTimeMs = performance.now() - startTime;
        return {
          schedulerType: 'EARLIEST_FINISH',
          selectedVm: bestVm,
          candidateVms,
          evaluations: [],
          predictions,
          contextSignals: signals,
          weights: config.baseWeights,
          reason: `Earliest Finish Time (EFT) selected VM with min completion forecast (${earliestFinish.toFixed(1)}s) -> ${bestVm.name}`,
          decisionTimeMs: Number(decisionTimeMs.toFixed(3)),
        };
      }

      case 'FIXED_WEIGHT': {
        // Multi-objective scoring with STATIC base weights
        const fixedWeights = { ...config.baseWeights };
        const { evaluations, bestVm, reason } = MultiObjectiveScorer.evaluateCandidates(
          task,
          profile,
          candidateVms,
          predictions,
          fixedWeights,
          allVms
        );
        const decisionTimeMs = performance.now() - startTime;
        return {
          schedulerType: 'FIXED_WEIGHT',
          selectedVm: bestVm,
          candidateVms,
          evaluations,
          predictions,
          contextSignals: signals,
          weights: fixedWeights,
          reason: `Fixed-Weight Multi-Objective Scheduler: ${reason}`,
          decisionTimeMs: Number(decisionTimeMs.toFixed(3)),
        };
      }

      case 'GA_ADAPTIVE_AI': {
        // GA-OPTIMIZED ADAPTIVE AI SCHEDULER:
        // Context-aware dynamic weighting powered by GA-optimized base weights & coupling matrix
        const weights = DynamicWeightCalculator.calculateWeights(signals, config, 'DYNAMIC');
        const { evaluations, bestVm, reason } = MultiObjectiveScorer.evaluateCandidates(
          task,
          profile,
          candidateVms,
          predictions,
          weights,
          allVms
        );
        const decisionTimeMs = performance.now() - startTime;

        return {
          schedulerType: 'GA_ADAPTIVE_AI',
          selectedVm: bestVm,
          candidateVms,
          evaluations,
          predictions,
          contextSignals: signals,
          weights,
          reason: `GA-Optimized AdaptiveAI Dynamic Scheduler (${config.activeGaVersion || 'GA-Tuned'}): ${reason}`,
          decisionTimeMs: Number(decisionTimeMs.toFixed(3)),
        };
      }

      case 'ADAPTIVE_AI':
      default: {
        // FULL ADAPTIVE AI SCHEDULER
        let weightingMode = config.weightingMode || 'DYNAMIC';
        if (ablationOption === 'NO_DYNAMIC_WEIGHTING' || ablationOption === 'FIXED_WEIGHTS') {
          weightingMode = 'FIXED';
        } else if (ablationOption === 'RANDOM_WEIGHTS') {
          weightingMode = 'RANDOM';
        }

        const weights = DynamicWeightCalculator.calculateWeights(signals, config, weightingMode);
        const { evaluations, bestVm, reason } = MultiObjectiveScorer.evaluateCandidates(
          task,
          profile,
          candidateVms,
          predictions,
          weights,
          allVms
        );
        const decisionTimeMs = performance.now() - startTime;

        return {
          schedulerType: 'ADAPTIVE_AI',
          selectedVm: bestVm,
          candidateVms,
          evaluations,
          predictions,
          contextSignals: signals,
          weights,
          reason,
          decisionTimeMs: Number(decisionTimeMs.toFixed(3)),
        };
      }
    }
  }
}
