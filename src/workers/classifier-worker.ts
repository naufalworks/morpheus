/**
 * Classifier Worker Thread
 *
 * Worker thread for parallel batch classification.
 * Receives classification tasks via message passing and returns results.
 */

import { parentPort, workerData } from 'worker_threads';
import { Morpheus } from '../core/Morpheus';
import type { Context } from '../types/SceneGraph';

// Element and ElementReference types (DOM or ECAL)
type Element = any;
type ElementReference = any;

interface ClassificationResult {
  label: string;
  confidence: number;
  source: 'knowledge-base' | 'claude-teacher';
  cvl: string;
  latency: number;
  sceneGraph?: any;
  matches?: Array<{
    label: string;
    similarity: number;
    confidence: number;
  }>;
  error?: string;
}

interface WorkerTask {
  id: number;
  element: Element | ElementReference;
  context?: Context;
}

interface WorkerResult {
  success: boolean;
  taskId: number;
  result?: ClassificationResult;
  error?: string;
}

// Initialize Morpheus instance with worker config
const morpheus = new Morpheus(workerData?.config);

// Listen for classification tasks
parentPort?.on('message', async (task: WorkerTask) => {
  try {
    const result = await morpheus.classify(task.element, task.context);

    const response: WorkerResult = {
      success: true,
      taskId: task.id,
      result
    };

    parentPort?.postMessage(response);
  } catch (error) {
    const response: WorkerResult = {
      success: false,
      taskId: task.id,
      error: error instanceof Error ? error.message : String(error)
    };

    parentPort?.postMessage(response);
  }
});

// Signal ready
parentPort?.postMessage({ type: 'ready' });
