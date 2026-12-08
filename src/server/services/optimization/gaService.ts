import crypto from 'crypto';
import {
  GaRun,
  GaOptimizationConfig,
  GaConfigurationVersion,
  ScenarioType,
} from '../../database/types';
import { db } from '../../database/db';
import { GeneticAlgorithmRunner } from './geneticAlgorithm';
import { ChromosomeEngine } from './chromosome';
import { DEFAULT_FITNESS_WEIGHTS } from './fitness';
import { eventBroadcaster } from '../EventBroadcaster';

export const DEFAULT_GA_CONFIG: GaOptimizationConfig = {
  populationSize: 30,
  generations: 30,
  crossoverRate: 0.80,
  mutationRate: 0.10,
  mutationStrength: 0.08,
  elitismCount: 2,
  tournamentSize: 3,
  selectionMethod: 'tournament',
  crossoverMethod: 'arithmetic',
  mutationMethod: 'gaussian',
  randomSeed: 42,
  trainingScenario: 'MEDIUM_LOAD',
  taskCount: 30,
  fitnessWeights: { ...DEFAULT_FITNESS_WEIGHTS },
};

class GaService {
  private activeRunners: Map<string, GeneticAlgorithmRunner> = new Map();

  public getDefaultConfig(): GaOptimizationConfig {
    return { ...DEFAULT_GA_CONFIG };
  }

  public getRuns(): GaRun[] {
    return db.getGaRuns();
  }

  public getRunById(runId: string): GaRun | undefined {
    return db.getGaRunById(runId);
  }

  public startRun(params: {
    name?: string;
    config?: Partial<GaOptimizationConfig>;
    trainingScenario?: ScenarioType | 'MULTI_SCENARIO';
  }): GaRun {
    const runId = 'ga_run_' + crypto.randomUUID().slice(0, 8);
    const mergedConfig: GaOptimizationConfig = {
      ...DEFAULT_GA_CONFIG,
      ...params.config,
      trainingScenario: params.trainingScenario || params.config?.trainingScenario || DEFAULT_GA_CONFIG.trainingScenario,
      fitnessWeights: {
        ...DEFAULT_FITNESS_WEIGHTS,
        ...(params.config?.fitnessWeights || {}),
      },
    };

    const runName = params.name || `GA Optimization (${mergedConfig.trainingScenario}, Gen ${mergedConfig.generations})`;

    const run: GaRun = {
      id: runId,
      name: runName,
      status: 'RUNNING',
      config: mergedConfig,
      currentGeneration: 0,
      totalGenerations: mergedConfig.generations,
      bestFitness: 0,
      improvementPercent: 0,
      generationHistory: [],
      trainingScenario: mergedConfig.trainingScenario,
      startTime: new Date().toISOString(),
      executionTimeMs: 0,
    };

    db.addGaRun(run);

    const runner = new GeneticAlgorithmRunner(runId, mergedConfig);
    this.activeRunners.set(runId, runner);

    // Run asynchronously without blocking HTTP response
    runner.execute()
      .catch(err => {
        console.error(`[GaService] Run ${runId} encountered an error:`, err);
        db.updateGaRun(runId, {
          status: 'FAILED',
          executionTimeMs: 0,
        });
        eventBroadcaster.emit('GA_RUN_FAILED', {
          runId,
          error: String(err.message || err),
        });
      })
      .finally(() => {
        this.activeRunners.delete(runId);
      });

    return run;
  }

  public stopRun(runId: string): { success: boolean; message: string } {
    const runner = this.activeRunners.get(runId);
    if (runner) {
      runner.stop();
      this.activeRunners.delete(runId);
      return { success: true, message: `GA run ${runId} stop signal sent.` };
    }

    const run = db.getGaRunById(runId);
    if (run && run.status === 'RUNNING') {
      db.updateGaRun(runId, { status: 'STOPPED' });
      return { success: true, message: `GA run ${runId} marked stopped.` };
    }

    return { success: false, message: `Run ${runId} is not actively executing.` };
  }

  public getVersions(): GaConfigurationVersion[] {
    return db.getGaVersions();
  }

