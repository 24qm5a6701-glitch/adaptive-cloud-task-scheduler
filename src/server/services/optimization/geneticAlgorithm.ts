import {
  GaChromosome,
  GaRun,
  GaOptimizationConfig,
  GaGenerationStats,
  SchedulerConfig,
  ExperimentResults,
} from '../../database/types';
import { db } from '../../database/db';
import { ChromosomeEngine, RngInterface } from './chromosome';
import { SelectionEngine } from './selection';
import { CrossoverEngine } from './crossover';
import { MutationEngine } from './mutation';
import { FitnessEngine } from './fitness';
import { eventBroadcaster } from '../EventBroadcaster';

/**
 * Seedable Linear Congruential Generator for strictly deterministic GA experiments
 */
export class GaRandom implements RngInterface {
  private state: number;

  constructor(seed: number = 42) {
    this.state = Math.abs(seed % 2147483647);
    if (this.state === 0) this.state = 123456789;
  }

  public next(): number {
    this.state = (this.state * 16807) % 2147483647;
    return (this.state - 1) / 2147483646;
  }

  public nextRange(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  public nextGaussian(mean: number = 0, stdDev: number = 1): number {
    const u1 = Math.max(1e-7, this.next());
    const u2 = this.next();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z0 * stdDev;
  }
}

export class GeneticAlgorithmRunner {
  private runId: string;
  private config: GaOptimizationConfig;
  private rng: GaRandom;
  private population: GaChromosome[] = [];
  private isCancelled: boolean = false;
  private startTime: number = 0;
  private baseConfig: SchedulerConfig;

  constructor(runId: string, config: GaOptimizationConfig) {
    this.runId = runId;
    this.config = config;
    this.rng = new GaRandom(config.randomSeed || 42);
    this.baseConfig = db.getConfig();
  }

  public stop(): void {
    this.isCancelled = true;
  }

  /**
   * Initializes population with 1 baseline empirical chromosome + (N-1) randomized variants
   */
  public initializePopulation(): GaChromosome[] {
    const pop: GaChromosome[] = [];

    // Always seed with the baseline empirical chromosome
    const baseline = ChromosomeEngine.createBaselineChromosome();
    pop.push(baseline);

    // Fill remaining population with diverse chromosomes
    while (pop.length < this.config.populationSize) {
      const randomChrom = ChromosomeEngine.createRandomChromosome(this.rng);
      pop.push(randomChrom);
    }

    return pop;
  }

  /**
   * Evaluates entire population fitness in parallel/sequence
   */
  public evaluatePopulation(pop: GaChromosome[]): void {
    for (const chrom of pop) {
      if (chrom.fitness === undefined) {
        FitnessEngine.evaluateChromosome(
          chrom,
          this.config.trainingScenario,
          this.config.taskCount || 30,
          this.config.randomSeed || 42,
          this.config.fitnessWeights,
          this.baseConfig
        );
      }
    }

    // Sort population descending by fitness
    pop.sort((a, b) => (b.fitness || 0) - (a.fitness || 0));
  }

  /**
   * Evolves population to next generation
   */
  public evolveGeneration(currentPop: GaChromosome[]): GaChromosome[] {
    const nextPop: GaChromosome[] = [];
    const elitismCount = Math.min(this.config.elitismCount || 2, currentPop.length);

    // 1. Elitism: preserve top candidates
    for (let i = 0; i < elitismCount; i++) {
      nextPop.push({ ...currentPop[i] });
    }

    // 2. Selection, Crossover & Mutation for remainder
    while (nextPop.length < this.config.populationSize) {
      const parent1 = SelectionEngine.select(
        currentPop,
        this.config.selectionMethod,
        this.config.tournamentSize || 3,
        this.rng
      );
      const parent2 = SelectionEngine.select(
        currentPop,
        this.config.selectionMethod,
        this.config.tournamentSize || 3,
        this.rng
      );

      const [child1, child2] = CrossoverEngine.crossover(
        parent1,
        parent2,
        this.config.crossoverMethod,
        this.config.crossoverRate,
        this.rng
      );

      const mutated1 = MutationEngine.mutate(
        child1,
        this.config.mutationMethod,
        this.config.mutationRate,
        this.config.mutationStrength || 0.08,
        this.rng
      );
      nextPop.push(mutated1);

      if (nextPop.length < this.config.populationSize) {
        const mutated2 = MutationEngine.mutate(
          child2,
          this.config.mutationMethod,
          this.config.mutationRate,
          this.config.mutationStrength || 0.08,
          this.rng
        );
        nextPop.push(mutated2);
      }
    }

    return nextPop;
  }

