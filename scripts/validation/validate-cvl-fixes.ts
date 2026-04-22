/**
 * Validation Script - Measure CVL Encoding Improvements
 *
 * Tests the improved context and text token detection on training data
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import { CVLEncoder } from '../src/core/CVLEncoder';
import { SceneGraphGenerator } from '../src/core/SceneGraphGenerator';

interface TrainingSample {
  label: string;
  html: string;
  url: string;
  selector: string;
}

interface ValidationResults {
  totalSamples: number;
  footerLinks: number;
  footerLinksWithXFTR: number;
  xFTRDetectionRate: number;
  loginWithTLOG: number;
  loginTotal: number;
  tLOGDetectionRate: number;
  signupWithTSIG: number;
  signupTotal: number;
  tSIGDetectionRate: number;
  contextTokenUsage: Record<string, number>;
  textTokenUsage: Record<string, number>;
}

function loadTrainingData(limit: number = 100): TrainingSample[] {
  const trainPath = join(__dirname, '../../data/training_samples.jsonl');

  try {
    const content = readFileSync(trainPath, 'utf-8');
    const lines = content.trim().split('\n').slice(0, limit);
    return lines.map(line => JSON.parse(line));
  } catch (error) {
    console.error('Could not load training data:', error);
    return [];
  }
}

function isFooterElement(sample: TrainingSample): boolean {
  const html = sample.html.toLowerCase();
  const url = sample.url.toLowerCase();

  return html.includes('footer') ||
         url.includes('#footer') ||
         html.includes('class="footer') ||
         html.includes('id="footer');
}

function validateCVLEncoding(): ValidationResults {
  const encoder = new CVLEncoder();
  const samples = loadTrainingData(200);

  const results: ValidationResults = {
    totalSamples: samples.length,
    footerLinks: 0,
    footerLinksWithXFTR: 0,
    xFTRDetectionRate: 0,
    loginWithTLOG: 0,
    loginTotal: 0,
    tLOGDetectionRate: 0,
    signupWithTSIG: 0,
    signupTotal: 0,
    tSIGDetectionRate: 0,
    contextTokenUsage: {},
    textTokenUsage: {}
  };

  for (const sample of samples) {
    // Create mock scene graph from sample
    const sceneGraph = createMockSceneGraph(sample);
    const context = { url: sample.url };

    // Encode
    const cvl = encoder.encode(sceneGraph, context);

    // Track context tokens
    for (const token of cvl.tokens) {
      if (token.startsWith('X.')) {
        results.contextTokenUsage[token] = (results.contextTokenUsage[token] || 0) + 1;
      }
      if (token.startsWith('T.')) {
        results.textTokenUsage[token] = (results.textTokenUsage[token] || 0) + 1;
      }
    }

    // Check footer detection
    if (isFooterElement(sample)) {
      results.footerLinks++;
      if (cvl.tokens.includes('X.FTR')) {
        results.footerLinksWithXFTR++;
      }
    }

    // Check login detection
    if (sample.label === 'login') {
      results.loginTotal++;
      if (cvl.tokens.includes('T.LOG')) {
        results.loginWithTLOG++;
      }
    }

    // Check signup detection
    if (sample.label === 'signup') {
      results.signupTotal++;
      if (cvl.tokens.includes('T.SIG')) {
        results.signupWithTSIG++;
      }
    }
  }

  // Calculate rates
  results.xFTRDetectionRate = results.footerLinks > 0
    ? (results.footerLinksWithXFTR / results.footerLinks) * 100
    : 0;

  results.tLOGDetectionRate = results.loginTotal > 0
    ? (results.loginWithTLOG / results.loginTotal) * 100
    : 0;

  results.tSIGDetectionRate = results.signupTotal > 0
    ? (results.signupWithTSIG / results.signupTotal) * 100
    : 0;

  return results;
}

function createMockSceneGraph(sample: TrainingSample): any {
  const html = sample.html.toLowerCase();
  const text = extractText(html);

  // Extract classes
  const classMatch = html.match(/class="([^"]+)"/);
  const classes = classMatch ? classMatch[1].split(' ') : [];

  // Extract id
  const idMatch = html.match(/id="([^"]+)"/);
  const id = idMatch ? idMatch[1] : undefined;

  // Extract parent
  const parent = extractParent(html);

  // Extract tag
  const tagMatch = html.match(/<(\w+)/);
  const tag = tagMatch ? tagMatch[1] : 'a';

  return {
    geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
    appearance: {
      backgroundColor: sample.label === 'signup' ? '#007bff' : 'transparent',
      color: '#000',
      border: 'none',
      boxShadow: 'none',
      opacity: 1
    },
    content: {
      text,
      textLength: text.length,
      fontSize: 14,
      fontWeight: '400',
      hasIcon: false
    },
    structure: {
      tagName: tag,
      classes,
      parent,
      siblings: 3,
      depth: 8,
      id,
      role: html.includes('role="navigation"') ? 'navigation' : undefined
    },
    behavior: {
      clickable: true,
      hoverable: true,
      focusable: true,
      eventListeners: [],
      disabled: false
    }
  };
}

function extractText(html: string): string {
  // Remove tags
  const text = html.replace(/<[^>]+>/g, '');
  return text.trim();
}

function extractParent(html: string): string {
  if (html.includes('footer')) return 'footer';
  if (html.includes('header')) return 'header';
  if (html.includes('nav')) return 'nav';
  if (html.includes('form')) return 'form';
  return 'div';
}

function printResults(results: ValidationResults): void {
  console.log('\n=== CVL Encoding Validation Results ===\n');
  console.log(`Total Samples: ${results.totalSamples}`);
  console.log('');

  console.log('Context Token Detection:');
  console.log(`  Footer Links: ${results.footerLinks}`);
  console.log(`  X.FTR Detected: ${results.footerLinksWithXFTR} (${results.xFTRDetectionRate.toFixed(1)}%)`);
  console.log(`  Target: 80%+ | Status: ${results.xFTRDetectionRate >= 80 ? '✓ PASS' : '✗ FAIL'}`);
  console.log('');

  console.log('Text Token Detection:');
  console.log(`  Login Elements: ${results.loginTotal}`);
  console.log(`  T.LOG Detected: ${results.loginWithTLOG} (${results.tLOGDetectionRate.toFixed(1)}%)`);
  console.log(`  Signup Elements: ${results.signupTotal}`);
  console.log(`  T.SIG Detected: ${results.signupWithTSIG} (${results.tSIGDetectionRate.toFixed(1)}%)`);
  console.log('');

  console.log('Context Token Usage (X.*):');
  const sortedContext = Object.entries(results.contextTokenUsage)
    .sort((a, b) => b[1] - a[1]);
  for (const [token, count] of sortedContext) {
    console.log(`  ${token}: ${count}`);
  }
  console.log('');

  console.log('Text Token Usage (T.*):');
  const sortedText = Object.entries(results.textTokenUsage)
    .sort((a, b) => b[1] - a[1]);
  for (const [token, count] of sortedText) {
    console.log(`  ${token}: ${count}`);
  }
  console.log('');

  // Overall assessment
  const passed = results.xFTRDetectionRate >= 80;
  console.log(`Overall: ${passed ? '✓ VALIDATION PASSED' : '✗ VALIDATION FAILED'}`);
  console.log('');
}

// Run validation
console.log('Running CVL encoding validation...');
const results = validateCVLEncoding();
printResults(results);
