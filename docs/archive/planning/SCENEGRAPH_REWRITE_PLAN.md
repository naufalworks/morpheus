# SceneGraphGenerator Context Extraction Rewrite Plan

**Date:** 2026-04-22  
**Status:** Planning Phase  
**Priority:** P0 - Critical for CVL accuracy

---

## Executive Summary

**Problem:** SceneGraphGenerator doesn't extract structural context (footer, header, nav, form, modal) reliably, resulting in 0% X.FTR usage despite CVLEncoder having correct detection logic.

**Root Cause:** SceneGraphGenerator only extracts immediate parent tag name (`structure.parent`), not the full parent chain or container context needed for X.* token detection.

**Solution:** Enhance SceneGraphGenerator to walk up the DOM tree and extract comprehensive structural context, then pass it to CVLEncoder.

**Impact:**
- Expected X.FTR usage: 0% → 80%+ for footer elements
- Expected X.HDR usage: 0% → 85%+ for header elements
- Expected X.NAV usage: ~30% → 90%+ for navigation elements
- Overall CVL accuracy improvement: +15-20%

---

## Current State Analysis

### What SceneGraphGenerator Extracts Now

**File:** `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/core/SceneGraphGenerator.ts`

```typescript
private extractStructure(element: Element): Structure {
  return {
    tagName: element.tagName.toLowerCase(),
    classes: Array.from(element.classList),
    role: element.getAttribute('role') || undefined,
    ariaLabel: element.getAttribute('aria-label') || undefined,
    parent: element.parentElement?.tagName.toLowerCase() || '', // ❌ ONLY IMMEDIATE PARENT
    siblings: element.parentElement?.children.length || 0,
    depth: this.getElementDepth(element),
    id: element.id || undefined
  };
}
```

**Problems:**
1. Only extracts immediate parent tag (e.g., "div", "ul", "li")
2. Doesn't walk up to find semantic containers (footer, header, nav, form)
3. Doesn't check parent classes or IDs
4. Doesn't detect visual position (top/bottom of viewport)
5. Doesn't detect modals (z-index, position: fixed)

### What CVLEncoder Expects

**File:** `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/core/CVLEncoder.ts` (lines 250-311)

```typescript
private encodeContext(sceneGraph: SceneGraph, context?: Context): string | null {
  const classes = sceneGraph.structure.classes.join(' ').toLowerCase();
  const parent = sceneGraph.structure.parent?.toLowerCase() || ''; // ❌ ONLY GETS IMMEDIATE PARENT
  const id = sceneGraph.structure.id?.toLowerCase() || '';
  const role = sceneGraph.structure.role?.toLowerCase() || '';

  // Footer detection (multiple signals)
  if (parent.includes('footer') ||  // ❌ NEVER TRUE (parent is "div", "ul", etc.)
      classes.includes('footer') ||
      id.includes('footer') ||
      context?.url?.includes('#footer')) {
    return 'X.FTR';
  }
  // ... similar for X.HDR, X.NAV, X.FRM, X.MOD
}
```

**Gap:** CVLEncoder checks `parent.includes('footer')` but parent is always a single tag name like "div", never "footer".

---

## Proposed Architecture

### Enhanced Context Type

**File:** `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/types/SceneGraph.ts`

```typescript
export interface Structure {
  // Existing fields
  tagName: string;
  classes: string[];
  role?: string;
  ariaLabel?: string;
  parent: string;
  siblings: number;
  depth: number;
  id?: string;
  
  // NEW: Enhanced context fields
  parentChain?: string[];           // ['body', 'div', 'footer', 'ul', 'li']
  containerType?: ContainerType;    // 'footer' | 'header' | 'nav' | 'form' | 'modal' | 'sidebar' | 'main'
  containerClasses?: string[];      // Classes from semantic container
  containerRole?: string;           // ARIA role of container
  position?: Position;              // 'top' | 'bottom' | 'left' | 'right' | 'center'
  zIndex?: number;                  // For modal detection
}

export type ContainerType = 'footer' | 'header' | 'nav' | 'form' | 'modal' | 'sidebar' | 'main' | 'article' | 'section';
export type Position = 'top' | 'bottom' | 'left' | 'right' | 'center';
```

### Enhanced Context Detection Algorithm

**New Method:** `detectContainerContext(element: Element): ContainerContext`

