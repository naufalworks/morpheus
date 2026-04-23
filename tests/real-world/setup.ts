/**
 * Real-World Test Environment Setup
 * Uses Playwright with real Chromium (no JSDOM, no mocks)
 */

import { chromium, Browser, Page, ElementHandle } from 'playwright';
import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import type { SceneGraph } from '../../src/types/SceneGraph';

export class RealWorldTestEnvironment {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private sceneGraphGenerator: SceneGraphGenerator;

  constructor() {
    this.sceneGraphGenerator = new SceneGraphGenerator();
  }

  async setup() {
    this.browser = await chromium.launch({
      headless: true,
      args: ['--disable-blink-features=AutomationControlled']
    });

    this.page = await this.browser.newPage();
    await this.page.setViewportSize({ width: 1920, height: 1080 });
  }

  async goto(url: string) {
    if (!this.page) throw new Error('Page not initialized');
    await this.page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.waitForTimeout(1000); // Extra wait for dynamic content
  }

  async getElement(selector: string): Promise<ElementHandle | null> {
    if (!this.page) throw new Error('Page not initialized');
    return await this.page.$(selector);
  }

  async extractSceneGraph(selector: string): Promise<SceneGraph> {
    if (!this.page) throw new Error('Page not initialized');

    // Extract scene graph in browser context (real DOM, real CSS)
    const sceneGraph = await this.page.evaluate((sel) => {
      const element = document.querySelector(sel);
      if (!element) throw new Error(`Element not found: ${sel}`);

      // Extract geometry
      const rect = element.getBoundingClientRect();
      const styles = window.getComputedStyle(element);

      return {
        geometry: {
          width: rect.width,
          height: rect.height,
          aspectRatio: rect.width / rect.height,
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
          text: element.textContent?.trim() || '',
          textLength: element.textContent?.trim().length || 0,
          fontSize: parseFloat(styles.fontSize),
          fontWeight: styles.fontWeight,
          hasIcon: element.querySelector('svg, i, .icon') !== null
        },
        structure: {
          tagName: element.tagName.toLowerCase(),
          classes: Array.from(element.classList),
          role: element.getAttribute('role') || undefined,
          parent: element.parentElement?.tagName.toLowerCase() || undefined,
          siblings: element.parentElement?.children.length || 0,
          depth: 0, // Will calculate if needed
          id: element.id || undefined,
          attributes: {
            type: element.getAttribute('type') || undefined,
            disabled: element.hasAttribute('disabled'),
            href: element.getAttribute('href') || undefined
          }
        },
        behavior: {
          clickable: styles.cursor === 'pointer' || element.tagName === 'BUTTON' || element.tagName === 'A',
          hoverable: true,
          focusable: (element as HTMLElement).tabIndex >= 0,
          eventListeners: [],
          disabled: element.hasAttribute('disabled')
        }
      };
    }, selector);

    return sceneGraph as SceneGraph;
  }

  async takeScreenshot(path: string) {
    if (!this.page) throw new Error('Page not initialized');
    await this.page.screenshot({ path, fullPage: false });
  }

  async cleanup() {
    if (this.page) await this.page.close();
    if (this.browser) await this.browser.close();
  }

  getPage(): Page {
    if (!this.page) throw new Error('Page not initialized');
    return this.page;
  }
}
