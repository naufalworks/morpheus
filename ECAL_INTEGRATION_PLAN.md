# Phase 6: ECAL Integration Plan

**Goal:** Integrate ECAL with Morpheus to support any browser automation tool (Playwright, Puppeteer, Selenium)

**Date:** 2026-04-23

---

## Current State

**Morpheus:**
- Uses JSDOM for testing
- SceneGraphGenerator extracts from DOM elements directly
- No browser automation tool integration

**ECAL:**
- Production ready (58/58 tests passing)
- Supports Playwright, Puppeteer, Selenium
- HybridContext extracts data in browser, processes in Node.js
- ~0.5ms overhead

---

## Integration Strategy

### Option 1: Morpheus Uses ECAL Directly ✅ RECOMMENDED

```typescript
import { Morpheus } from 'morpheus';
import { HybridContext, PlaywrightBridge } from 'ecal';

const bridge = new PlaywrightBridge(page);
const context = new HybridContext(bridge);
const morpheus = new Morpheus({ context });

// Morpheus now works with Playwright
const result = await morpheus.classify({
  type: 'selector',
  selector: 'button.login'
});
```

**Pros:**
- Clean separation of concerns
- Morpheus stays lightweight
- Users choose their browser tool
- No breaking changes

**Cons:**
- Requires ECAL as peer dependency

---

## Implementation Tasks

### Task 1: Add ECAL Support to Morpheus

**Files to Modify:**
1. `morpheus/package.json` - Add ECAL as peer dependency
2. `morpheus/src/core/Morpheus.ts` - Accept ExecutionContext
3. `morpheus/src/core/SceneGraphGenerator.ts` - Use context.extractData()

**Changes:**

**1. package.json**
```json
{
  "peerDependencies": {
    "ecal": "^0.1.0"
  },
  "peerDependenciesMeta": {
    "ecal": {
      "optional": true
    }
  }
}
```

**2. Morpheus.ts**
```typescript
import type { ExecutionContext } from 'ecal';

export interface MorpheusConfig {
  context?: ExecutionContext;  // NEW: Optional ECAL context
  knowledgeBase?: KnowledgeBase;
  continuousLearner?: ContinuousLearner;
  confidenceThreshold?: number;
}

export class Morpheus {
  private context?: ExecutionContext;
  
  constructor(config: MorpheusConfig = {}) {
    this.context = config.context;
    // ... existing code
  }
  
  async classify(ref: ElementReference | Element): Promise<ClassificationResult> {
    // If ECAL context provided, use it
    if (this.context && 'type' in ref) {
      const sceneGraph = await this.context.extractData(ref);
      return this.classifySceneGraph(sceneGraph);
    }
    
    // Otherwise, use existing DOM extraction
    const element = ref as Element;
    const sceneGraph = this.sceneGraphGenerator.generate(element);
    return this.classifySceneGraph(sceneGraph);
  }
}
```

**3. SceneGraphGenerator.ts**
```typescript
// Keep existing generate() for backward compatibility
// ECAL context will bypass this and use extractData() directly
```

---

### Task 2: Create Integration Tests

**File:** `morpheus/tests/integration/ECALIntegration.test.ts`

```typescript
import { Morpheus } from '../../src/core/Morpheus';
import { HybridContext, PlaywrightBridge } from 'ecal';
import { chromium } from 'playwright';

describe('ECAL Integration', () => {
  it('should work with Playwright via ECAL', async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.setContent('<button class="login">Login</button>');
    
    const bridge = new PlaywrightBridge(page);
    const context = new HybridContext(bridge);
    const morpheus = new Morpheus({ context });
    
    const result = await morpheus.classify({
      type: 'selector',
      selector: 'button.login'
    });
    
    expect(result.label).toBe('login');
    expect(result.confidence).toBeGreaterThan(0.8);
    
    await browser.close();
  });
});
```

---

### Task 3: Update Documentation

**Files:**
- `morpheus/README.md` - Add ECAL integration example
- `morpheus/docs/ECAL_INTEGRATION.md` - Detailed guide

---

## Timeline

**Task 1: Add ECAL Support** - 1 hour
- Modify package.json
- Update Morpheus.ts
- Backward compatibility

**Task 2: Integration Tests** - 1 hour
- Create test file
- Test with Playwright
- Test with Puppeteer
- Test with Selenium

**Task 3: Documentation** - 30 minutes
- Update README
- Create integration guide

**Total:** ~2.5 hours

---

## Success Criteria

- ✅ Morpheus works with ECAL context
- ✅ Backward compatible (existing code still works)
- ✅ Integration tests passing
- ✅ Documentation complete
- ✅ No performance degradation

---

## Next Steps After Integration

1. Test with real websites
2. Benchmark performance
3. Update FlowMind to use ECAL + Morpheus
4. Publish both packages to npm

---

**Status:** Ready to implement
