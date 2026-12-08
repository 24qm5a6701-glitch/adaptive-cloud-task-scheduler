import { GaChromosome } from '../../database/types';
import { RngInterface } from './chromosome';

export class SelectionEngine {
  /**
   * Tournament Selection: Picks k random chromosomes, returns candidate with highest fitness
   */
  public static tournament(
    population: GaChromosome[],
    tournamentSize: number = 3,
    rng: RngInterface
  ): GaChromosome {
    if (population.length === 0) {
      throw new Error('Cannot select from empty population');
    }

    let bestCandidate = population[Math.floor(rng.next() * population.length)];
    let bestFitness = bestCandidate.fitness ?? -Infinity;

    for (let i = 1; i < tournamentSize; i++) {
      const contestant = population[Math.floor(rng.next() * population.length)];
      const contestantFitness = contestant.fitness ?? -Infinity;
      if (contestantFitness > bestFitness) {
        bestCandidate = contestant;
        bestFitness = contestantFitness;
      }
    }

    return bestCandidate;
  }

  /**
   * Roulette Wheel Selection (Fitness Proportionate)
   */
  public static roulette(
    population: GaChromosome[],
    rng: RngInterface
  ): GaChromosome {
    const minFitness = Math.min(...population.map(c => c.fitness ?? 0));
    const offset = minFitness < 0 ? Math.abs(minFitness) + 0.01 : 0.01;
    const fitnesses = population.map(c => (c.fitness ?? 0) + offset);
    const totalFitness = fitnesses.reduce((a, b) => a + b, 0);

    let threshold = rng.next() * totalFitness;
    for (let i = 0; i < population.length; i++) {
      threshold -= fitnesses[i];
      if (threshold <= 0) {
        return population[i];
      }
    }

    return population[population.length - 1];
  }

  /**
   * Linear Rank Selection: Selection probability based on rank rather than raw fitness
   */
  public static rank(
    population: GaChromosome[],
    rng: RngInterface
  ): GaChromosome {
    const sorted = [...population].sort((a, b) => (a.fitness ?? 0) - (b.fitness ?? 0));
    const n = sorted.length;
    const totalRank = (n * (n + 1)) / 2;

    let threshold = rng.next() * totalRank;
    for (let i = 0; i < n; i++) {
      threshold -= (i + 1);
      if (threshold <= 0) {
        return sorted[i];
      }
    }

    return sorted[n - 1];
  }

  /**
   * Selects a single chromosome using the configured method
   */
  public static select(
    population: GaChromosome[],
    method: 'tournament' | 'roulette' | 'rank' = 'tournament',
    tournamentSize: number = 3,
    rng: RngInterface
  ): GaChromosome {
    switch (method) {
      case 'roulette':
        return this.roulette(population, rng);
      case 'rank':
        return this.rank(population, rng);
      case 'tournament':
      default:
        return this.tournament(population, tournamentSize, rng);
    }
  }
}