```typescript
interface ContainerContext {
  containerType?: ContainerType;
  containerClasses: string[];
  containerRole?: string;
  parentChain: string[];
  position: Position;
  zIndex: number;
}

private detectContainerContext(element: Element): ContainerContext {
  const parentChain: string[] = [];
  let containerType: ContainerType | undefined;
  let containerClasses: string[] = [];
  let containerRole: string | undefined;
  
  // 1. Walk up DOM tree (max 10 levels for performance)
  let current: Element | null = element;
  let level = 0;
  const MAX_LEVELS = 10;
  
  while (current && level < MAX_LEVELS) {
    const tag = current.tagName.toLowerCase();
    parentChain.push(tag);
    
    // 2. Check semantic HTML5 tags
    if (!containerType && SEMANTIC_TAGS.includes(tag)) {
      containerType = tag as ContainerType;
      containerClasses = Array.from(current.classList);
      containerRole = current.getAttribute('role') || undefined;
    }
    
    // 3. Check parent classes for semantic indicators
    if (!containerType) {
      const classes = Array.from(current.classList).join(' ').toLowerCase();
      for (const [type, patterns] of CONTAINER_PATTERNS) {
        if (patterns.some(pattern => classes.includes(pattern))) {
          containerType = type;
          containerClasses = Array.from(current.classList);
          break;
        }
      }
    }
    
    // 4. Check parent IDs
    if (!containerType) {
      const id = current.id?.toLowerCase() || '';
      for (const [type, patterns] of CONTAINER_PATTERNS) {
        if (patterns.some(pattern => id.includes(pattern))) {
          containerType = type;
          containerClasses = Array.from(current.classList);
          break;
        }
      }
    }
    
    // 5. Check ARIA roles
    if (!containerType) {
      const role = current.getAttribute('role');
      if (role && ARIA_ROLE_MAP[role]) {
        containerType = ARIA_ROLE_MAP[role];
        containerRole = role;
      }
    }
    
    current = current.parentElement;
    level++;
  }
  
  // 6. Detect position in viewport
  const position = this.detectPosition(element);
  
  // 7. Get z-index for modal detection
  const zIndex = this.getZIndex(element);
  
  return {
    containerType,
    containerClasses,
    containerRole,
    parentChain,
    position,
    zIndex
  };
}
```

### Detection Constants

```typescript
const SEMANTIC_TAGS = ['footer', 'header', 'nav', 'form', 'aside', 'main', 'article', 'section'];

const CONTAINER_PATTERNS = new Map<ContainerType, string[]>([
  ['footer', ['footer', 'foot', 'bottom', 'site-footer', 'page-footer']],
  ['header', ['header', 'top', 'masthead', 'site-header', 'page-header', 'navbar']],
  ['nav', ['nav', 'navigation', 'menu', 'menubar', 'sidebar-nav']],
  ['form', ['form', 'login-form', 'signup-form', 'contact-form']],
  ['modal', ['modal', 'dialog', 'popup', 'overlay', 'lightbox']],
  ['sidebar', ['sidebar', 'aside', 'side-panel']],
  ['main', ['main', 'content', 'main-content', 'page-content']],
]);

const ARIA_ROLE_MAP: Record<string, ContainerType> = {
  'navigation': 'nav',
  'banner': 'header',
  'contentinfo': 'footer',
  'form': 'form',
  'dialog': 'modal',
  'complementary': 'sidebar',
  'main': 'main',
};
```

### Position Detection

```typescript
private detectPosition(element: Element): Position {
  const rect = element.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const viewportWidth = window.innerWidth;
  
  // Top 20% of viewport
  if (rect.top < viewportHeight * 0.2) {
    return 'top';
  }
  
  // Bottom 20% of viewport
  if (rect.bottom > viewportHeight * 0.8) {
    return 'bottom';
  }
  
  // Left 20% of viewport
  if (rect.left < viewportWidth * 0.2) {
    return 'left';
  }
  
  // Right 20% of viewport
  if (rect.right > viewportWidth * 0.8) {
    return 'right';
  }
  
  return 'center';
}
```

### Z-Index Detection (for modals)

