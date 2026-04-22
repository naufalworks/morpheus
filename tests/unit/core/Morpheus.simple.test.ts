/**
 * Morpheus Classifier - Simple Unit Tests
 *
 * Tests basic initialization and configuration without DOM
 */

import { Morpheus } from '../../../src/core/Morpheus';

describe('Morpheus Classifier - Initialization', () => {
  describe('Constructor', () => {
    it('should initialize with default options', () => {
      const morpheus = new Morpheus();
      expect(morpheus).toBeDefined();
    });

    it('should initialize with custom confidence threshold', () => {
      const morpheus = new Morpheus({
        confidenceThreshold: 0.90,
      });

      const stats = morpheus.getStats();
      expect(stats.confidenceThreshold).toBe(0.90);
    });

    it('should initialize with continuous learning disabled', () => {
      const morpheus = new Morpheus({
        enableContinuousLearning: false,
      });

      const stats = morpheus.getStats();
      expect(stats.continuousLearningEnabled).toBe(false);
    });

    it('should initialize with continuous learning enabled', () => {
      const morpheus = new Morpheus({
        enableContinuousLearning: true,
        claudeApiEndpoint: 'http://localhost:20128/v1/messages',
      });

      const stats = morpheus.getStats();
      expect(stats.continuousLearningEnabled).toBe(true);
    });

    it('should use default confidence threshold of 0.85', () => {
      const morpheus = new Morpheus();
      const stats = morpheus.getStats();
      expect(stats.confidenceThreshold).toBe(0.85);
    });
  });

  describe('Statistics', () => {
    it('should return classification statistics', () => {
      const morpheus = new Morpheus();
      const stats = morpheus.getStats();

      expect(stats).toBeDefined();
      expect(stats.knowledgeBase).toBeDefined();
      expect(stats.confidenceThreshold).toBeDefined();
      expect(stats.continuousLearningEnabled).toBeDefined();
    });

    it('should track KB statistics', () => {
      const morpheus = new Morpheus();
      const stats = morpheus.getStats();

      expect(stats.knowledgeBase.totalPatterns).toBeGreaterThanOrEqual(0);
      expect(stats.knowledgeBase.avgUsageCount).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Persistence', () => {
    it('should flush knowledge base', async () => {
      const morpheus = new Morpheus();
      await expect(morpheus.flush()).resolves.not.toThrow();
    });
  });

  describe('Configuration', () => {
    it('should accept custom vocabulary path', () => {
      const morpheus = new Morpheus({
        vocabularyPath: './data/vocabularies/cvl_v1.0.json',
      });
      expect(morpheus).toBeDefined();
    });

    it('should accept custom knowledge base path', () => {
      const morpheus = new Morpheus({
        knowledgeBasePath: './data/learned_patterns.json',
      });
      expect(morpheus).toBeDefined();
    });

    it('should accept Claude API configuration', () => {
      const morpheus = new Morpheus({
        claudeApiEndpoint: 'http://localhost:20128/v1/messages',
        claudeApiKey: 'test-key',
        enableContinuousLearning: true,
      });
      expect(morpheus).toBeDefined();
    });
  });
});
