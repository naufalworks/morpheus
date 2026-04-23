/**
 * CVLEncoder - Converts Scene Graphs to CVL token sequences
 *
 * Encoding process:
 * 1. Extract features from scene graph
 * 2. Match features to CVL tokens
 * 3. Order tokens by category (E, T, C, S, Z, A, X, F)
 * 4. Return compact token sequence
 *
 * Example output: "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.HDR"
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import type { SceneGraph, Context } from '../types/SceneGraph';
import type { CVLVocabulary, CVLSequence, CVLCategory, CVLEncoderOptions } from '../types/CVL';

export class CVLEncoder {
  private vocabulary: CVLVocabulary;
  private maxTokens: number;
  private colorCache: Map<string, string | null>;
  private readonly COLOR_CACHE_MAX_SIZE = 1000;

  constructor(options: CVLEncoderOptions = {}) {
    const vocabPath = options.vocabularyPath || join(__dirname, '../../data/vocabularies/cvl_v1.0.json');
    this.vocabulary = JSON.parse(readFileSync(vocabPath, 'utf-8'));
    this.maxTokens = options.maxTokens || this.vocabulary.encoding_rules.max_tokens;
    this.colorCache = new Map();
  }

  /**
   * Encode scene graph to CVL token sequence
   */
  encode(sceneGraph: SceneGraph, context?: Context): CVLSequence {
    const tokens: string[] = [];

    // E - Element Type (required)
    const elementToken = this.encodeElementType(sceneGraph);
    if (elementToken) tokens.push(elementToken);

    // T - Text Content
    const textToken = this.encodeTextContent(sceneGraph);
    if (textToken) tokens.push(textToken);

    // C - Color
    const colorToken = this.encodeColor(sceneGraph);
    if (colorToken) tokens.push(colorToken);

    // S - Shape
    const shapeToken = this.encodeShape(sceneGraph);
    if (shapeToken) tokens.push(shapeToken);

    // Z - Size
    const sizeToken = this.encodeSize(sceneGraph);
    if (sizeToken) tokens.push(sizeToken);

    // A - Action
    const actionTokens = this.encodeAction(sceneGraph);
    tokens.push(...actionTokens);

    // X - Context
    const contextToken = this.encodeContext(sceneGraph, context);
    if (contextToken) tokens.push(contextToken);

    // F - Framework
    const frameworkToken = this.encodeFramework(sceneGraph);
    if (frameworkToken) tokens.push(frameworkToken);

    // Limit to max tokens
    const finalTokens = tokens.slice(0, this.maxTokens);

    return {
      tokens: finalTokens,
      raw: finalTokens.join(' '),
      categories: finalTokens.map(t => t.split('.')[0] as CVLCategory)
    };
  }

  /**
   * Encode element type (E.*)
   */
  private encodeElementType(sceneGraph: SceneGraph): string | null {
    const tag = sceneGraph.structure.tagName.toLowerCase();
    const tokens = this.vocabulary.categories.E.tokens;

    // Input type detection
    if (tag === 'input') {
      const type = sceneGraph.structure.attributes?.type?.toLowerCase();
      if (type === 'checkbox') return 'E.CHK';
      if (type === 'radio') return 'E.RAD';
      return 'E.INP'; // text, email, password, etc.
    }

    // Form elements
    if (tag === 'select') return 'E.SEL';
    if (tag === 'textarea') return 'E.TXA';

    // Direct tag mapping
    for (const [tokenCode, tokenDef] of Object.entries(tokens)) {
      if (tokenDef.tags?.includes(tag)) {
        return tokenCode;
      }
    }

    // Special cases
    if (tag === 'svg' || tag === 'i' || (tag === 'span' && sceneGraph.content.hasIcon)) {
      return 'E.ICN';
    }

    if (tag === 'span' || tag === 'label' || tag === 'p') {
      return 'E.TXT';
    }

    // Default to button or link based on clickability
    if (sceneGraph.behavior.clickable) {
      return tag === 'a' ? 'E.LNK' : 'E.BTN';
    }

    return 'E.DIV'; // fallback
  }

  /**
   * Encode text content (T.*)
   */
  private encodeTextContent(sceneGraph: SceneGraph): string | null {
    const text = sceneGraph.content.text.toLowerCase();
    if (!text || text.length === 0) return null;

    // Expanded keyword matching with variations
    const keywords = {
      'T.LOG': ['log in', 'login', 'sign in', 'signin', 'anmelden', 'einloggen'],
      'T.SIG': ['sign up', 'signup', 'join', 'register', 'join now', 'get started', 'create account'],
      'T.SRC': ['search', 'find', 'suche'],
      'T.SUB': ['submit', 'send', 'save', 'post', 'einkaufen'],
      'T.CLS': ['close', 'dismiss', 'cancel', 'reject', 'ablehnen'],
      'T.CLM': ['claim', 'free', 'get', 'earn', 'bonus', 'reward'],
      'T.CRT': ['cart', 'basket', 'checkout', 'buy'],
      'T.PLY': ['play', 'watch', 'video', 'start'],
      'T.SKP': ['skip', 'next', 'continue', 'weiter'],
      'T.MNU': ['menu', 'more', 'options', 'settings'],
      'T.ACC': ['accept', 'agree', 'ok', 'yes', 'akzeptieren']
    };

    // Check each keyword set (order matters - check longer phrases first)
    for (const [token, words] of Object.entries(keywords)) {
      for (const word of words) {
        if (text.includes(word)) {
          return token;
        }
      }
    }

    return null;
  }

  /**
   * Encode color (C.*)
   */
  private encodeColor(sceneGraph: SceneGraph): string | null {
    const bgColor = sceneGraph.appearance.backgroundColor;
    const color = sceneGraph.appearance.color;

    // Parse primary color (background or text)
    const primaryColor = bgColor !== 'transparent' && bgColor !== 'rgba(0, 0, 0, 0)'
      ? bgColor
      : color;

    if (!primaryColor) return null;

    // Check cache first
    if (this.colorCache.has(primaryColor)) {
      return this.colorCache.get(primaryColor)!;
    }

    // Convert to hex if rgb/rgba
    const hex = this.rgbToHex(primaryColor);
    if (!hex) {
      this.cacheColor(primaryColor, null);
      return null;
    }

    // Convert to HSL for perceptual color matching
    const hsl = this.hexToHsl(hex);
    if (!hsl) {
      this.cacheColor(primaryColor, null);
      return null;
    }

    // Match to color token using HSL
    const token = this.matchColorByHsl(hsl);
    this.cacheColor(primaryColor, token);
    return token;
  }

  /**
   * Cache color conversion result with LRU eviction
   */
  private cacheColor(color: string, token: string | null): void {
    // LRU eviction: remove oldest entry if cache is full
    if (this.colorCache.size >= this.COLOR_CACHE_MAX_SIZE) {
      const firstKey = this.colorCache.keys().next().value;
      if (firstKey !== undefined) {
        this.colorCache.delete(firstKey);
      }
    }
    this.colorCache.set(color, token);
  }

  /**
   * Encode shape (S.*)
   */
  private encodeShape(sceneGraph: SceneGraph): string | null {
    const borderRadius = sceneGraph.geometry.borderRadius;
    const { width, height } = sceneGraph.geometry;

    // Circular: border-radius >= 50% of smallest dimension
    const minDimension = Math.min(width, height);
    if (borderRadius >= minDimension / 2) {
      return 'S.CIR';
    }

    // Rounded: border-radius > 4px
    if (borderRadius > 4) {
      return 'S.RND';
    }

    // Square: border-radius <= 4px
    return 'S.SQR';
  }

  /**
   * Encode size (Z.*)
   */
  private encodeSize(sceneGraph: SceneGraph): string | null {
    const height = sceneGraph.geometry.height;

    if (height < 32) return 'Z.SM';
    if (height <= 64) return 'Z.MD';
    return 'Z.LG';
  }

  /**
   * Encode action (A.*)
   */
  private encodeAction(sceneGraph: SceneGraph): string[] {
    const tokens: string[] = [];
    const text = sceneGraph.content.text.toLowerCase();
    const tag = sceneGraph.structure.tagName.toLowerCase();

    // Disabled state (check first)
    const disabled = sceneGraph.structure.attributes?.disabled === true ||
                     (typeof sceneGraph.structure.attributes?.disabled === 'string' &&
                      sceneGraph.structure.attributes?.disabled === 'true') ||
                     sceneGraph.appearance.opacity < 0.5;
    if (disabled) {
      tokens.push('A.DIS');
      return tokens; // Disabled elements don't have other actions
    }

    // Clickable
    if (sceneGraph.behavior.clickable) {
      tokens.push('A.CLK');
    }

    // Submit
    if (text.includes('submit') || text.includes('send') || text.includes('save')) {
      tokens.push('A.SUB');
    }

    // Navigate
    if (tag === 'a' || text.includes('link')) {
      tokens.push('A.NAV');
    }

    return tokens;
  }

  /**
   * Encode context (X.*)
   */
  private encodeContext(sceneGraph: SceneGraph, context?: Context): string | null {
    // Use containerType from SceneGraphGenerator (most reliable)
    const containerType = sceneGraph.structure.containerType;
    if (containerType === 'footer') return 'X.FTR';
    if (containerType === 'header') return 'X.HDR';
    if (containerType === 'nav') return 'X.NAV';
    if (containerType === 'form') return 'X.FRM';
    if (containerType === 'modal' || containerType === 'dialog') return 'X.MOD';
    if (containerType === 'table') return 'X.TBL';

    // Check parentChain for semantic containers
    const parentChain = sceneGraph.structure.parentChain || [];
    if (parentChain.includes('footer')) return 'X.FTR';
    if (parentChain.includes('header')) return 'X.HDR';
    if (parentChain.includes('nav')) return 'X.NAV';
    if (parentChain.includes('form')) return 'X.FRM';
    if (parentChain.includes('dialog')) return 'X.MOD';
    if (parentChain.includes('table') || parentChain.includes('tbody') || parentChain.includes('thead')) return 'X.TBL';
    if (parentChain.includes('ul') || parentChain.includes('ol')) return 'X.LST';

    // Fallback: class/id/role detection
    const classes = sceneGraph.structure.classes.join(' ').toLowerCase();
    const parent = sceneGraph.structure.parent?.toLowerCase() || '';
    const id = sceneGraph.structure.id?.toLowerCase() || '';
    const role = sceneGraph.structure.role?.toLowerCase() || '';

    // Footer
    if (parent.includes('footer') || classes.includes('footer') || id.includes('footer')) {
      return 'X.FTR';
    }

    // Header
    if (parent.includes('header') || classes.includes('header') || id.includes('header') ||
        classes.includes('top') || classes.includes('masthead')) {
      return 'X.HDR';
    }

    // Navigation
    if (parent.includes('nav') || classes.includes('nav') || classes.includes('menu') || role === 'navigation') {
      return 'X.NAV';
    }

    // Form
    if (parent === 'form' || classes.includes('form')) {
      return 'X.FRM';
    }

    // Modal
    if (classes.includes('modal') || classes.includes('dialog') || classes.includes('popup') ||
        classes.includes('overlay') || role === 'dialog') {
      return 'X.MOD';
    }

    // Table
    if (parent === 'table' || parent === 'tbody' || parent === 'thead' ||
        classes.includes('table') || classes.includes('grid') || classes.includes('datagrid')) {
      return 'X.TBL';
    }

    // List
    if (parent === 'ul' || parent === 'ol' || classes.includes('list') || classes.includes('menu-list')) {
      return 'X.LST';
    }

    // Card
    if (classes.includes('card') || classes.includes('panel') || classes.includes('box')) {
      return 'X.CRD';
    }

    // Sidebar
    if (classes.includes('sidebar') || classes.includes('aside') || parent === 'aside') {
      return 'X.SDB';
    }

    return null;
  }

  /**
   * Encode framework (F.*)
   */
  private encodeFramework(sceneGraph: SceneGraph): string | null {
    if (!sceneGraph.framework) return null;

    const frameworkName = sceneGraph.framework.name.toLowerCase();
    const classes = sceneGraph.structure.classes.join(' ').toLowerCase();

    // React detection
    if (frameworkName === 'react' || classes.includes('react') || classes.includes('jsx')) {
      return 'F.RCT';
    }

    // Bootstrap detection
    if (classes.includes('btn') || classes.includes('btn-primary') || classes.includes('btn-secondary')) {
      return 'F.BTR';
    }

    // Tailwind detection
    if (classes.includes('flex') || classes.includes('items-center') || classes.includes('justify-center') ||
        classes.match(/px-\d/) || classes.match(/py-\d/)) {
      return 'F.TWD';
    }

    return null;
  }

  /**
   * Convert RGB/RGBA to hex
   */
  private rgbToHex(rgb: string): string | null {
    // Already hex
    if (rgb.startsWith('#')) return rgb;

    // Parse rgb/rgba
    const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!match) return null;

    const r = parseInt(match[1]);
    const g = parseInt(match[2]);
    const b = parseInt(match[3]);

    return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Convert hex to RGB
   */
  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }

  /**
   * Convert hex to HSL for perceptual color matching
   */
  private hexToHsl(hex: string): { h: number; s: number; l: number } | null {
    const rgb = this.hexToRgb(hex);
    if (!rgb) return null;

    const r = rgb.r / 255;
    const g = rgb.g / 255;
    const b = rgb.b / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;

    if (max === min) {
      return { h: 0, s: 0, l }; // Achromatic (gray)
    }

    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    let h = 0;
    if (max === r) {
      h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    } else if (max === g) {
      h = ((b - r) / d + 2) / 6;
    } else {
      h = ((r - g) / d + 4) / 6;
    }

    return { h: h * 360, s, l };
  }

  /**
   * Match color using HSL (perceptual color space)
   */
  private matchColorByHsl(hsl: { h: number; s: number; l: number }): string | null {
    const { h, s, l } = hsl;

    // Achromatic colors (low saturation)
    if (s < 0.1) {
      if (l > 0.85) return 'C.WHT'; // White
      if (l < 0.15) return 'C.BLK'; // Black
      return 'C.GRY'; // Gray
    }

    // Chromatic colors (by hue)
    // Red: 0-30, 330-360
    if ((h >= 0 && h < 30) || h >= 330) return 'C.RED';

    // Orange/Yellow: 30-60
    if (h >= 30 && h < 60) return 'C.ORG';

    // Green: 60-150
    if (h >= 60 && h < 150) return 'C.GRN';

    // Blue: 150-270
    if (h >= 150 && h < 270) return 'C.BLU';

    // Purple: 270-330
    if (h >= 270 && h < 330) return 'C.PUR';

    return null;
  }

  /**
   * Get vocabulary
   */
  getVocabulary(): CVLVocabulary {
    return this.vocabulary;
  }
}