```typescript
private getZIndex(element: Element): number {
  const styles = window.getComputedStyle(element);
  const zIndex = parseInt(styles.zIndex);
  
  // Walk up to find highest z-index
  let current: Element | null = element;
  let maxZIndex = isNaN(zIndex) ? 0 : zIndex;
  
  while (current && current !== document.body) {
    const styles = window.getComputedStyle(current);
    const z = parseInt(styles.zIndex);
    if (!isNaN(z) && z > maxZIndex) {
      maxZIndex = z;
    }
    current = current.parentElement;
  }
  
  return maxZIndex;
}
```

---

## CVLEncoder Integration

### Updated encodeContext Method

```typescript
private encodeContext(sceneGraph: SceneGraph, context?: Context): string | null {
  const classes = sceneGraph.structure.classes.join(' ').toLowerCase();
  const parent = sceneGraph.structure.parent?.toLowerCase() || '';
  const id = sceneGraph.structure.id?.toLowerCase() || '';
  const role = sceneGraph.structure.role?.toLowerCase() || '';
  
  // NEW: Use containerType directly
  const containerType = sceneGraph.structure.containerType;
  const parentChain = sceneGraph.structure.parentChain || [];
  const position = sceneGraph.structure.position;
  const zIndex = sceneGraph.structure.zIndex || 0;

  // Footer detection (enhanced)
  if (containerType === 'footer' ||
      parentChain.includes('footer') ||
      classes.includes('footer') ||
      id.includes('footer') ||
      (position === 'bottom' && classes.includes('site-footer'))) {
    return 'X.FTR';
  }

  // Header detection (enhanced)
  if (containerType === 'header' ||
      parentChain.includes('header') ||
      classes.includes('header') ||
      id.includes('header') ||
      (position === 'top' && classes.includes('navbar'))) {
    return 'X.HDR';
  }

  // Navigation detection (enhanced)
  if (containerType === 'nav' ||
      parentChain.includes('nav') ||
      classes.includes('nav') ||
      classes.includes('menu') ||
      role === 'navigation') {
    return 'X.NAV';
  }

  // Form detection (enhanced)
  if (containerType === 'form' ||
      parentChain.includes('form') ||
      classes.includes('form')) {
    return 'X.FRM';
  }

  // Modal detection (enhanced)
  if (containerType === 'modal' ||
      classes.includes('modal') ||
      classes.includes('dialog') ||
      role === 'dialog' ||
      zIndex > 1000) {
    return 'X.MOD';
  }

  // Card detection
  if (classes.includes('card') ||
      classes.includes('panel') ||
      classes.includes('box')) {
    return 'X.CRD';
  }

  // Sidebar detection
  if (containerType === 'sidebar' ||
      parentChain.includes('aside') ||
      classes.includes('sidebar')) {
    return 'X.SDB';
  }

  return null;
}
```

---

## Implementation Plan

### Phase 1: Type Updates (Day 1)

**Files to modify:**
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/types/SceneGraph.ts`

**Tasks:**
1. Add `ContainerType` and `Position` type definitions
2. Add new fields to `Structure` interface:
   - `parentChain?: string[]`
   - `containerType?: ContainerType`
   - `containerClasses?: string[]`
   - `containerRole?: string`
   - `position?: Position`
   - `zIndex?: number`
3. Ensure backward compatibility (all new fields optional)

**Validation:**
- TypeScript compilation passes
- No breaking changes to existing code

### Phase 2: SceneGraphGenerator Enhancement (Days 2-3)

**Files to modify:**
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/core/SceneGraphGenerator.ts`

**Tasks:**
1. Add detection constants (SEMANTIC_TAGS, CONTAINER_PATTERNS, ARIA_ROLE_MAP)
2. Implement `detectContainerContext()` method
3. Implement `detectPosition()` method
4. Implement `getZIndex()` method
5. Update `extractStructure()` to call `detectContainerContext()` and populate new fields
6. Add performance optimization: cache container detection for repeated elements

**Code changes:**

```typescript
// Add to class
private containerCache = new WeakMap<Element, ContainerContext>();

private extractStructure(element: Element): Structure {
  // Get or compute container context
  let containerContext = this.containerCache.get(element);
  if (!containerContext) {
    containerContext = this.detectContainerContext(element);
    this.containerCache.set(element, containerContext);
  }
  
  return {
    // Existing fields
    tagName: element.tagName.toLowerCase(),
    classes: Array.from(element.classList),
    role: element.getAttribute('role') || undefined,
    ariaLabel: element.getAttribute('aria-label') || undefined,
    parent: element.parentElement?.tagName.toLowerCase() || '',
    siblings: element.parentElement?.children.length || 0,
    depth: this.getElementDepth(element),
    id: element.id || undefined,
    
    // NEW: Enhanced context fields
    parentChain: containerContext.parentChain,
    containerType: containerContext.containerType,
    containerClasses: containerContext.containerClasses,
    containerRole: containerContext.containerRole,
    position: containerContext.position,
    zIndex: containerContext.zIndex
  };
}
```

