/**
 * CVL (Custom Visual Language) types for MORPHEUS
 * Compact token-based representation of UI elements
 */

export interface CVLToken {
  category: CVLCategory;
  code: string;
  label: string;
  description: string;
}

export type CVLCategory = 'E' | 'C' | 'S' | 'Z' | 'A' | 'X' | 'T' | 'F';

export interface CVLSequence {
  tokens: string[];
  raw: string;
  categories: CVLCategory[];
}

export interface CVLVocabulary {
  version: string;
  description: string;
  created: string;
  categories: {
    [key in CVLCategory]: CategoryDefinition;
  };
  label_mappings: {
    [label: string]: LabelMapping;
  };
  encoding_rules: EncodingRules;
  statistics: Statistics;
}

export interface CategoryDefinition {
  name: string;
  description: string;
  tokens: {
    [tokenCode: string]: TokenDefinition;
  };
}

export interface TokenDefinition {
  label: string;
  description: string;
  frequency: 'very-high' | 'high' | 'medium' | 'low';
  tags?: string[];
  keywords?: string[];
  class_patterns?: string[];
  css_pattern?: string;
  hex_range?: string[];
  size_range?: [number, number];
  parent_tags?: string[];
}

export interface LabelMapping {
  primary_tokens: string[];
  common_patterns: string[];
}

export interface EncodingRules {
  order: CVLCategory[];
  separator: string;
  max_tokens: number;
  required_categories: CVLCategory[];
  optional_categories: CVLCategory[];
}

export interface Statistics {
  training_samples: number;
  label_distribution: { [label: string]: number };
  tag_distribution: { [tag: string]: number };
  top_domains: string[];
}

export interface CVLEncoderOptions {
  vocabularyPath?: string;
  maxTokens?: number;
  includeOptional?: boolean;
}