  /**
   * Executes the full GA lifecycle asynchronously
   */
  public async execute(): Promise<GaRun> {
    this.startTime = Date.now();
    const run = db.getGaRunById(this.runId);
    if (!run) throw new Error(`GA Run ${this.runId} not found`);

    eventBroadcaster.emit('GA_RUN_STARTED', {
      runId: this.runId,
      name: run.name,
      config: this.config,
    });

    db.addLog('INFO', 'SCHEDULER', `GA Optimization started: "${run.name}" (${this.config.generations} generations, population ${this.config.populationSize})`);

    // Step 1: Initial Population
    this.population = this.initializePopulation();
    this.evaluatePopulation(this.population);

    const initialBestFitness = this.population[0].fitness || 0;
    run.initialFitness = initialBestFitness;
    run.bestFitness = initialBestFitness;
    run.bestSolution = { ...this.population[0] };

    const history: GaGenerationStats[] = [];

    // Record Gen 0 stats
    const avgFit0 = this.population.reduce((a, b) => a + (b.fitness || 0), 0) / this.population.length;
    const worstFit0 = this.population[this.population.length - 1].fitness || 0;

    history.push({
      generation: 0,
      bestFitness: initialBestFitness,
      averageFitness: Number(avgFit0.toFixed(4)),
      worstFitness: Number(worstFit0.toFixed(4)),
      bestChromosomeMetrics: this.population[0].metrics,
      timestamp: new Date().toISOString(),
    });

    db.updateGaRun(this.runId, {
      currentGeneration: 0,
      bestFitness: initialBestFitness,
      bestSolution: this.population[0],
      generationHistory: [...history],
    });

    // Step 2: Generation Loop
    for (let gen = 1; gen <= this.config.generations; gen++) {
      if (this.isCancelled) {
        db.updateGaRun(this.runId, {
          status: 'STOPPED',
          executionTimeMs: Date.now() - this.startTime,
        });
        db.addLog('WARN', 'SCHEDULER', `GA Optimization ${this.runId} stopped by user at generation ${gen}`);
        return db.getGaRunById(this.runId)!;
      }

      // Evolve and evaluate next generation
      this.population = this.evolveGeneration(this.population);
      this.evaluatePopulation(this.population);

      const genBest = this.population[0];
      const genBestFitness = genBest.fitness || 0;
      const genAvgFitness = this.population.reduce((a, b) => a + (b.fitness || 0), 0) / this.population.length;
      const genWorstFitness = this.population[this.population.length - 1].fitness || 0;

      if (genBestFitness > run.bestFitness) {
        run.bestFitness = genBestFitness;
        run.bestSolution = { ...genBest };
        eventBroadcaster.emit('GA_BEST_SOLUTION_UPDATED', {
          runId: this.runId,
          generation: gen,
          bestFitness: genBestFitness,
          improvement: initialBestFitness > 0 ? Number((((genBestFitness - initialBestFitness) / initialBestFitness) * 100).toFixed(2)) : 0,
        });
      }

      const stat: GaGenerationStats = {
        generation: gen,
        bestFitness: Number(genBestFitness.toFixed(4)),
        averageFitness: Number(genAvgFitness.toFixed(4)),
        worstFitness: Number(genWorstFitness.toFixed(4)),
        bestChromosomeMetrics: genBest.metrics,
        timestamp: new Date().toISOString(),
      };
      history.push(stat);

      const improvement = initialBestFitness > 0
        ? Number((((run.bestFitness - initialBestFitness) / initialBestFitness) * 100).toFixed(2))
        : 0;

      db.updateGaRun(this.runId, {
        currentGeneration: gen,
        bestFitness: run.bestFitness,
        improvementPercent: improvement,
        bestSolution: run.bestSolution,
        generationHistory: [...history],
        executionTimeMs: Date.now() - this.startTime,
      });

      eventBroadcaster.emit('GA_GENERATION_COMPLETED', {
        runId: this.runId,
        generation: gen,
        totalGenerations: this.config.generations,
        bestFitness: run.bestFitness,
        averageFitness: stat.averageFitness,
        improvementPercent: improvement,
      });

      // Yield event loop briefly so HTTP requests and SSE stream without stutter
      await new Promise(resolve => setTimeout(resolve, 15));
    }

    // Step 3: Unseen Test Evaluation (Research Integrity Section 8 & 24)
    // Run an unseen test workload using seed 99 to evaluate generalization performance
    const testSeed = (this.config.randomSeed || 42) + 57; // Deterministic unseen test seed
    const testScenario = this.config.trainingScenario === 'MULTI_SCENARIO' ? 'MEDIUM_LOAD' : this.config.trainingScenario;
    const testTasks = require('../ExperimentRunner').ExperimentRunner.generateWorkload(
      testScenario,
      this.config.taskCount || 30,
      testSeed
    );

    // 1. Run baseline AdaptiveAI on test workload
    const baselineResults = FitnessEngine.evaluateOnWorkload(
      ChromosomeEngine.createBaselineChromosome(),
      testTasks,
      this.baseConfig
    );

    // 2. Run GA-optimized chromosome on test workload
    const gaOptimizedResults = FitnessEngine.evaluateOnWorkload(
      run.bestSolution || this.population[0],
      testTasks,
      this.baseConfig
    );

    // Calculate empirical comparison differences honestly
    const pctDiff = (ga: number, base: number) => {
      if (base === 0) return 0;
      return Number((((base - ga) / base) * 100).toFixed(2)); // Positive means GA reduced (improved) makespan/wait/energy/cost
    };

    const evaluationResults = {
      baselineAdaptiveAi: baselineResults,
      gaOptimizedAdaptiveAi: gaOptimizedResults,
      improvementPercent: {
        makespan: pctDiff(gaOptimizedResults.makespan, baselineResults.makespan),
        waitingTime: pctDiff(gaOptimizedResults.averageWaitingTime, baselineResults.averageWaitingTime),
        deadlineViolationRate: pctDiff(gaOptimizedResults.deadlineViolationRate, baselineResults.deadlineViolationRate),
        energy: pctDiff(gaOptimizedResults.totalEnergyJoules, baselineResults.totalEnergyJoules),
        cost: pctDiff(gaOptimizedResults.totalCostUsd, baselineResults.totalCostUsd),
      },
    };

    const finalImprovement = initialBestFitness > 0
      ? Number((((run.bestFitness - initialBestFitness) / initialBestFitness) * 100).toFixed(2))
      : 0;

    const completedRun = db.updateGaRun(this.runId, {
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      executionTimeMs: Date.now() - this.startTime,
      improvementPercent: finalImprovement,
      evaluationScenario: `${testScenario} (Unseen Seed ${testSeed})`,
      evaluationResults,
    })!;

    eventBroadcaster.emit('GA_RUN_COMPLETED', {
      runId: this.runId,
      bestFitness: run.bestFitness,
      improvementPercent: finalImprovement,
      evaluationResults,
    });

    db.addLog(
      'INFO',
      'SCHEDULER',
      `GA Optimization completed: "${run.name}". Best fitness: ${run.bestFitness} (${finalImprovement >= 0 ? '+' : ''}${finalImprovement}% vs baseline).`
    );

    return completedRun;
  }
}