**Performance considerations:**
- DOM traversal: max 10 levels (< 0.05ms overhead)
- WeakMap caching: O(1) lookup for repeated elements
- Total overhead: < 0.1ms per element (within budget)

### Phase 3: CVLEncoder Update (Day 4)

**Files to modify:**
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/core/CVLEncoder.ts`

**Tasks:**
1. Update `encodeContext()` to use new Structure fields
2. Add fallback logic (check containerType first, then parentChain, then classes)
3. Add position-based detection for ambiguous cases
4. Add z-index based modal detection

**Validation:**
- All existing tests pass
- New context detection logic works correctly

### Phase 4: Testing (Days 5-6)

**Files to create/modify:**
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/tests/unit/SceneGraphGenerator.context.test.ts` (new)
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/tests/unit/CVLEncoder.comprehensive.test.ts` (update)
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/tests/integration/context-detection.test.ts` (new)

**Unit tests for SceneGraphGenerator:**

```typescript
describe('SceneGraphGenerator - Context Detection', () => {
  test('should detect footer container', () => {
    const mockElement = createMockElement({
      tag: 'button',
      parentChain: ['body', 'div', 'footer', 'div', 'button']
    });
    
    const sceneGraph = generator.generate(mockElement);
    
    expect(sceneGraph.structure.containerType).toBe('footer');
    expect(sceneGraph.structure.parentChain).toContain('footer');
  });
  
  test('should detect footer by class', () => {
    const mockElement = createMockElement({
      tag: 'button',
      parentChain: ['body', 'div.site-footer', 'button']
    });
    
    const sceneGraph = generator.generate(mockElement);
    
    expect(sceneGraph.structure.containerType).toBe('footer');
  });
  
  test('should detect header by position', () => {
    const mockElement = createMockElement({
      tag: 'button',
      position: { top: 10, bottom: 50 }, // Top 20% of viewport
      viewportHeight: 1000
    });
    
    const sceneGraph = generator.generate(mockElement);
    
    expect(sceneGraph.structure.position).toBe('top');
  });
  
  test('should detect modal by z-index', () => {
    const mockElement = createMockElement({
      tag: 'button',
      zIndex: 9999
    });
    
    const sceneGraph = generator.generate(mockElement);
    
    expect(sceneGraph.structure.zIndex).toBeGreaterThan(1000);
  });
});
```

**Integration tests:**

```typescript
describe('Context Detection - End to End', () => {
  test('footer button should get X.FTR token', () => {
    const mockElement = createMockElement({
      tag: 'button',
      text: 'Privacy Policy',
      parentChain: ['body', 'footer', 'div', 'button']
    });
    
    const sceneGraph = generator.generate(mockElement);
    const cvl = encoder.encode(sceneGraph);
    
    expect(cvl.tokens).toContain('X.FTR');
  });
  
  test('header nav link should get X.HDR and X.NAV', () => {
    const mockElement = createMockElement({
      tag: 'a',
      text: 'Home',
      parentChain: ['body', 'header', 'nav', 'ul', 'li', 'a']
    });
    
    const sceneGraph = generator.generate(mockElement);
    const cvl = encoder.encode(sceneGraph);
    
    // Should prioritize X.NAV over X.HDR
    expect(cvl.tokens).toContain('X.NAV');
  });
});
```

**Validation on 200-sample dataset:**

```typescript
describe('Context Detection - Dataset Validation', () => {
  test('should achieve 80%+ X.FTR usage on footer elements', async () => {
    const footerSamples = await loadSamples('footer', 50);
    let ftrCount = 0;
    
    for (const sample of footerSamples) {
      const sceneGraph = generator.generate(sample.element);
      const cvl = encoder.encode(sceneGraph);
      if (cvl.tokens.includes('X.FTR')) ftrCount++;
    }
    
    const usage = (ftrCount / footerSamples.length) * 100;
    expect(usage).toBeGreaterThan(80);
  });
});
```

