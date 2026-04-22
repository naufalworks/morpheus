/**
 * SceneGraphGenerator - Extracts scene graphs from DOM elements
 *
 * NO SCREENSHOTS REQUIRED - extracts structured data directly from DOM
 *
 * Performance target: < 0.1ms per element
 */

import type { SceneGraph, Geometry, Appearance, Content, Structure, Behavior, Framework } from '../types/SceneGraph';

export class SceneGraphGenerator {
  /**
   * Generate scene graph from DOM element
   */
  generate(element: Element): SceneGraph {
    return {
      geometry: this.extractGeometry(element),
      appearance: this.extractAppearance(element),
      content: this.extractContent(element),
      structure: this.extractStructure(element),
      behavior: this.extractBehavior(element),
      framework: this.detectFramework(element)
    };
  }

  /**
   * Extract geometry information
   */
  private extractGeometry(element: Element): Geometry {
    const rect = element.getBoundingClientRect();
    const styles = window.getComputedStyle(element);

    const width = rect.width;
    const height = rect.height;
    const aspectRatio = height > 0 ? width / height : 0;
    const borderRadius = parseFloat(styles.borderRadius) || 0;

    return {
      width,
      height,
      aspectRatio,
      borderRadius,
      x: rect.x,
      y: rect.y
    };
  }

  /**
   * Extract appearance information
   */
  private extractAppearance(element: Element): Appearance {
    const styles = window.getComputedStyle(element);

    return {
      backgroundColor: styles.backgroundColor,
      color: styles.color,
      border: styles.border,
      boxShadow: styles.boxShadow,
      opacity: parseFloat(styles.opacity),
      backgroundImage: styles.backgroundImage !== 'none' ? styles.backgroundImage : undefined
    };
  }

  /**
   * Extract content information
   */
  private extractContent(element: Element): Content {
    const text = this.extractText(element);
    const styles = window.getComputedStyle(element);

    return {
      text,
      textLength: text.length,
      fontSize: parseFloat(styles.fontSize),
      fontWeight: styles.fontWeight,
      hasIcon: this.hasIcon(element),
      iconType: this.detectIconType(element),
      placeholder: (element as HTMLInputElement).placeholder || undefined
    };
  }

  /**
   * Extract structure information
   */
  private extractStructure(element: Element): Structure {
    const parentChain = this.walkUpDOMTree(element, 10);
    const containerType = this.detectContainerType(element, parentChain);
    const position = this.detectPosition(element);

    return {
      tagName: element.tagName.toLowerCase(),
      classes: Array.from(element.classList),
      role: element.getAttribute('role') || undefined,
      ariaLabel: element.getAttribute('aria-label') || undefined,
      parent: element.parentElement?.tagName.toLowerCase() || '',
      siblings: element.parentElement?.children.length || 0,
      depth: this.getElementDepth(element),
      id: element.id || undefined,
      parentChain,
      containerType,
      position
    };
  }

  /**
   * Walk up DOM tree to extract parent chain
   */
  private walkUpDOMTree(element: Element, maxLevels: number = 10): string[] {
    const chain: string[] = [];
    let current: Element | null = element.parentElement;
    let level = 0;

    while (current && level < maxLevels) {
      chain.push(current.tagName.toLowerCase());
      current = current.parentElement;
      level++;
    }

    return chain;
  }

