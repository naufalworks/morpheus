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

  constructor(options: CVLEncoderOptions = {}) {
    const vocabPath = options.vocabularyPath || join(__dirname, '../../data/vocabularies/cvl_v1.0.json');
    this.vocabulary = JSON.parse(readFileSync(vocabPath, 'utf-8'));
    this.maxTokens = options.maxTokens || this.vocabulary.encoding_rules.max_tokens;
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

    // Context-aware fallback: Use container type when keywords fail
    const containerType = sceneGraph.structure.containerType;
    const tag = sceneGraph.structure.tagName.toLowerCase();

    // Navigation context: links/buttons in nav containers
    if (containerType === 'nav' && (tag === 'a' || tag === 'button')) {
      return 'T.NAV';
    }

    // Header context: links/buttons in header containers
    if (containerType === 'header' && (tag === 'a' || tag === 'button')) {
      return 'T.HDR';
    }

    // Footer context: links in footer containers
    if (containerType === 'footer' && tag === 'a') {
      return 'T.FTR';
    }

    // Form context: buttons in form containers
    if (containerType === 'form' && tag === 'button') {
      return 'T.SUB';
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

    // Convert to hex if rgb/rgba
    const hex = this.rgbToHex(primaryColor);
    if (!hex) return null;

    // Match to color token
    const tokens = this.vocabulary.categories.C.tokens;

    for (const [tokenCode, tokenDef] of Object.entries(tokens)) {
      if (tokenDef.hex_range) {
        // Simple color matching (can be improved with color distance)
        const colorName = tokenDef.label.toLowerCase();
        if (this.matchesColorRange(hex, colorName)) {
          return tokenCode;
        }
      }
    }

    return null;
  }

  /**
   * Encode shape (S.*)
   */
  private encodeShape(sceneGraph: SceneGraph): string | null {
    const borderRadius = sceneGraph.geometry.borderRadius;
    const { width, height } = sceneGraph.geometry;

    // Circular
    if (borderRadius >= Math.min(width, height) / 2) {
      return 'S.CIR';
    }

    // Rounded
    if (borderRadius > 4) {
      return 'S.RND';
    }

    // Square
    if (borderRadius <= 4) {
      return 'S.SQR';
    }

    return null;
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

    // Toggle
    if (text.includes('toggle') || text.includes('expand') || text.includes('dropdown')) {
      tokens.push('A.TOG');
    }

    // Search
    if (text.includes('search') || text.includes('find')) {
      tokens.push('A.SRC');
    }

    return tokens;
  }

  /**
   * Encode context (X.*)
   */
  private encodeContext(sceneGraph: SceneGraph, context?: Context): string | null {
    const classes = sceneGraph.structure.classes.join(' ').toLowerCase();
    const parent = sceneGraph.structure.parent?.toLowerCase() || '';
    const id = sceneGraph.structure.id?.toLowerCase() || '';
    const role = sceneGraph.structure.role?.toLowerCase() || '';
    const text = sceneGraph.content.text.toLowerCase();
    const tag = sceneGraph.structure.tagName.toLowerCase();

    // NEW: Use containerType from SceneGraphGenerator
    const containerType = sceneGraph.structure.containerType;
    if (containerType === 'footer') return 'X.FTR';
    if (containerType === 'header') return 'X.HDR';
    if (containerType === 'nav') return 'X.NAV';
    if (containerType === 'form') return 'X.FRM';
    if (containerType === 'modal' || containerType === 'dialog') return 'X.MOD';

    // NEW: Check parentChain for semantic containers
    const parentChain = sceneGraph.structure.parentChain || [];
    if (parentChain.includes('footer')) return 'X.FTR';
    if (parentChain.includes('header')) return 'X.HDR';
    if (parentChain.includes('nav')) return 'X.NAV';
    if (parentChain.includes('form')) return 'X.FRM';
    if (parentChain.includes('dialog')) return 'X.MOD';

    // Fallback: Original detection logic
    // Footer detection (multiple signals)
    if (parent.includes('footer') ||
        classes.includes('footer') ||
        id.includes('footer') ||
        context?.url?.includes('#footer')) {
      return 'X.FTR';
    }

    // Header detection
    if (parent.includes('header') ||
        classes.includes('header') ||
        id.includes('header') ||
        classes.includes('top') ||
        classes.includes('masthead')) {
      return 'X.HDR';
    }

    // Navigation detection
    if (parent.includes('nav') ||
        classes.includes('nav') ||
        classes.includes('menu') ||
        role === 'navigation') {
      return 'X.NAV';
    }

    // Form detection
    if (parent === 'form' ||
        classes.includes('form')) {
      return 'X.FRM';
    }

    // Modal detection
    if (classes.includes('modal') ||
        classes.includes('dialog') ||
        classes.includes('popup') ||
        classes.includes('overlay') ||
        role === 'dialog') {
      return 'X.MOD';
    }

    // Card detection
    if (classes.includes('card') ||
        classes.includes('panel') ||
        classes.includes('box')) {
      return 'X.CRD';
    }

    // Sidebar detection
    if (classes.includes('sidebar') ||
        classes.includes('aside') ||
        parent === 'aside') {
      return 'X.SDB';
    }

    // NEW: Infer context from element purpose when parent structure is missing
    // This helps with isolated elements in training data

    // Form context: login/signup/register/submit buttons and inputs
    if (tag === 'input' ||
        text.includes('login') ||
        text.includes('sign in') ||
        text.includes('sign up') ||
        text.includes('register') ||
        text.includes('username') ||
        text.includes('password') ||
        text.includes('email') ||
        id.includes('login') ||
        id.includes('signup') ||
        id.includes('register') ||
        id.includes('form')) {
      return 'X.FRM';
    }

    // Modal context: accept/close/dismiss/cookie consent
    if (text.includes('accept') ||
        text.includes('got it') ||
        text.includes('agree') ||
        text.includes('cookie') ||
        text.includes('consent') ||
        text.includes('dismiss') ||
        classes.includes('cookie') ||
        classes.includes('consent') ||
        classes.includes('accept')) {
      return 'X.MOD';
    }

    // Navigation context: menu items, navigation links
    if (text.includes('menu') ||
        text.includes('advertise') ||
        text.includes('about') ||
        text.includes('contact') ||
        text.includes('help') ||
        text.includes('support') ||
        classes.includes('menu') ||
        id.includes('menu')) {
      return 'X.NAV';
    }

    // Header context: search, logo, brand
    if (text.includes('search') ||
        classes.includes('search') ||
        classes.includes('logo') ||
        classes.includes('brand') ||
        id.includes('search')) {
      return 'X.HDR';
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

    const tokens = this.vocabulary.categories.F.tokens;

    // Direct framework match
    for (const [tokenCode, tokenDef] of Object.entries(tokens)) {
      if (tokenDef.label === frameworkName) {
        return tokenCode;
      }

      // Class pattern match
      if (tokenDef.class_patterns) {
        for (const pattern of tokenDef.class_patterns) {
          if (classes.includes(pattern.toLowerCase())) {
            return tokenCode;
          }
        }
      }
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
   * Simple color range matching
   */
  private matchesColorRange(hex: string, colorName: string): boolean {
    const rgb = this.hexToRgb(hex);
    if (!rgb) return false;

    const { r, g, b } = rgb;

    switch (colorName) {
      case 'blue':
        return b > r && b > g;
      case 'red':
        return r > g && r > b;
      case 'green':
        return g > r && g > b;
      case 'white':
        return r > 200 && g > 200 && b > 200;
      case 'black':
        return r < 50 && g < 50 && b < 50;
      case 'gray':
        return Math.abs(r - g) < 30 && Math.abs(g - b) < 30 && r > 50 && r < 200;
      case 'orange':
        return r > 200 && g > 100 && g < 200 && b < 100;
      case 'yellow':
        return r > 200 && g > 200 && b < 100;
      default:
        return false;
    }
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
   * Get vocabulary
   */
  getVocabulary(): CVLVocabulary {
    return this.vocabulary;
  }
}