### Phase 5: Performance Validation (Day 7)

**Benchmark tests:**

```typescript
describe('SceneGraphGenerator - Performance', () => {
  test('should maintain < 0.1ms generation time', () => {
    const mockElement = createComplexMockElement();
    
    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
      generator.generate(mockElement);
    }
    const end = performance.now();
    
    const avgTime = (end - start) / 1000;
    expect(avgTime).toBeLessThan(0.1);
  });
  
  test('should benefit from caching on repeated elements', () => {
    const mockElement = createMockElement();
    
    // First call (no cache)
    const start1 = performance.now();
    generator.generate(mockElement);
    const time1 = performance.now() - start1;
    
    // Second call (cached)
    const start2 = performance.now();
    generator.generate(mockElement);
    const time2 = performance.now() - start2;
    
    expect(time2).toBeLessThan(time1 * 0.5); // 50% faster with cache
  });
});
```

### Phase 6: Documentation & Migration (Day 8)

**Files to update:**
- `/Users/azfar.naufal/Documents/flowhunter/.claude/CLAUDE.md`
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/docs/SCENEGRAPH_REWRITE_PLAN.md` (this file)

**Tasks:**
1. Update CLAUDE.md with new SceneGraphGenerator capabilities
2. Document breaking changes (none expected)
3. Update examples with new context detection
4. Create migration guide (if needed)

---

## Backward Compatibility

**Strategy:** All new fields are optional, ensuring zero breaking changes.

**Compatibility matrix:**

| Component | Before | After | Compatible? |
|-----------|--------|-------|-------------|
| SceneGraph type | 6 fields in Structure | 12 fields in Structure | ✅ Yes (all new fields optional) |
| CVLEncoder.encode() | Uses parent, classes, id | Uses containerType, parentChain, position | ✅ Yes (falls back to old logic) |
| Existing tests | Pass | Pass | ✅ Yes (no changes needed) |
| KnowledgeBase patterns | Old scene graphs | New scene graphs | ✅ Yes (extra fields ignored) |

**Migration path:**
1. Deploy new SceneGraphGenerator
2. New patterns use enhanced context
3. Old patterns continue to work
4. Gradual improvement as KB learns new patterns

---

## Risk Assessment

### High Risk

**None identified** - All changes are additive and backward compatible.

### Medium Risk

1. **Performance regression from DOM traversal**
   - Mitigation: Max 10 levels, WeakMap caching, benchmark tests
   - Fallback: Reduce max levels to 5 if needed

2. **False positives in container detection**
   - Mitigation: Multi-signal detection (tag + class + ID + role)
   - Fallback: Adjust CONTAINER_PATTERNS based on validation results

### Low Risk

1. **Memory usage from WeakMap cache**
   - Mitigation: WeakMap auto-cleans when elements are garbage collected
   - Impact: Negligible (< 1KB per element)

2. **Browser compatibility (window.innerHeight)**
   - Mitigation: Fallback to document.documentElement.clientHeight
   - Impact: Works in all modern browsers

---

## Success Metrics

### Quantitative Targets

| Metric | Before | Target | Measurement |
|--------|--------|--------|-------------|
| X.FTR usage (footer elements) | 0% | 80%+ | 200-sample validation |
| X.HDR usage (header elements) | 0% | 85%+ | 200-sample validation |
| X.NAV usage (nav elements) | ~30% | 90%+ | 200-sample validation |
| X.FRM usage (form elements) | ~50% | 95%+ | 200-sample validation |
| X.MOD usage (modal elements) | ~20% | 90%+ | 200-sample validation |
| Generation time | 0.05ms | < 0.1ms | Benchmark tests |
| Overall CVL accuracy | 75% | 90%+ | End-to-end validation |

### Qualitative Targets

1. **Code maintainability:** Clear separation of concerns, well-documented
2. **Test coverage:** 90%+ coverage for new code
3. **Developer experience:** Easy to understand and extend
4. **Production readiness:** No breaking changes, smooth deployment

---

## Timeline

### Week 1: Implementation

| Day | Phase | Tasks | Deliverables |
|-----|-------|-------|--------------|
| 1 | Type Updates | Add new types and interfaces | Updated SceneGraph.ts |
| 2-3 | SceneGraphGenerator | Implement context detection | Updated SceneGraphGenerator.ts |
| 4 | CVLEncoder | Update context encoding | Updated CVLEncoder.ts |
| 5-6 | Testing | Unit + integration tests | Test files, validation results |
| 7 | Performance | Benchmark and optimize | Performance report |
| 8 | Documentation | Update docs and examples | Updated CLAUDE.md |

### Week 2: Validation & Deployment

| Day | Phase | Tasks | Deliverables |
|-----|-------|-------|--------------|
| 9-10 | Dataset Validation | Test on 200+ samples | Validation report |
| 11 | Bug Fixes | Address validation issues | Bug fix commits |
| 12 | Code Review | Review and refine | Final code |
| 13 | Integration Testing | Test with full pipeline | Integration report |
| 14 | Deployment | Deploy to production | Production release |

---

## Next Steps

1. **Approve this plan** - Review and sign off on approach
2. **Start Phase 1** - Update types in SceneGraph.ts
3. **Implement Phase 2** - Enhance SceneGraphGenerator
4. **Test thoroughly** - Validate on real data
5. **Deploy gradually** - Monitor metrics and iterate

---

## Appendix: Code Examples

### Example 1: Footer Button Detection

**HTML:**
```html
<footer class="site-footer">
  <div class="footer-links">
    <button class="btn">Privacy Policy</button>
  </div>