  public getActiveVersion(): GaConfigurationVersion | undefined {
    return db.getActiveGaVersion();
  }

  /**
   * Applies best solution from a GA run to production scheduler configuration
   * creating an audited versioned configuration entity
   */
  public applySolution(runId: string, appliedBy: string = 'Researcher'): {
    success: boolean;
    version?: GaConfigurationVersion;
    error?: string;
  } {
    const run = db.getGaRunById(runId);
    if (!run) {
      return { success: false, error: `GA Run ${runId} not found.` };
    }
    if (!run.bestSolution) {
      return { success: false, error: `GA Run ${runId} has no completed solution.` };
    }

    // 1. Validate solution
    const { baseWeights, sensitivityMatrix } = run.bestSolution;
    if (!ChromosomeEngine.validate(run.bestSolution.genes)) {
      return { success: false, error: 'Solution chromosome failed validation checks.' };
    }

    // 2. Count existing versions
    const existingVersions = db.getGaVersions();
    const nextVerNum = existingVersions.length + 1;
    const versionId = `adaptiveai-ga-v${String(nextVerNum).padStart(3, '0')}`;

    // 3. Create Versioned Config
    const version: GaConfigurationVersion = {
      id: versionId,
      versionNumber: nextVerNum,
      source: 'GA_OPTIMIZED',
      runId: run.id,
      fitness: run.bestFitness,
      scenario: run.trainingScenario,
      baseWeights: { ...baseWeights },
      sensitivityMatrix: { ...sensitivityMatrix },
      status: 'ACTIVE',
      appliedBy,
      appliedAt: new Date().toISOString(),
      description: `Optimized on scenario "${run.trainingScenario}" across ${run.totalGenerations} generations (fitness: ${run.bestFitness}).`,
    };

    db.addGaVersion(version);

    // 4. Update production scheduler config
    db.updateConfig({
      baseWeights: { ...baseWeights },
      customBMatrix: { ...sensitivityMatrix },
      activeGaVersion: version.id,
      parameterSource: 'GA_OPTIMIZED',
    });

    db.updateGaRun(runId, {
      appliedAt: version.appliedAt,
      versionId: version.id,
    });

    db.addLog(
      'INFO',
      'SCHEDULER',
      `Applied GA-optimized parameter configuration version ${versionId} (Run: ${run.name}, Fitness: ${run.bestFitness})`
    );

    eventBroadcaster.emit('GA_SOLUTION_APPLIED', {
      versionId,
      runId: run.id,
      fitness: run.bestFitness,
      appliedAt: version.appliedAt,
    });

    return { success: true, version };
  }

  /**
   * Rolls back active scheduler configuration to a specified prior version
   */
  public rollbackVersion(versionId: string, revertedBy: string = 'Researcher'): {
    success: boolean;
    activeVersion?: GaConfigurationVersion;
    error?: string;
  } {
    const targetVer = db.getGaVersionById(versionId);
    if (!targetVer) {
      return { success: false, error: `Version ${versionId} not found in repository.` };
    }

    const versions = db.getGaVersions();
    for (const v of versions) {
      if (v.id === versionId) {
        v.status = 'ACTIVE';
      } else if (v.status === 'ACTIVE') {
        v.status = 'ROLLED_BACK';
      }
      db.updateGaVersion(v.id, { status: v.status });
    }

    // Restore scheduler config
    db.updateConfig({
      baseWeights: { ...targetVer.baseWeights },
      customBMatrix: { ...targetVer.sensitivityMatrix },
      activeGaVersion: targetVer.id,
      parameterSource: targetVer.source,
    });

    db.addLog(
      'WARN',
      'SCHEDULER',
      `Scheduler configuration rolled back to version ${targetVer.id} by ${revertedBy}`
    );

    eventBroadcaster.emit('GA_SOLUTION_ROLLED_BACK', {
      revertedToVersionId: targetVer.id,
      revertedBy,
      timestamp: new Date().toISOString(),
    });

    return { success: true, activeVersion: targetVer };
  }
}

export const gaService = new GaService();
