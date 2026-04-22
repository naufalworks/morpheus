/**
 * MORPHEUS Real-World Testing Script
 *
 * Tests MORPHEUS on 20+ real websites to validate:
 * - Scene graph generation from real DOM
 * - CVL encoding accuracy
 * - Classification performance
 * - Continuous learning effectiveness
 * - KB hit rate and latency
 *
 * Usage: npm install playwright && ts-node test-real-world.ts
 */

import { chromium, Browser, Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';
import { SceneGraphGenerator } from './src/core/SceneGraphGenerator';
import { CVLEncoder } from './src/core/CVLEncoder';
import { ContinuousLearner } from './src/learning/ContinuousLearner';
import type { SceneGraph } from './src/types/SceneGraph';

// Test website categories
const TEST_SITES = {
  ecommerce: [
    { url: 'https://www.amazon.com', name: 'Amazon' },
    { url: 'https://www.ebay.com', name: 'eBay' },
    { url: 'https://www.etsy.com', name: 'Etsy' },
  ],
  social: [
    { url: 'https://github.com', name: 'GitHub' },
    { url: 'https://twitter.com', name: 'Twitter' },
    { url: 'https://www.linkedin.com', name: 'LinkedIn' },
  ],
  saas: [
    { url: 'https://www.notion.so', name: 'Notion' },
    { url: 'https://www.figma.com', name: 'Figma' },
    { url: 'https://vercel.com', name: 'Vercel' },
    { url: 'https://www.stripe.com', name: 'Stripe' },
  ],
  news: [
    { url: 'https://techcrunch.com', name: 'TechCrunch' },
    { url: 'https://news.ycombinator.com', name: 'Hacker News' },
    { url: 'https://www.theverge.com', name: 'The Verge' },
  ],
  auth: [
    { url: 'https://accounts.google.com', name: 'Google Login' },
    { url: 'https://login.live.com', name: 'Microsoft Login' },
    { url: 'https://www.facebook.com/login', name: 'Facebook Login' },
  ],
  productivity: [
    { url: 'https://www.google.com', name: 'Google' },
    { url: 'https://www.dropbox.com', name: 'Dropbox' },
    { url: 'https://slack.com', name: 'Slack' },
  ],
  developer: [
    { url: 'https://stackoverflow.com', name: 'Stack Overflow' },
    { url: 'https://www.npmjs.com', name: 'npm' },
  ]
};

interface ElementResult {
  selector: string;
  tagName: string;
  text: string;
  cvl: string;
  label: string;
  confidence: number;
  source: 'knowledge_base' | 'claude_teacher';
  learned: boolean;
  latency: number;
  cost?: number;
  error?: string;
}

interface SiteResult {
  url: string;
  name: string;
  category: string;
  timestamp: string;
  elementsFound: number;
  elementsTested: number;
  elementsClassified: number;
  elementsFailed: number;
  avgLatency: number;
  kbHits: number;
  claudeCalls: number;
  patternsLearned: number;
  totalCost: number;
  elements: ElementResult[];
  error?: string;
}

interface TestResults {
  timestamp: string;
  totalSites: number;
  sitesSuccessful: number;
  sitesFailed: number;
  totalElements: number;
  totalClassifications: number;
  totalKbHits: number;
  totalClaudeCalls: number;
  totalPatternsLearned: number;
  totalCost: number;
  avgLatency: number;
  kbHitRate: number;
  sites: SiteResult[];
  summary: {
    byCategory: Record<string, {
      sites: number;
      elements: number;
      kbHitRate: number;
      avgLatency: number;
    }>;
  };
}

class RealWorldTester {
  private browser: Browser | null = null;
  private sceneGraphGen: SceneGraphGenerator;
  private cvlEncoder: CVLEncoder;
  private learner: ContinuousLearner;
  private results: TestResults;

  constructor() {
    this.sceneGraphGen = new SceneGraphGenerator();
    this.cvlEncoder = new CVLEncoder();
    this.learner = new ContinuousLearner({
      autoLearn: true,
      minConfidenceToLearn: 0.80
    });

    this.results = {
      timestamp: new Date().toISOString(),
      totalSites: 0,
      sitesSuccessful: 0,
      sitesFailed: 0,
      totalElements: 0,
      totalClassifications: 0,
      totalKbHits: 0,
      totalClaudeCalls: 0,
      totalPatternsLearned: 0,
      totalCost: 0,
      avgLatency: 0,
      kbHitRate: 0,
      sites: [],
      summary: {
        byCategory: {}
      }
    };
  }

  async init() {
    console.log('🚀 Initializing MORPHEUS Real-World Tester...\n');
    this.browser = await chromium.launch({ headless: true });
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async testAllSites() {
    console.log('📊 Testing MORPHEUS on 20+ real websites\n');
    console.log('=' .repeat(80));

    for (const [category, sites] of Object.entries(TEST_SITES)) {
      console.log(`\n📁 Category: ${category.toUpperCase()}`);
      console.log('-'.repeat(80));

      for (const site of sites) {
        await this.testSite(site.url, site.name, category);
      }
    }

    this.calculateFinalMetrics();
    await this.saveResults();
    this.printSummary();
  }

  async testSite(url: string, name: string, category: string) {
    const siteResult: SiteResult = {
      url,
      name,
      category,
      timestamp: new Date().toISOString(),
      elementsFound: 0,
      elementsTested: 0,
      elementsClassified: 0,
      elementsFailed: 0,
      avgLatency: 0,
      kbHits: 0,
      claudeCalls: 0,
      patternsLearned: 0,
      totalCost: 0,
      elements: []
    };

    this.results.totalSites++;

    try {
      console.log(`\n  🌐 Testing: ${name} (${url})`);

      const page = await this.browser!.newPage();

      // Set timeout and wait for page load
      page.setDefaultTimeout(30000);
      await page.goto(url, { waitUntil: 'domcontentloaded' });

      // Wait a bit for dynamic content
      await page.waitForTimeout(2000);

      // Find interactive elements
      const elements = await page.$$('button, a, input, [role="button"], [onclick]');
      siteResult.elementsFound = elements.length;

      console.log(`     Found ${elements.length} interactive elements`);

      // Test up to 20 elements per site (to keep test time reasonable)
      const elementsToTest = elements.slice(0, 20);
      siteResult.elementsTested = elementsToTest.length;

      let totalLatency = 0;

      for (let i = 0; i < elementsToTest.length; i++) {
        const element = elementsToTest[i];

        try {
          // Show progress
          process.stdout.write(`\r     Progress: ${i + 1}/${elementsToTest.length} elements`);

          const result = await this.testElement(page, element, i);

          if (result) {
            siteResult.elements.push(result);
            siteResult.elementsClassified++;
            totalLatency += result.latency;

            if (result.source === 'knowledge_base') {
              siteResult.kbHits++;
            } else {
              siteResult.claudeCalls++;
            }

            if (result.learned) {
              siteResult.patternsLearned++;
            }

            if (result.cost) {
              siteResult.totalCost += result.cost;
            }
          }
        } catch (error) {
          siteResult.elementsFailed++;
          siteResult.elements.push({
            selector: `element-${i}`,
            tagName: 'unknown',
            text: '',
            cvl: '',
            label: '',
            confidence: 0,
            source: 'knowledge_base',
            learned: false,
            latency: 0,
            error: error instanceof Error ? error.message : String(error)
          });
        }
      }

      console.log(''); // New line after progress

      siteResult.avgLatency = siteResult.elementsClassified > 0
        ? totalLatency / siteResult.elementsClassified
        : 0;

      await page.close();

      this.results.sitesSuccessful++;
      console.log(`     ✅ Classified: ${siteResult.elementsClassified}, KB hits: ${siteResult.kbHits}, Claude: ${siteResult.claudeCalls}, Learned: ${siteResult.patternsLearned}`);

    } catch (error) {
      this.results.sitesFailed++;
      siteResult.error = error instanceof Error ? error.message : String(error);
      console.log(`     ❌ Failed: ${siteResult.error}`);
    }

    this.results.sites.push(siteResult);
  }

  async testElement(page: Page, element: any, index: number): Promise<ElementResult | null> {
    try {
      // Get element properties
      const tagName = await element.evaluate((el: Element) => el.tagName.toLowerCase());
      const text = await element.evaluate((el: Element) => {
        if (el.tagName.toLowerCase() === 'input') {
          return (el as HTMLInputElement).placeholder || (el as HTMLInputElement).value || '';
        }
        return el.textContent?.trim() || '';
      });

      // Generate scene graph in browser context
      const sceneGraphData = await element.evaluate((el: Element) => {
        const rect = el.getBoundingClientRect();
        const styles = window.getComputedStyle(el);

        return {
          geometry: {
            width: rect.width,
            height: rect.height,
            aspectRatio: rect.height > 0 ? rect.width / rect.height : 0,
            borderRadius: parseFloat(styles.borderRadius) || 0,
            x: rect.x,
            y: rect.y
          },
          appearance: {
            backgroundColor: styles.backgroundColor,
            color: styles.color,
            border: styles.border,
            boxShadow: styles.boxShadow,
            opacity: parseFloat(styles.opacity)
          },
          content: {
            text: el.textContent?.trim() || '',
            textLength: (el.textContent?.trim() || '').length,
            fontSize: parseFloat(styles.fontSize),
            fontWeight: styles.fontWeight,
            hasIcon: !!el.querySelector('svg, i'),
            placeholder: (el as HTMLInputElement).placeholder
          },
          structure: {
            tagName: el.tagName.toLowerCase(),
            classes: Array.from(el.classList),
            role: el.getAttribute('role') || undefined,
            ariaLabel: el.getAttribute('aria-label') || undefined,
            parent: el.parentElement?.tagName.toLowerCase() || '',
            siblings: el.parentElement?.children.length || 0,
            id: el.id || undefined
          },
          behavior: {
            clickable: styles.cursor === 'pointer' || el.tagName.toLowerCase() === 'a' || el.tagName.toLowerCase() === 'button',
            hoverable: styles.cursor === 'pointer',
            focusable: (el as HTMLElement).tabIndex >= 0 || ['input', 'button', 'a', 'textarea', 'select'].includes(el.tagName.toLowerCase()),
            eventListeners: [],
            disabled: (el as any).disabled || el.getAttribute('aria-disabled') === 'true'
          }
        };
      });

      const sceneGraph = sceneGraphData as SceneGraph;

      // Encode to CVL
      const cvlSequence = this.cvlEncoder.encode(sceneGraph);
      const cvl = cvlSequence.raw;

      // Classify with continuous learner
      const result = await this.learner.classify(sceneGraph, cvl);

      return {
        selector: `element-${index}`,
        tagName,
        text: text.substring(0, 50), // Truncate long text
        cvl: cvl,
        label: result.label,
        confidence: result.confidence,
        source: result.source,
        learned: result.learned || false,
        latency: result.latency,
        cost: result.cost
      };

    } catch (error) {
      return null;
    }
  }

  calculateFinalMetrics() {
    // Calculate totals
    this.results.totalElements = this.results.sites.reduce((sum, site) => sum + site.elementsFound, 0);
    this.results.totalClassifications = this.results.sites.reduce((sum, site) => sum + site.elementsClassified, 0);
    this.results.totalKbHits = this.results.sites.reduce((sum, site) => sum + site.kbHits, 0);
    this.results.totalClaudeCalls = this.results.sites.reduce((sum, site) => sum + site.claudeCalls, 0);
    this.results.totalPatternsLearned = this.results.sites.reduce((sum, site) => sum + site.patternsLearned, 0);
    this.results.totalCost = this.results.sites.reduce((sum, site) => sum + site.totalCost, 0);

    const totalLatency = this.results.sites.reduce((sum, site) => sum + (site.avgLatency * site.elementsClassified), 0);
    this.results.avgLatency = this.results.totalClassifications > 0
      ? totalLatency / this.results.totalClassifications
      : 0;

    this.results.kbHitRate = this.results.totalClassifications > 0
      ? this.results.totalKbHits / this.results.totalClassifications
      : 0;

    // Calculate by category
    for (const site of this.results.sites) {
      if (!this.results.summary.byCategory[site.category]) {
        this.results.summary.byCategory[site.category] = {
          sites: 0,
          elements: 0,
          kbHitRate: 0,
          avgLatency: 0
        };
      }

      const cat = this.results.summary.byCategory[site.category];
      cat.sites++;
      cat.elements += site.elementsClassified;
    }

    // Calculate category averages
    for (const [category, data] of Object.entries(this.results.summary.byCategory)) {
      const categorySites = this.results.sites.filter(s => s.category === category);
      const totalKbHits = categorySites.reduce((sum, s) => sum + s.kbHits, 0);
      const totalClassifications = categorySites.reduce((sum, s) => sum + s.elementsClassified, 0);
      const totalLatency = categorySites.reduce((sum, s) => sum + (s.avgLatency * s.elementsClassified), 0);

      data.kbHitRate = totalClassifications > 0 ? totalKbHits / totalClassifications : 0;
      data.avgLatency = totalClassifications > 0 ? totalLatency / totalClassifications : 0;
    }
  }

  async saveResults() {
    const resultsDir = path.join(__dirname, 'test-results');
    if (!fs.existsSync(resultsDir)) {
      fs.mkdirSync(resultsDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = path.join(resultsDir, `real-world-${timestamp}.json`);

    fs.writeFileSync(filename, JSON.stringify(this.results, null, 2));
    console.log(`\n💾 Results saved to: ${filename}`);
  }

  printSummary() {
    console.log('\n' + '='.repeat(80));
    console.log('📊 MORPHEUS REAL-WORLD TEST SUMMARY');
    console.log('='.repeat(80));

    console.log('\n🌐 Sites:');
    console.log(`   Total: ${this.results.totalSites}`);
    console.log(`   Successful: ${this.results.sitesSuccessful}`);
    console.log(`   Failed: ${this.results.sitesFailed}`);

    console.log('\n🎯 Elements:');
    console.log(`   Found: ${this.results.totalElements}`);
    console.log(`   Classified: ${this.results.totalClassifications}`);

    console.log('\n⚡ Performance:');
    console.log(`   KB Hit Rate: ${(this.results.kbHitRate * 100).toFixed(1)}%`);
    console.log(`   KB Hits: ${this.results.totalKbHits}`);
    console.log(`   Claude Calls: ${this.results.totalClaudeCalls}`);
    console.log(`   Avg Latency: ${this.results.avgLatency.toFixed(2)}ms`);

    console.log('\n📚 Learning:');
    console.log(`   Patterns Learned: ${this.results.totalPatternsLearned}`);
    console.log(`   Total Cost: $${this.results.totalCost.toFixed(4)}`);

    console.log('\n📁 By Category:');
    for (const [category, data] of Object.entries(this.results.summary.byCategory)) {
      console.log(`   ${category}:`);
      console.log(`     Sites: ${data.sites}, Elements: ${data.elements}`);
      console.log(`     KB Hit Rate: ${(data.kbHitRate * 100).toFixed(1)}%, Avg Latency: ${data.avgLatency.toFixed(2)}ms`);
    }

    console.log('\n✅ Manual Accuracy Validation:');
    console.log('   To validate accuracy, review the saved JSON file and check:');
    console.log('   1. Are button elements labeled as "button"?');
    console.log('   2. Are login buttons labeled as "login_button"?');
    console.log('   3. Are search inputs labeled as "search_input"?');
    console.log('   4. Are navigation links labeled correctly?');
    console.log('   5. Calculate: (correct_labels / total_classifications) * 100');

    console.log('\n' + '='.repeat(80));
  }
}

// Main execution
async function main() {
  const tester = new RealWorldTester();

  try {
    await tester.init();
    await tester.testAllSites();
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  } finally {
    await tester.cleanup();
  }
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}

export { RealWorldTester, TEST_SITES };
