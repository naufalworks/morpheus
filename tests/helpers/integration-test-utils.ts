/**
 * Integration Test Utilities
 * Shared helpers for integration tests
 */

import { JSDOM } from 'jsdom';

let dom: JSDOM;

/**
 * Setup DOM environment for testing
 */
export function setupDOM(): void {
  dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost',
    pretendToBeVisual: true
  });

  (global as any).window = dom.window;
  (global as any).document = dom.window.document;
  (global as any).Element = dom.window.Element;
  (global as any).HTMLElement = dom.window.HTMLElement;
  (global as any).performance = {
    now: () => Date.now()
  };
}

/**
 * Cleanup DOM after tests
 */
export function cleanupDOM(): void {
  if (document && document.body) {
    document.body.innerHTML = '';
  }
}

/**
 * Element configuration interface
 */
export interface ElementConfig {
  tag: string;
  text?: string;
  classes?: string[];
  id?: string;
  role?: string;
  type?: string;
  placeholder?: string;
  href?: string;
  ariaLabel?: string;
  disabled?: boolean;
  children?: ElementConfig[];
  styles?: Record<string, string>;
}

/**
 * Create test element with configuration
 */
export function createTestElement(config: ElementConfig): Element {
  const element = document.createElement(config.tag);

  if (config.text) {
    element.textContent = config.text;
  }

  if (config.classes) {
    element.className = config.classes.join(' ');
  }

  if (config.id) {
    element.id = config.id;
  }

  if (config.role) {
    element.setAttribute('role', config.role);
  }

  if (config.type) {
    element.setAttribute('type', config.type);
  }

  if (config.placeholder) {
    element.setAttribute('placeholder', config.placeholder);
  }

  if (config.href) {
    element.setAttribute('href', config.href);
  }

  if (config.ariaLabel) {
    element.setAttribute('aria-label', config.ariaLabel);
  }

  if (config.disabled) {
    element.setAttribute('disabled', 'true');
  }

  if (config.styles) {
    Object.entries(config.styles).forEach(([key, value]) => {
      (element as HTMLElement).style[key as any] = value;
    });
  }

  if (config.children) {
    config.children.forEach(childConfig => {
      const child = createTestElement(childConfig);
      element.appendChild(child);
    });
  }

  document.body.appendChild(element);

  return element;
}

/**
 * Create element from training sample data
 */
export function createRealElement(sample: any): Element {
  const element = document.createElement(sample.tag || 'button');

  if (sample.text) {
    element.textContent = sample.text;
  }

  if (sample.classes) {
    element.className = Array.isArray(sample.classes)
      ? sample.classes.join(' ')
      : sample.classes;
  }

  if (sample.id) {
    element.id = sample.id;
  }

  if (sample.role) {
    element.setAttribute('role', sample.role);
  }

  if (sample.attributes) {
    Object.entries(sample.attributes).forEach(([key, value]) => {
      element.setAttribute(key, value as string);
    });
  }

  // Create parent structure if provided
  if (sample.parent) {
    const parent = document.createElement(sample.parent);
    document.body.appendChild(parent);
    parent.appendChild(element);
  } else {
    document.body.appendChild(element);
  }

  return element;
}

/**
 * Measure performance of a function
 */
export function measurePerformance(
  fn: () => void,
  iterations: number = 1000
): { avgTime: number; totalTime: number; minTime: number; maxTime: number } {
  const times: number[] = [];

  for (let i = 0; i < iterations; i++) {
    const startTime = performance.now();
    fn();
    const endTime = performance.now();
    times.push(endTime - startTime);
  }

  const totalTime = times.reduce((a, b) => a + b, 0);
  const avgTime = totalTime / iterations;
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);

  return { avgTime, totalTime, minTime, maxTime };
}

/**
 * Create footer element with children
 */
export function createFooterElement(children?: ElementConfig[]): Element {
  return createTestElement({
    tag: 'footer',
    classes: ['footer'],
    children: children || [
      { tag: 'button', text: 'Contact Us', classes: ['footer-btn'] }
    ]
  });
}

/**
 * Create header element with children
 */
export function createHeaderElement(children?: ElementConfig[]): Element {
  return createTestElement({
    tag: 'header',
    classes: ['header'],
    children: children || [
      { tag: 'button', text: 'Search', classes: ['search-btn'] }
    ]
  });
}

/**
 * Create navigation element with children
 */
export function createNavElement(children?: ElementConfig[]): Element {
  return createTestElement({
    tag: 'nav',
    classes: ['nav'],
    role: 'navigation',
    children: children || [
      { tag: 'a', text: 'Home', href: '/' },
      { tag: 'a', text: 'About', href: '/about' }
    ]
  });
}

/**
 * Create form element with children
 */
export function createFormElement(children?: ElementConfig[]): Element {
  return createTestElement({
    tag: 'form',
    children: children || [
      { tag: 'input', type: 'text', placeholder: 'Username' },
      { tag: 'input', type: 'password', placeholder: 'Password' },
      { tag: 'button', text: 'Submit', type: 'submit' }
    ]
  });
}

/**
 * Create modal element with children
 */
export function createModalElement(children?: ElementConfig[]): Element {
  return createTestElement({
    tag: 'div',
    classes: ['modal'],
    role: 'dialog',
    children: children || [
      { tag: 'button', text: 'Close', classes: ['close-btn'] }
    ]
  });
}

/**
 * Verify token quality
 */
export function verifyTokenQuality(cvl: { tokens: string[]; raw: string }): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  // Check token count (4-6 expected)
  if (cvl.tokens.length < 4) {
    issues.push(`Too few tokens: ${cvl.tokens.length} (expected 4-6)`);
  }
  if (cvl.tokens.length > 6) {
    issues.push(`Too many tokens: ${cvl.tokens.length} (expected 4-6)`);
  }

  // Check for element token (E.*)
  const hasElementToken = cvl.tokens.some(t => t.startsWith('E.'));
  if (!hasElementToken) {
    issues.push('Missing element token (E.*)');
  }

  // Check token format
  cvl.tokens.forEach(token => {
    if (!/^[A-Z]\.[A-Z]{2,3}$/.test(token)) {
      issues.push(`Invalid token format: ${token}`);
    }
  });

  return {
    valid: issues.length === 0,
    issues
  };
}

/**
 * Calculate statistics for token counts
 */
export function calculateTokenStats(tokenCounts: number[]): {
  avg: number;
  min: number;
  max: number;
  median: number;
  p95: number;
} {
  const sorted = [...tokenCounts].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);

  return {
    avg: sum / sorted.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    median: sorted[Math.floor(sorted.length / 2)],
    p95: sorted[Math.floor(sorted.length * 0.95)]
  };
}

/**
 * Generate test report
 */
export function generateTestReport(results: any[]): string {
  const contextUsage = results.filter(r => r.hasContext).length / results.length;
  const tokenCounts = results.map(r => r.tokenCount);
  const stats = calculateTokenStats(tokenCounts);

  return `
Test Report
===========
Total Samples: ${results.length}
Context Usage: ${(contextUsage * 100).toFixed(1)}%
Token Count Stats:
  - Average: ${stats.avg.toFixed(2)}
  - Min: ${stats.min}
  - Max: ${stats.max}
  - Median: ${stats.median}
  - P95: ${stats.p95}
  `.trim();
}
