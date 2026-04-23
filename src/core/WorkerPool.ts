/**
 * Worker Pool Manager
 *
 * Manages a pool of worker threads for parallel batch classification.
 * Distributes tasks across workers and aggregates results.
 */

import { Worker } from 'worker_threads';
import * as os from 'os';
import { join } from 'path';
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
  type?: string;
}

interface WorkerPoolConfig {
  maxWorkers?: number;
  workerConfig?: any;
}

export class WorkerPool {
  private workers: Worker[] = [];
  private availableWorkers: Worker[] = [];
  private taskQueue: Array<{ task: WorkerTask; resolve: Function; reject: Function }> = [];
  private maxWorkers: number;
  private workerConfig: any;
  private workerPath: string;

  constructor(config: WorkerPoolConfig = {}) {
    this.maxWorkers = config.maxWorkers || os.cpus().length;
    this.workerConfig = config.workerConfig || {};

    // Use .ts file in development/test, .js in production
    const workerFile = process.env.NODE_ENV === 'test' || process.env.TS_NODE_DEV
      ? '../workers/classifier-worker.ts'
      : '../workers/classifier-worker.js';

    this.workerPath = join(__dirname, workerFile);
  }

  /**
   * Initialize worker pool
   */
  async initialize(): Promise<void> {
    const initPromises: Promise<void>[] = [];

    for (let i = 0; i < this.maxWorkers; i++) {
      initPromises.push(this.createWorker());
    }

    await Promise.all(initPromises);
  }

  /**
   * Create a new worker thread
   */
  private createWorker(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const worker = new Worker(this.workerPath, {
          workerData: { config: this.workerConfig }
        });

        worker.on('message', (msg: WorkerResult) => {
          if (msg.type === 'ready') {
            this.workers.push(worker);
            this.availableWorkers.push(worker);
            resolve();
          } else {
            this.handleWorkerResult(worker, msg);
          }
        });

        worker.on('error', (error) => {
          console.error('Worker error:', error);
          this.removeWorker(worker);
        });

        worker.on('exit', (code) => {
          if (code !== 0) {
            console.error(`Worker stopped with exit code ${code}`);
          }
          this.removeWorker(worker);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Handle worker result
   */
  private handleWorkerResult(worker: Worker, result: WorkerResult): void {
    // Mark worker as available
    this.availableWorkers.push(worker);

    // Process next task in queue if any
    this.processQueue();
  }

  /**
   * Remove worker from pool
   */
  private removeWorker(worker: Worker): void {
    const workerIndex = this.workers.indexOf(worker);
    if (workerIndex !== -1) {
      this.workers.splice(workerIndex, 1);
    }

    const availableIndex = this.availableWorkers.indexOf(worker);
    if (availableIndex !== -1) {
      this.availableWorkers.splice(availableIndex, 1);
    }
  }

  /**
   * Process task queue
   */
  private processQueue(): void {
    while (this.taskQueue.length > 0 && this.availableWorkers.length > 0) {
      const { task, resolve, reject } = this.taskQueue.shift()!;
      const worker = this.availableWorkers.shift()!;

      const messageHandler = (result: WorkerResult) => {
        if (result.taskId === task.id) {
          worker.off('message', messageHandler);

          if (result.success && result.result) {
            resolve(result.result);
          } else {
            reject(new Error(result.error || 'Worker task failed'));
          }
        }
      };

      worker.on('message', messageHandler);
      worker.postMessage(task);
    }
  }

  /**
   * Execute tasks in parallel
   */
  async execute(
    elements: (Element | ElementReference)[],
    context?: Context
  ): Promise<ClassificationResult[]> {
    if (this.workers.length === 0) {
      await this.initialize();
    }

    const tasks: WorkerTask[] = elements.map((element, i) => ({
      id: i,
      element,
      context
    }));

    const promises = tasks.map((task) => {
      return new Promise<ClassificationResult>((resolve, reject) => {
        this.taskQueue.push({ task, resolve, reject });
      });
    });

    // Start processing queue
    this.processQueue();

    return Promise.all(promises);
  }

  /**
   * Shutdown worker pool
   */
  async shutdown(): Promise<void> {
    const terminatePromises = this.workers.map((worker) => worker.terminate());
    await Promise.all(terminatePromises);
    this.workers = [];
    this.availableWorkers = [];
    this.taskQueue = [];
  }
}
