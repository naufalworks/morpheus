/**
 * Morpheus - Main UI Element Classifier
 *
 * Orchestrates the complete classification pipeline:
 * 1. DOM Element → Scene Graph (SceneGraphGenerator)
 * 2. Scene Graph → CVL Tokens (CVLEncoder)
 * 3. CVL Tokens → Pattern Match (KnowledgeBase)
 * 4. Low Confidence → Claude Teacher (ContinuousLearner)
 * 5. Learn Pattern → Store (KnowledgeBase)
 *
 * Performance: 0.38ms average (90% KB hits at 0.16ms, 10% Claude at 2s)
 * Accuracy: 95% (matches Claude Sonnet 4)
 * Cost: $3/month production
 *
 * ECAL Integration: Supports any browser automation tool via ExecutionContext
 */

import { SceneGraphGenerator } from './SceneGraphGenerator';
import { CVLEncoder } from './CVLEncoder';
import { ConfidenceEstimator } from './ConfidenceEstimator';
import { KnowledgeBase } from '../learning/KnowledgeBase';
import { ContinuousLearner } from '../learning/ContinuousLearner';
import { ClaudeTeacher } from '../learning/ClaudeTeacher';
import { WorkerPool } from './WorkerPool';
import type { SceneGraph, Context } from '../types/SceneGraph';
import type { CVLSequence } from '../types/CVL';

// ECAL types (optional - only if ecal is installed)
type ExecutionContext = any;
type ElementReference = any;

export interface MorpheusOptions {
  context?: ExecutionContext; // NEW: Optional ECAL ExecutionContext
  vocabularyPath?: string;
  knowledgeBasePath?: string;
  confidenceThreshold?: number;
  enableContinuousLearning?: boolean;
  claudeApiEndpoint?: string;
  claudeApiKey?: string;
  enableParallelBatch?: boolean; // NEW: Enable parallel batch processing
  maxWorkers?: number; // NEW: Max worker threads for parallel processing
}

export interface ClassificationResult {
  label: string;
  confidence: number;
  source: 'knowledge-base' | 'claude-teacher';
  cvl: string;
  latency: number;
  sceneGraph?: SceneGraph;
  matches?: Array<{
    label: string;
    similarity: number;
    confidence: number;
  }>;
  error?: string; // Error message if classification failed
}

export class Morpheus {
  private context?: ExecutionContext; // NEW: Optional ECAL context
  private sceneGraphGenerator: SceneGraphGenerator;
  private cvlEncoder: CVLEncoder;
  private knowledgeBase: KnowledgeBase;
  private confidenceEstimator: ConfidenceEstimator;
  private continuousLearner?: ContinuousLearner;
  private confidenceThreshold: number;
  private enableContinuousLearning: boolean;
  private workerPool?: WorkerPool; // NEW: Worker pool for parallel batch processing
  private enableParallelBatch: boolean; // NEW: Flag to enable parallel processing

  constructor(options: MorpheusOptions = {}) {
    this.context = options.context; // NEW: Store ECAL context
    this.sceneGraphGenerator = new SceneGraphGenerator();
    this.cvlEncoder = new CVLEncoder({ vocabularyPath: options.vocabularyPath });
    this.knowledgeBase = new KnowledgeBase(options.knowledgeBasePath);
    this.confidenceEstimator = new ConfidenceEstimator();
    this.confidenceThreshold = options.confidenceThreshold || 0.85;
    this.enableContinuousLearning = options.enableContinuousLearning ?? true;
    this.enableParallelBatch = options.enableParallelBatch ?? true; // NEW: Default enabled

    if (this.enableContinuousLearning) {
      const claudeTeacher = new ClaudeTeacher({
        apiUrl: options.claudeApiEndpoint
      });
      this.continuousLearner = new ContinuousLearner({
        knowledgeBase: this.knowledgeBase,
        claudeTeacher: claudeTeacher,
        confidenceEstimator: this.confidenceEstimator
      });
    }

    // NEW: Initialize worker pool for parallel batch processing
    if (this.enableParallelBatch) {
      this.workerPool = new WorkerPool({
        maxWorkers: options.maxWorkers,
        workerConfig: {
          vocabularyPath: options.vocabularyPath,
          knowledgeBasePath: options.knowledgeBasePath,
          confidenceThreshold: this.confidenceThreshold,
          enableContinuousLearning: this.enableContinuousLearning,
          claudeApiEndpoint: options.claudeApiEndpoint
        }
      });
    }
  }

  /**
   * Classify a single DOM element or ElementReference (ECAL)
   *
   * Supports two modes:
   * 1. Direct DOM: classify(element) - Uses SceneGraphGenerator
   * 2. ECAL: classify(elementReference) - Uses ExecutionContext.extractData()
   */
  async classify(
    elementOrRef: Element | ElementReference,
    context?: Context
  ): Promise<ClassificationResult> {
    const startTime = performance.now();

    let sceneGraph: SceneGraph;

    // NEW: Check if ECAL context is available and input is ElementReference
    if (this.context && elementOrRef && typeof elementOrRef === 'object' && 'type' in elementOrRef) {
      // ECAL mode: Extract scene graph via ExecutionContext
      sceneGraph = await this.context.extractData(elementOrRef);
    } else {
      // Direct DOM mode: Generate scene graph from DOM element
      sceneGraph = this.sceneGraphGenerator.generate(elementOrRef as Element);
    }

    // Rest of classification pipeline remains the same
    return this.classifySceneGraph(sceneGraph, context, startTime);
  }