  /**
   * Detect semantic container type
   */
  private detectContainerType(element: Element, parentChain: string[]): string | undefined {
    // Check element itself
    const tag = element.tagName.toLowerCase();
    if (['footer', 'header', 'nav', 'form', 'dialog'].includes(tag)) {
      return tag;
    }

    // Check role attribute on element
    const role = element.getAttribute('role');
    if (role === 'navigation') return 'nav';
    if (role === 'banner') return 'header';
    if (role === 'contentinfo') return 'footer';
    if (role === 'dialog') return 'modal';

    // Check parent chain for semantic containers
    for (const parentTag of parentChain) {
      if (['footer', 'header', 'nav', 'form', 'dialog'].includes(parentTag)) {
        return parentTag;
      }
    }

    // Check classes, IDs, and roles in parent chain
    let current: Element | null = element.parentElement;
    let level = 0;
    while (current && level < 10) {
      // Check role attribute on parent
      const parentRole = current.getAttribute('role');
      if (parentRole === 'navigation') return 'nav';
      if (parentRole === 'banner') return 'header';
      if (parentRole === 'contentinfo') return 'footer';
      if (parentRole === 'dialog') return 'modal';

      // Check classes and IDs
      const classes = Array.from(current.classList).join(' ').toLowerCase();
      const id = (current.id || '').toLowerCase();
      const combined = classes + ' ' + id;

      if (combined.includes('footer') || combined.includes('ftr')) return 'footer';
      if (combined.includes('header') || combined.includes('hdr')) return 'header';
      if (combined.includes('nav') || combined.includes('menu')) return 'nav';
      if (combined.includes('form')) return 'form';
      if (combined.includes('modal') || combined.includes('dialog')) return 'modal';

      current = current.parentElement;
      level++;
    }

    return undefined;
  }

  /**
   * Detect element position on page
   */
  private detectPosition(element: Element): { vertical?: string; zIndex?: number } {
    const rect = element.getBoundingClientRect();
    const styles = window.getComputedStyle(element);
    const zIndex = parseInt(styles.zIndex) || 0;

    // Detect vertical position
    const viewportHeight = window.innerHeight;
    const elementTop = rect.top;
    const elementBottom = rect.bottom;

    let vertical: string | undefined;
    if (elementTop < viewportHeight * 0.2) {
      vertical = 'top';
    } else if (elementBottom > viewportHeight * 0.8) {
      vertical = 'bottom';
    }

    return {
      vertical,
      zIndex: zIndex > 0 ? zIndex : undefined
    };
  }

  /**
   * Extract behavior information
   */
  private extractBehavior(element: Element): Behavior {
    const styles = window.getComputedStyle(element);
    const htmlElement = element as HTMLElement;

    return {
      clickable: styles.cursor === 'pointer' || element.tagName.toLowerCase() === 'a' || element.tagName.toLowerCase() === 'button',
      hoverable: this.hasHoverEffect(element),
      focusable: htmlElement.tabIndex >= 0 || ['input', 'button', 'a', 'textarea', 'select'].includes(element.tagName.toLowerCase()),
      eventListeners: this.getEventListeners(element),
      disabled: (htmlElement as any).disabled || element.getAttribute('aria-disabled') === 'true'
    };
  }

  /**
   * Detect framework
   */
  private detectFramework(element: Element): Framework | undefined {
    // React detection
    const reactKey = Object.keys(element).find(key =>
      key.startsWith('__react') || key.startsWith('_react')
    );
    if (reactKey) {
      return {
        name: 'react',
        component: this.getReactComponentName(element),
        version: this.getReactVersion()
      };
    }

    // Vue detection
    if (element.hasAttribute('data-v-') || Object.keys(element).some(key => key.startsWith('__vue'))) {
      return {
        name: 'vue',
        component: element.getAttribute('data-v-') || undefined,
        version: this.getVueVersion()
      };
    }

    // Angular detection
    const ngAttributes = Array.from(element.attributes).filter(attr =>
      attr.name.startsWith('ng-') || attr.name.startsWith('_ng')
    );
    if (ngAttributes.length > 0) {
      return {
        name: 'angular',
        component: ngAttributes[0]?.value,
        version: this.getAngularVersion()
      };
    }

    return undefined;
  }

  /**
   * Extract text content (visible text only)
   */
  private extractText(element: Element): string {
    // For input elements, get value or placeholder
    if (element.tagName.toLowerCase() === 'input') {
      const input = element as HTMLInputElement;
      return input.value || input.placeholder || '';
    }

    // For other elements, get text content
    let text = '';

    // Get direct text nodes only (not nested elements)
    const TEXT_NODE = 3; // Node.TEXT_NODE constant
    for (const node of element.childNodes) {
      if (node.nodeType === TEXT_NODE) {
        text += node.textContent || '';
      }
    }

    // If no direct text, get all text content
    if (!text.trim()) {
      text = element.textContent || '';
    }

    return text.trim();
  }

