import { Task, TaskProfile, TaskType } from '../database/types';

export class WorkloadProfiler {
  public static profileTask(task: Task, fileAttributes?: Record<string, unknown>): TaskProfile {
    const inputSize = task.inputSizeMb || 10;
    const ops = task.estimatedOperations || 10000000;

    // Distinguish source provenance
    const provenance = {
      cpuProvenance: task.cpuRequirement ? 'USER_PROVIDED' : 'ESTIMATED',
      ramProvenance: task.ramRequirement ? 'USER_PROVIDED' : 'ESTIMATED',
      inputSizeProvenance: task.inputSizeMb ? 'OBSERVED' : 'ESTIMATED',
      operationsProvenance: task.estimatedOperations ? 'USER_PROVIDED' : 'DERIVED',
      typeProvenance: 'OBSERVED',
    };

    // Calculate normalized intensities
    // Data intensity is relative to typical cloud I/O bandwidth (saturation around 500MB)
    const dataIntensity = Math.min(1.0, Math.max(0.05, inputSize / (inputSize + 150)));

    // Compute intensity: saturation around 2.5 * 10^8 ops
    const computeIntensity = Math.min(1.0, Math.max(0.05, ops / (ops + 120000000)));

    // Derive complexity class based on task type and operations
    let complexityClass: TaskProfile['complexityClass'] = 'O(N)';
    let parallelism = Math.max(1, Math.min(16, task.cpuRequirement || 2));

    switch (task.taskType) {
      case 'IMAGE_PROCESSING':
        complexityClass = 'O(N)'; // 2D convolution / matrix ops linear in pixel count
        parallelism = Math.min(8, Math.max(2, Math.floor((task.cpuRequirement || 4))));
        break;
      case 'VIDEO_PROCESSING':
        complexityClass = 'O(N log N)'; // motion estimation & FFT-based DCT encoding
        parallelism = Math.min(16, Math.max(4, Math.floor((task.cpuRequirement || 8))));
        break;
      case 'DATA_ANALYTICS':
        complexityClass = 'O(N log N)'; // distributed sorting, group-by, join
        parallelism = Math.min(12, Math.max(2, Math.floor((task.cpuRequirement || 4))));
        break;
      case 'DOCUMENT_ANALYSIS':
        complexityClass = 'O(N)'; // text tokenization, OCR, layout extraction
        parallelism = Math.min(4, Math.max(1, Math.floor((task.cpuRequirement || 2))));
        break;
      case 'ML_INFERENCE':
        complexityClass = 'O(N)'; // forward pass matrix multiplications
        parallelism = Math.min(16, Math.max(4, Math.floor((task.cpuRequirement || 4))));
        break;
      case 'SYNTHETIC_BENCHMARK':
      default:
        complexityClass = ops > 300000000 ? 'O(N^2)' : 'O(N log N)';
        parallelism = task.cpuRequirement || 2;
        break;
    }

    // CloudSim Plus uses Million Instructions (MI) as Cloudlet length
    // 1 operation approx = 1 CPU instruction
    const derivedCloudletLength = Math.max(50, Math.round(ops / 1000000));

    return {
      id: 'prof_' + task.id,
      taskId: task.id,
      taskType: task.taskType,
      inputSizeMb: inputSize,
      cpuRequirement: task.cpuRequirement || 2,
      ramRequirement: task.ramRequirement || 4,
      storageRequirement: task.storageRequirement || 10,
      estimatedOperations: ops,
      parallelism,
      complexityClass,
      dataIntensity: Number(dataIntensity.toFixed(3)),
      computeIntensity: Number(computeIntensity.toFixed(3)),
      derivedCloudletLength,
      fileAttributes: {
        ...fileAttributes,
        provenance,
        workloadCategory: this.getCategoryLabel(task.taskType),
      },
      createdAt: new Date().toISOString(),
    };
  }

  private static getCategoryLabel(type: TaskType): string {
    switch (type) {
      case 'IMAGE_PROCESSING':
        return 'COMPUTER_VISION_PIPELINE';
      case 'VIDEO_PROCESSING':
        return 'MULTIMEDIA_ENCODING';
      case 'DATA_ANALYTICS':
        return 'BIG_DATA_OLAP';
      case 'DOCUMENT_ANALYSIS':
        return 'NLP_DOCUMENT_PROCESSING';
      case 'ML_INFERENCE':
        return 'DEEP_LEARNING_INFERENCE';
      default:
        return 'GENERIC_COMPUTE';
    }
  }
}
