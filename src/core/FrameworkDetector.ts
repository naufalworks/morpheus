/**
 * FrameworkDetector - Detects JavaScript frameworks and UI libraries
 *
 * Supports: React, Vue, Angular, Svelte, Solid, Preact
 * UI Libraries: Bootstrap, Tailwind, Material-UI, Ant Design, Chakra UI
 */

import type { Framework } from '../types/SceneGraph';

export interface FrameworkDetectionResult {
  framework?: Framework;
  uiLibrary?: string;
  confidence: number;
}

export class FrameworkDetector {
  /**
   * Detect framework from element
   */
  detect(element: Element): FrameworkDetectionResult {
    const frameworks = [
      this.detectReact(element),
      this.detectVue(element),
      this.detectAngular(element),
      this.detectSvelte(element),
      this.detectSolid(element),
      this.detectPreact(element)
    ].filter(f => f !== null) as FrameworkDetectionResult[];

    // Return highest confidence detection
    if (frameworks.length > 0) {
      frameworks.sort((a, b) => b.confidence - a.confidence);
      return frameworks[0];
    }

    // Check UI libraries
    const uiLibrary = this.detectUILibrary(element);
    if (uiLibrary) {
      return {
        uiLibrary,
        confidence: 0.7
      };
    }

    return { confidence: 0 };
  }

  /**
   * Detect React
   */
  private detectReact(element: Element): FrameworkDetectionResult | null {
    // Check for React fiber
    const reactKey = Object.keys(element).find(key =>
      key.startsWith('__react') || key.startsWith('_react')
    );

    if (reactKey) {
      const fiber = (element as any)[reactKey];
      const componentName = this.getReactComponentName(fiber);
      const version = this.getReactVersion();

      return {
        framework: {
          name: 'react',
          component: componentName,
          version
        },
        confidence: 0.95
      };
    }

    // Check for React root
    if (element.hasAttribute('data-reactroot') || element.hasAttribute('data-reactid')) {
      return {
        framework: {
          name: 'react',
          version: this.getReactVersion()
        },
        confidence: 0.8
      };
    }

    return null;
  }

  /**
   * Detect Vue
   */
  private detectVue(element: Element): FrameworkDetectionResult | null {
    // Check for Vue instance
    const vueKey = Object.keys(element).find(key => key.startsWith('__vue'));
    if (vueKey) {
      return {
        framework: {
          name: 'vue',
          version: this.getVueVersion()
        },
        confidence: 0.95
      };
    }

    // Check for Vue 3 data attributes
    if (element.hasAttribute('data-v-')) {
      const dataV = Array.from(element.attributes).find(attr => attr.name.startsWith('data-v-'));
      return {
        framework: {
          name: 'vue',
          component: dataV?.name,
          version: this.getVueVersion()
        },
        confidence: 0.9
      };
    }

    // Check for Vue directives
    const vueDirectives = ['v-if', 'v-for', 'v-show', 'v-bind', 'v-on', 'v-model'];
    const hasDirective = Array.from(element.attributes).some(attr =>
      vueDirectives.some(dir => attr.name.startsWith(dir))
    );

    if (hasDirective) {
      return {
        framework: {
          name: 'vue',
          version: this.getVueVersion()
        },
        confidence: 0.85
      };
    }

    return null;
  }

  /**
   * Detect Angular
   */
  private detectAngular(element: Element): FrameworkDetectionResult | null {
    // Check for Angular attributes
    const ngAttributes = Array.from(element.attributes).filter(attr =>
      attr.name.startsWith('ng-') || attr.name.startsWith('_ng') || attr.name.startsWith('data-ng-')
    );

    if (ngAttributes.length > 0) {
      return {
        framework: {
          name: 'angular',
          component: ngAttributes[0]?.value,
          version: this.getAngularVersion()
        },
        confidence: 0.9
      };
    }

    // Check for Angular class markers
    const classes = Array.from(element.classList);
    if (classes.some(cls => cls.startsWith('ng-'))) {
      return {
        framework: {
          name: 'angular',
          version: this.getAngularVersion()
        },
        confidence: 0.8
      };
    }

    return null;
  }

  /**
   * Detect Svelte
   */
  private detectSvelte(element: Element): FrameworkDetectionResult | null {
    // Check for Svelte class markers
    const classes = Array.from(element.classList);
    if (classes.some(cls => cls.startsWith('svelte-'))) {
      return {
        framework: {
          name: 'svelte',
          version: this.getSvelteVersion()
        },
        confidence: 0.85
      };
    }

    return null;
  }

  /**
   * Detect Solid
   */
  private detectSolid(element: Element): FrameworkDetectionResult | null {
    // Check for Solid markers
    if (element.hasAttribute('data-solid')) {
      return {
        framework: {
          name: 'solid',
          version: this.getSolidVersion()
        },
        confidence: 0.85
      };
    }

    return null;
  }

  /**
   * Detect Preact
   */
  private detectPreact(element: Element): FrameworkDetectionResult | null {
    // Check for Preact markers
    const preactKey = Object.keys(element).find(key => key.startsWith('__preact'));
    if (preactKey) {
      return {
        framework: {
          name: 'preact',
          version: this.getPreactVersion()
        },
        confidence: 0.9
      };
    }

    return null;
  }

