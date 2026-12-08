import { GaChromosome } from '../../database/types';
import {
  ChromosomeEngine,
  CHROMOSOME_LENGTH,
  SENSITIVITY_MIN,
  SENSITIVITY_MAX,
  BASE_WEIGHT_MIN,
  BASE_WEIGHT_MAX,
  RngInterface,
} from './chromosome';

export class MutationEngine {
  /**
   * Approximate standard normal variate (Box-Muller transform)
   */
  private static gaussianRandom(rng: RngInterface): number {
    if (rng.nextGaussian) {
      return rng.nextGaussian();
    }
    const u1 = Math.max(1e-7, rng.next());
    const u2 = rng.next();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  }

  /**
   * Gaussian Mutation: Perturbs genes with N(0, sigma^2) noise
   */
  public static gaussian(
    chromosome: GaChromosome,
    mutationRate: number = 0.10,
    mutationStrength: number = 0.08,
    rng: RngInterface
  ): GaChromosome {
    const mutatedGenes = [...chromosome.genes];
    let mutated = false;

    for (let i = 0; i < CHROMOSOME_LENGTH; i++) {
      if (rng.next() < mutationRate) {
        mutated = true;
        const noise = this.gaussianRandom(rng) * mutationStrength;
        let val = mutatedGenes[i] + noise;

        if (i < 6) {
          // Base weight gene: bound between 0.05 and 0.50
          val = Math.max(BASE_WEIGHT_MIN, Math.min(BASE_WEIGHT_MAX, val));
        } else {
          // Coupling coefficient gene: bound between -1.50 and 2.00
          val = Math.max(SENSITIVITY_MIN, Math.min(SENSITIVITY_MAX, val));
        }

        mutatedGenes[i] = val;
      }
    }

    if (!mutated) {
      return { ...chromosome };
    }

    const { baseWeights, sensitivityMatrix } = ChromosomeEngine.decode(mutatedGenes);
    return {
      genes: ChromosomeEngine.encode(baseWeights, sensitivityMatrix),
      baseWeights,
      sensitivityMatrix,
      fitness: undefined, // Invalidate fitness after mutation
    };
  }

  /**
   * Uniform Mutation: Perturbs genes uniformly within bounds
   */
  public static uniform(
    chromosome: GaChromosome,
    mutationRate: number = 0.10,
    mutationStrength: number = 0.10,
    rng: RngInterface
  ): GaChromosome {
    const mutatedGenes = [...chromosome.genes];
    let mutated = false;

    for (let i = 0; i < CHROMOSOME_LENGTH; i++) {
      if (rng.next() < mutationRate) {
        mutated = true;
        const delta = rng.nextRange(-mutationStrength, mutationStrength);
        let val = mutatedGenes[i] + delta;

        if (i < 6) {
          val = Math.max(BASE_WEIGHT_MIN, Math.min(BASE_WEIGHT_MAX, val));
        } else {
          val = Math.max(SENSITIVITY_MIN, Math.min(SENSITIVITY_MAX, val));
        }

        mutatedGenes[i] = val;
      }
    }

    if (!mutated) {
      return { ...chromosome };
    }

    const { baseWeights, sensitivityMatrix } = ChromosomeEngine.decode(mutatedGenes);
    return {
      genes: ChromosomeEngine.encode(baseWeights, sensitivityMatrix),
      baseWeights,
      sensitivityMatrix,
      fitness: undefined,
    };
  }

  public static mutate(
    chromosome: GaChromosome,
    method: 'gaussian' | 'uniform' = 'gaussian',
    mutationRate: number = 0.10,
    mutationStrength: number = 0.08,
    rng: RngInterface
  ): GaChromosome {
    switch (method) {
      case 'uniform':
        return this.uniform(chromosome, mutationRate, mutationStrength, rng);
      case 'gaussian':
      default:
        return this.gaussian(chromosome, mutationRate, mutationStrength, rng);
    }
  }
}
