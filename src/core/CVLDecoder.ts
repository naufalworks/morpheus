/**
 * CVLDecoder - Converts CVL token sequences back to human-readable descriptions
 *
 * Used for:
 * - Debugging and visualization
 * - Understanding what tokens represent
 * - Validating encoder output
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import type { CVLVocabulary, CVLSequence, CVLEncoderOptions } from '../types/CVL';

export class CVLDecoder {
  private vocabulary: CVLVocabulary;

  constructor(options: CVLEncoderOptions = {}) {
    const vocabPath = options.vocabularyPath || join(__dirname, '../../data/vocabularies/cvl_v1.0.json');
    this.vocabulary = JSON.parse(readFileSync(vocabPath, 'utf-8'));
  }

  /**
   * Decode CVL sequence to human-readable description
   */
  decode(cvlSequence: CVLSequence | string): string {
    const tokens = typeof cvlSequence === 'string'
      ? cvlSequence.split(' ')
      : cvlSequence.tokens;

    const descriptions: string[] = [];

    for (const token of tokens) {
      const description = this.decodeToken(token);
      if (description) {
        descriptions.push(description);
      }
    }

    return descriptions.join(', ');
  }

  /**
   * Decode single token
   */
  private decodeToken(token: string): string | null {
    const [category, code] = token.split('.');
    if (!category || !code) return null;

    const categoryDef = this.vocabulary.categories[category as keyof typeof this.vocabulary.categories];
    if (!categoryDef) return null;

    const fullToken = `${category}.${code}`;
    const tokenDef = categoryDef.tokens[fullToken];
    if (!tokenDef) return null;

    return tokenDef.description;
  }

  /**
   * Decode to structured format
   */
  decodeStructured(cvlSequence: CVLSequence | string): {
    element?: string;
    text?: string;
    color?: string;
    shape?: string;
    size?: string;
    actions: string[];
    context?: string;
    framework?: string;
  } {
    const tokens = typeof cvlSequence === 'string'
      ? cvlSequence.split(' ')
      : cvlSequence.tokens;

    const result: {
      element?: string;
      text?: string;
      color?: string;
      shape?: string;
      size?: string;
      actions: string[];
      context?: string;
      framework?: string;
    } = {
      actions: []
    };

    for (const token of tokens) {
      const [category] = token.split('.');
      const description = this.decodeToken(token);
      if (!description) continue;

      switch (category) {
        case 'E':
          result.element = description;
          break;
        case 'T':
          result.text = description;
          break;
        case 'C':
          result.color = description;
          break;
        case 'S':
          result.shape = description;
          break;
        case 'Z':
          result.size = description;
          break;
        case 'A':
          result.actions.push(description);
          break;
        case 'X':
          result.context = description;
          break;
        case 'F':
          result.framework = description;
          break;
      }
    }

    return result;
  }

  /**
   * Decode to natural language sentence
   */
  decodeToSentence(cvlSequence: CVLSequence | string): string {
    const structured = this.decodeStructured(cvlSequence);

    const parts: string[] = [];

    // Element type
    if (structured.element) {
      parts.push(`A ${structured.element}`);
    }

    // Text content
    if (structured.text) {
      parts.push(`with ${structured.text} text`);
    }

    // Color
    if (structured.color) {
      parts.push(`in ${structured.color} color`);
    }

    // Shape
    if (structured.shape) {
      parts.push(`with ${structured.shape} corners`);
    }

    // Size
    if (structured.size) {
      parts.push(`of ${structured.size} size`);
    }

    // Actions
    if (structured.actions.length > 0) {
      parts.push(`that is ${structured.actions.join(' and ')}`);
    }

    // Context
    if (structured.context) {
      parts.push(`located in ${structured.context}`);
    }

    // Framework
    if (structured.framework) {
      parts.push(`using ${structured.framework}`);
    }

    return parts.join(' ');
  }

  /**
   * Get token definition
   */
  getTokenDefinition(token: string): any {
    const [category, code] = token.split('.');
    if (!category || !code) return null;

    const categoryDef = this.vocabulary.categories[category as keyof typeof this.vocabulary.categories];
    if (!categoryDef) return null;

    const fullToken = `${category}.${code}`;
    return categoryDef.tokens[fullToken];
  }

  /**
   * Get all tokens in category
   */
  getTokensInCategory(category: string): string[] {
    const categoryDef = this.vocabulary.categories[category as keyof typeof this.vocabulary.categories];
    if (!categoryDef) return [];

    return Object.keys(categoryDef.tokens);
  }

  /**
   * Get vocabulary
   */
  getVocabulary(): CVLVocabulary {
    return this.vocabulary;
  }
}