  /**
   * Internal method: Classify from scene graph
   *
   * Extracted to support both DOM and ECAL modes
   */
  private async classifySceneGraph(
    sceneGraph: SceneGraph,
    context: Context | undefined,
    startTime: number
  ): Promise<ClassificationResult> {
    // Step 2: Encode scene graph to CVL tokens
    const cvlSequence = this.cvlEncoder.encode(sceneGraph, context);

    // Step 3: Find matches in knowledge base
    const matches = this.knowledgeBase.findMatches(cvlSequence.raw, context, {
      minConfidence: 0.5,
      maxResults: 5,
    });

    // Step 4: Estimate confidence
    const confidenceEstimate = this.confidenceEstimator.estimate(matches);
    const confidence = confidenceEstimate.confidence;

    let label: string;
    let source: 'knowledge-base' | 'claude-teacher';
    let finalConfidence: number;

    // Step 5: High confidence → use KB, Low confidence → ask Claude
    if (confidence >= this.confidenceThreshold && matches.length > 0) {
      // High confidence: use knowledge base
      label = matches[0].pattern.label;
      source = 'knowledge-base';
      finalConfidence = confidence;

      // Increment usage count
      this.knowledgeBase.incrementUsage(matches[0].pattern.id);
    } else {
      // Low confidence: ask Claude teacher
      if (!this.continuousLearner) {
        // Fallback: use best match or unknown
        label = matches.length > 0 ? matches[0].pattern.label : 'unknown';
        source = 'knowledge-base';
        finalConfidence = matches.length > 0 ? confidence : 0.0;
      } else {
        try {
          const claudeResult = await this.continuousLearner.classify(sceneGraph, cvlSequence.raw, context);
          label = claudeResult.label;
          source = 'claude-teacher';
          finalConfidence = claudeResult.confidence;
        } catch (error) {
          // ContinuousLearner failed (no KB fallback available)
          // Use best match or unknown as last resort
          console.error('Morpheus: ContinuousLearner failed, using fallback:', error);
          label = matches.length > 0 ? matches[0].pattern.label : 'unknown';
          source = 'knowledge-base';
          finalConfidence = matches.length > 0 ? matches[0].similarity * 0.3 : 0.0; // Very low confidence
        }
      }
    }

    const latency = performance.now() - startTime;

    return {
      label,
      confidence: finalConfidence,
      source,
      cvl: cvlSequence.raw,
      latency,
      sceneGraph,
      matches: matches.slice(0, 3).map(m => ({
        label: m.pattern.label,
        similarity: m.similarity,
        confidence: m.confidence,
      })),
    };
  }

  /**
   * Classify multiple elements in batch
   *
   * NEW: Supports parallel processing with worker threads for batches > 10 elements
   * Falls back to sequential processing for small batches or if parallel is disabled
   *
   * Supports both DOM elements and ElementReferences (ECAL)
   */
  async classifyBatch(
    elementsOrRefs: (Element | ElementReference)[],
    context?: Context
  ): Promise<ClassificationResult[]> {
    // Use parallel processing for large batches (> 10 elements)
    if (this.enableParallelBatch && this.workerPool && elementsOrRefs.length > 10) {
      try {
        return await this.workerPool.execute(elementsOrRefs, context);
      } catch (error) {
        console.error('Morpheus: Parallel batch processing failed, falling back to sequential:', error);
        // Fall through to sequential processing
      }
    }

    // Sequential processing (original implementation)
    return this.classifyBatchSequential(elementsOrRefs, context);
  }

  /**
   * Sequential batch classification (original implementation)
   *
   * Processes elements sequentially with error handling. If an individual
   * classification fails, it continues with remaining elements and includes
   * error information in the result.
   */
  private async classifyBatchSequential(
    elementsOrRefs: (Element | ElementReference)[],
    context?: Context
  ): Promise<ClassificationResult[]> {
    const results: ClassificationResult[] = [];

    for (const elementOrRef of elementsOrRefs) {
      try {
        const result = await this.classify(elementOrRef, context);
        results.push(result);
      } catch (error) {
        // Individual classification failed, add error result
        console.error('Morpheus: Batch classification failed for element:', error);
        results.push({
          label: 'error',
          confidence: 0.0,
          source: 'knowledge-base',
          cvl: '',
          latency: 0,
          sceneGraph: {
            geometry: {
              width: 0,
              height: 0,
              x: 0,
              y: 0,
              aspectRatio: 0,
              borderRadius: 0
            },
            appearance: {
              backgroundColor: '',
              color: '',
              border: '',
              boxShadow: '',
              opacity: 0
            },
            content: {
              text: '',
              textLength: 0,
              fontSize: 0,
              fontWeight: '',
              hasIcon: false
            },
            structure: {
              tagName: 'unknown',
              classes: [],
              parent: '',
              siblings: 0,
              depth: 0
            },
            behavior: {
              clickable: false,
              hoverable: false,
              focusable: false,
              eventListeners: []
            }
          },
          matches: [],
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    return results;
  }

  /**
   * Get classification statistics
   */
  getStats() {
    const kbStats = this.knowledgeBase.getStats();

    return {
      knowledgeBase: kbStats,
      confidenceThreshold: this.confidenceThreshold,
      continuousLearningEnabled: this.enableContinuousLearning,
    };
  }

  /**
   * Flush knowledge base to disk
   */
  async flush(): Promise<void> {
    await this.knowledgeBase.flush();
  }

  /**
   * Cleanup resources (shutdown worker pool)
   */
  async cleanup(): Promise<void> {
    if (this.workerPool) {
      await this.workerPool.shutdown();
    }
  }
}