  /**
   * Check if element has icon
   */
  private hasIcon(element: Element): boolean {
    // SVG icons
    if (element.querySelector('svg')) return true;

    // Icon fonts (Font Awesome, Material Icons, etc.)
    const iconClasses = ['fa', 'fas', 'far', 'fab', 'material-icons', 'icon', 'glyphicon'];
    const classes = Array.from(element.classList);
    if (classes.some(cls => iconClasses.some(icon => cls.includes(icon)))) {
      return true;
    }

    // Check children
    for (const child of element.children) {
      if (child.tagName.toLowerCase() === 'svg' || child.tagName.toLowerCase() === 'i') {
        return true;
      }
    }

    return false;
  }

  /**
   * Detect icon type
   */
  private detectIconType(element: Element): string | undefined {
    // Check SVG title or aria-label
    const svg = element.querySelector('svg');
    if (svg) {
      const title = svg.querySelector('title')?.textContent;
      if (title) return title;

      const ariaLabel = svg.getAttribute('aria-label');
      if (ariaLabel) return ariaLabel;
    }

    // Check icon classes
    const classes = Array.from(element.classList).join(' ');

    // Font Awesome patterns
    if (classes.includes('fa-search')) return 'search';
    if (classes.includes('fa-user')) return 'user';
    if (classes.includes('fa-home')) return 'home';
    if (classes.includes('fa-menu') || classes.includes('fa-bars')) return 'menu';
    if (classes.includes('fa-close') || classes.includes('fa-times')) return 'close';

    return undefined;
  }

  /**
   * Get element depth in DOM tree
   */
  private getElementDepth(element: Element): number {
    let depth = 0;
    let current: Element | null = element;

    while (current.parentElement) {
      depth++;
      current = current.parentElement;
    }

    return depth;
  }

  /**
   * Check if element has hover effect
   */
  private hasHoverEffect(element: Element): boolean {
    // Check if element has :hover styles defined
    const styles = window.getComputedStyle(element);

    // Common hover indicators
    if (styles.cursor === 'pointer') return true;
    if (styles.transition.includes('color') || styles.transition.includes('background')) return true;

    return false;
  }

  /**
   * Get event listeners (limited - browser security restrictions)
   */
  private getEventListeners(element: Element): string[] {
    const listeners: string[] = [];

    // Check common event attributes
    const eventAttrs = ['onclick', 'onmouseenter', 'onmouseleave', 'onfocus', 'onblur', 'onchange', 'oninput'];
    for (const attr of eventAttrs) {
      if ((element as any)[attr]) {
        listeners.push(attr.substring(2)); // Remove 'on' prefix
      }
    }

    return listeners;
  }

  /**
   * Get React component name
   */
  private getReactComponentName(element: Element): string | undefined {
    const reactKey = Object.keys(element).find(key =>
      key.startsWith('__react') || key.startsWith('_react')
    );

    if (reactKey) {
      const fiber = (element as any)[reactKey];
      if (fiber?.type?.name) return fiber.type.name;
      if (fiber?.elementType?.name) return fiber.elementType.name;
    }

    return undefined;
  }

  /**
   * Get React version
   */
  private getReactVersion(): string | undefined {
    try {
      // Try to get React version from window
      const react = (window as any).React;
      if (react?.version) return react.version;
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
      const vue = (window as any).Vue;
      if (vue?.version) return vue.version;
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
    } catch (e) {
      // Ignore
    }
    return undefined;
  }

  /**
   * Batch generate scene graphs for multiple elements
   */
  generateBatch(elements: Element[]): SceneGraph[] {
    return elements.map(element => this.generate(element));
  }
}
