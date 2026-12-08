import { GaChromosome } from '../../database/types';
import { ChromosomeEngine, CHROMOSOME_LENGTH, RngInterface } from './chromosome';

export class CrossoverEngine {
  /**
   * Arithmetic Crossover: Linear convex combination of continuous genes
   */
  public static arithmetic(
    parent1: GaChromosome,
    parent2: GaChromosome,
    crossoverRate: number,
    rng: RngInterface
  ): [GaChromosome, GaChromosome] {
    if (rng.next() > crossoverRate) {
      return [{ ...parent1 }, { ...parent2 }];
    }

    const alpha = rng.nextRange(0.2, 0.8);
    const child1Genes: number[] = [];
    const child2Genes: number[] = [];

    for (let i = 0; i < CHROMOSOME_LENGTH; i++) {
      const g1 = parent1.genes[i];
      const g2 = parent2.genes[i];
      child1Genes.push(alpha * g1 + (1 - alpha) * g2);
      child2Genes.push((1 - alpha) * g1 + alpha * g2);
    }

    const decoded1 = ChromosomeEngine.decode(child1Genes);
    const decoded2 = ChromosomeEngine.decode(child2Genes);

    const child1: GaChromosome = {
      genes: ChromosomeEngine.encode(decoded1.baseWeights, decoded1.sensitivityMatrix),
      baseWeights: decoded1.baseWeights,
      sensitivityMatrix: decoded1.sensitivityMatrix,
    };

    const child2: GaChromosome = {
      genes: ChromosomeEngine.encode(decoded2.baseWeights, decoded2.sensitivityMatrix),
      baseWeights: decoded2.baseWeights,
      sensitivityMatrix: decoded2.sensitivityMatrix,
    };

    return [child1, child2];
  }

  /**
   * Uniform Crossover: Swaps genes between parents with 50% probability
   */
  public static uniform(
    parent1: GaChromosome,
    parent2: GaChromosome,
    crossoverRate: number,
    rng: RngInterface
  ): [GaChromosome, GaChromosome] {
    if (rng.next() > crossoverRate) {
      return [{ ...parent1 }, { ...parent2 }];
    }

    const child1Genes: number[] = [];
    const child2Genes: number[] = [];

    for (let i = 0; i < CHROMOSOME_LENGTH; i++) {
      if (rng.next() < 0.5) {
        child1Genes.push(parent1.genes[i]);
        child2Genes.push(parent2.genes[i]);
      } else {
        child1Genes.push(parent2.genes[i]);
        child2Genes.push(parent1.genes[i]);
      }
    }

    const decoded1 = ChromosomeEngine.decode(child1Genes);
    const decoded2 = ChromosomeEngine.decode(child2Genes);

    return [
      {
        genes: ChromosomeEngine.encode(decoded1.baseWeights, decoded1.sensitivityMatrix),
        baseWeights: decoded1.baseWeights,
        sensitivityMatrix: decoded1.sensitivityMatrix,
      },
      {
        genes: ChromosomeEngine.encode(decoded2.baseWeights, decoded2.sensitivityMatrix),
        baseWeights: decoded2.baseWeights,
        sensitivityMatrix: decoded2.sensitivityMatrix,
      },
    ];
  }

  /**
   * Single-Point Crossover: Splits gene string at cut point
   */
  public static singlePoint(
    parent1: GaChromosome,
    parent2: GaChromosome,
    crossoverRate: number,
    rng: RngInterface
  ): [GaChromosome, GaChromosome] {
    if (rng.next() > crossoverRate) {
      return [{ ...parent1 }, { ...parent2 }];
    }

    const cutPoint = Math.floor(rng.nextRange(1, CHROMOSOME_LENGTH - 1));
    const child1Genes = [
      ...parent1.genes.slice(0, cutPoint),
      ...parent2.genes.slice(cutPoint),
    ];
    const child2Genes = [
      ...parent2.genes.slice(0, cutPoint),
      ...parent1.genes.slice(cutPoint),
    ];

    const decoded1 = ChromosomeEngine.decode(child1Genes);
    const decoded2 = ChromosomeEngine.decode(child2Genes);

    return [
      {
        genes: ChromosomeEngine.encode(decoded1.baseWeights, decoded1.sensitivityMatrix),
        baseWeights: decoded1.baseWeights,
        sensitivityMatrix: decoded1.sensitivityMatrix,
      },
      {
        genes: ChromosomeEngine.encode(decoded2.baseWeights, decoded2.sensitivityMatrix),
        baseWeights: decoded2.baseWeights,
        sensitivityMatrix: decoded2.sensitivityMatrix,
      },
    ];
  }

  public static crossover(
    parent1: GaChromosome,
    parent2: GaChromosome,
    method: 'arithmetic' | 'uniform' | 'single_point' = 'arithmetic',
    crossoverRate: number = 0.8,
    rng: RngInterface
  ): [GaChromosome, GaChromosome] {
    switch (method) {
      case 'uniform':
        return this.uniform(parent1, parent2, crossoverRate, rng);
      case 'single_point':
        return this.singlePoint(parent1, parent2, crossoverRate, rng);
      case 'arithmetic':
      default:
        return this.arithmetic(parent1, parent2, crossoverRate, rng);
    }
  }
}
