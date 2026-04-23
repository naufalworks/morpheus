/**
 * MORPHEUS - Scene Graph-Based UI Classification
 *
 * A novel UI element classification system that eliminates screenshots,
 * learns continuously from Claude without manual retraining, and achieves
 * 100x compression over image-based approaches.
 *
 * @packageDocumentation
 */

// Core modules
export { Morpheus } from './core/Morpheus';
export { CVLEncoder } from './core/CVLEncoder';
export { CVLDecoder } from './core/CVLDecoder';
export { SceneGraphGenerator } from './core/SceneGraphGenerator';
export { FrameworkDetector } from './core/FrameworkDetector';
export { ConfidenceEstimator } from './core/ConfidenceEstimator';

// Learning modules
export { KnowledgeBase } from './learning/KnowledgeBase';
export { ClaudeTeacher } from './learning/ClaudeTeacher';
export { ContinuousLearner } from './learning/ContinuousLearner';

// Types - Scene Graph
export type {
  SceneGraph,
  Geometry,
  Appearance,
  Content,
  Structure,
  Behavior,
  Framework,
  Context,
} from './types/SceneGraph';

// Types - CVL
export type {
  CVLSequence,
  CVLToken,
} from './types/CVL';

// Types - Pattern
export type {
  Pattern,
  PatternMatch,
  KnowledgeBaseStats,
  SearchOptions,
} from './types/Pattern';

// Types - Learning
export type {
  ClassificationResult,
  ConfidenceEstimate,
  ClaudeTeacherConfig,
  ClaudeResponse,
  LearningResult,
  LearningMetrics,
} from './types/Learning';