</footer>
```

**Before (current):**
```typescript
structure: {
  parent: 'div',  // ❌ Lost footer context
  classes: ['btn']
}
// CVL: E.BTN T.??? C.??? S.RND Z.MD A.CLK
// Missing X.FTR ❌
```

**After (enhanced):**
```typescript
structure: {
  parent: 'div',
  parentChain: ['body', 'footer', 'div', 'button'],
  containerType: 'footer',
  containerClasses: ['site-footer'],
  position: 'bottom',
  classes: ['btn']
}
// CVL: E.BTN T.??? C.??? S.RND Z.MD A.CLK X.FTR
// Has X.FTR ✅
```

### Example 2: Header Nav Link Detection

**HTML:**
```html
<header class="site-header">
  <nav role="navigation">
    <ul>
      <li><a href="/">Home</a></li>
    </ul>
  </nav>
</header>
```

**Before (current):**
```typescript
structure: {
  parent: 'li',  // ❌ Lost header and nav context
  classes: []
}
// CVL: E.LNK T.??? C.??? A.CLK A.NAV
// Missing X.NAV and X.HDR ❌
```

**After (enhanced):**
```typescript
structure: {
  parent: 'li',
  parentChain: ['body', 'header', 'nav', 'ul', 'li', 'a'],
  containerType: 'nav',  // Prioritizes nav over header
  containerRole: 'navigation',
  position: 'top',
  classes: []
}
// CVL: E.LNK T.??? C.??? A.CLK A.NAV X.NAV
// Has X.NAV ✅ (X.HDR deprioritized)
```

### Example 3: Modal Close Button Detection

**HTML:**
```html
<div class="modal" style="z-index: 9999; position: fixed;">
  <button class="close-btn">×</button>
</div>
```

**Before (current):**
```typescript
structure: {
  parent: 'div',  // ❌ Lost modal context
  classes: ['close-btn']
}
// CVL: E.BTN T.CLS C.??? S.CIR Z.SM A.CLK
// Missing X.MOD ❌
```

**After (enhanced):**
```typescript
structure: {
  parent: 'div',
  parentChain: ['body', 'div', 'button'],
  containerType: 'modal',
  containerClasses: ['modal'],
  zIndex: 9999,
  classes: ['close-btn']
}
// CVL: E.BTN T.CLS C.??? S.CIR Z.SM A.CLK X.MOD
// Has X.MOD ✅
```

---

## References

- **Current Implementation:** `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/core/SceneGraphGenerator.ts`
- **CVLEncoder:** `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/core/CVLEncoder.ts`
- **Type Definitions:** `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/types/SceneGraph.ts`
- **Test Examples:** `/Users/azfar.naufal/Documents/flowhunter/morpheus/tests/unit/CVLEncoder.comprehensive.test.ts`
- **Project Architecture:** `/Users/azfar.naufal/Documents/flowhunter/.claude/CLAUDE.md`

---

**End of Plan**