  /**
   * Detect UI Library
   */
  private detectUILibrary(element: Element): string | undefined {
    const classes = Array.from(element.classList).join(' ');

    // Bootstrap
    if (classes.includes('btn') && (classes.includes('btn-primary') || classes.includes('btn-secondary'))) {
      return 'bootstrap';
    }

    // Tailwind (multiple utility classes)
    const tailwindPatterns = ['flex', 'items-center', 'justify-center', 'px-', 'py-', 'rounded-', 'bg-'];
    const tailwindMatches = tailwindPatterns.filter(pattern => classes.includes(pattern));
    if (tailwindMatches.length >= 3) {
      return 'tailwind';
    }

    // Material-UI
    if (classes.includes('MuiButton') || classes.includes('Mui')) {
      return 'material-ui';
    }

    // Ant Design
    if (classes.includes('ant-btn') || classes.includes('ant-')) {
      return 'ant-design';
    }

    // Chakra UI
    if (classes.includes('chakra-button') || classes.includes('chakra-')) {
      return 'chakra-ui';
    }

    // Semantic UI
    if (classes.includes('ui') && (classes.includes('button') || classes.includes('primary'))) {
      return 'semantic-ui';
    }

    return undefined;
  }

  /**
   * Get React component name from fiber
   */
  private getReactComponentName(fiber: any): string | undefined {
    if (!fiber) return undefined;

    // Try different fiber properties
    if (fiber.type?.name) return fiber.type.name;
    if (fiber.type?.displayName) return fiber.type.displayName;
    if (fiber.elementType?.name) return fiber.elementType.name;
    if (fiber.elementType?.displayName) return fiber.elementType.displayName;

    // For function components
    if (typeof fiber.type === 'function') {
      return fiber.type.name || 'Anonymous';
    }

    return undefined;
  }

  /**
   * Get React version
   */
  private getReactVersion(): string | undefined {
    try {
      const react = (window as any).React;
      if (react?.version) return react.version;

      // Try to get from React DevTools
      const reactDevTools = (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__;
      if (reactDevTools?.renderers) {
        const renderer = Array.from(reactDevTools.renderers.values())[0] as any;
        if (renderer?.version) return renderer.version;
      }
    } catch (e) {
      // Ignore
    }
    return undefined;
  }

  /**
   * Get Vue version
   */
  private getVueVersion(): string | undefined {
    try {
      // Vue 3
      const vue3 = (window as any).__VUE__;
      if (vue3?.version) return vue3.version;

      // Vue 2
      const vue2 = (window as any).Vue;
      if (vue2?.version) return vue2.version;
    } catch (e) {
      // Ignore
    }
    return undefined;
  }

  /**
   * Get Angular version
   */
  private getAngularVersion(): string | undefined {
    try {
      const ng = (window as any).ng;
      if (ng?.version?.full) return ng.version.full;

      const getAllAngularRootElements = (window as any).getAllAngularRootElements;
      if (getAllAngularRootElements) {
        return 'detected'; // Angular is present but version unknown
      }
    } catch (e) {
      // Ignore
    }
    return undefined;
  }

  /**
   * Get Svelte version
   */
  private getSvelteVersion(): string | undefined {
    try {
      const svelte = (window as any).__SVELTE__;
      if (svelte?.version) return svelte.version;
    } catch (e) {
      // Ignore
    }
    return undefined;
  }

  /**
   * Get Solid version
   */
  private getSolidVersion(): string | undefined {
    try {
      const solid = (window as any).__SOLID__;
      if (solid?.version) return solid.version;
    } catch (e) {
      // Ignore
    }
    return undefined;
  }

  /**
   * Get Preact version
   */
  private getPreactVersion(): string | undefined {
    try {
      const preact = (window as any).preact;
      if (preact?.version) return preact.version;
    } catch (e) {
      // Ignore
    }
    return undefined;
  }

  /**
   * Detect framework from entire page (global detection)
   */
  detectGlobal(): FrameworkDetectionResult {
    // Check window object for framework globals
    const win = window as any;

    if (win.React) {
      return {
        framework: { name: 'react', version: this.getReactVersion() },
        confidence: 1.0
      };
    }

    if (win.Vue || win.__VUE__) {
      return {
        framework: { name: 'vue', version: this.getVueVersion() },
        confidence: 1.0
      };
    }

    if (win.ng || win.getAllAngularRootElements) {
      return {
        framework: { name: 'angular', version: this.getAngularVersion() },
        confidence: 1.0
      };
    }

    if (win.__SVELTE__) {
      return {
        framework: { name: 'svelte', version: this.getSvelteVersion() },
        confidence: 1.0
      };
    }

    if (win.__SOLID__) {
      return {
        framework: { name: 'solid', version: this.getSolidVersion() },
        confidence: 1.0
      };
    }

    if (win.preact) {
      return {
        framework: { name: 'preact', version: this.getPreactVersion() },
        confidence: 1.0
      };
    }

    return { confidence: 0 };
  }
}
