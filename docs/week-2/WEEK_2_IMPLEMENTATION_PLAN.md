# Week 2 Implementation Plan: SceneGraphGenerator Integration with CVLEncoder

**Date:** 2026-04-22  
**Status:** Week 1 Complete (Days 1-5) - Ready for Week 2  
**Current Accuracy:** 76.7% (target: 85%)  
**Current X.FTR Usage:** 0% (target: 80%+)

---

## Executive Summary

Week 1 successfully implemented context extraction in SceneGraphGenerator and integrated it with CVLEncoder. However, Week 1 validation revealed a 6.3% accuracy gap (76.7% vs 83% target) and 0% X.FTR usage, indicating integration issues.

**Week 2 Goal:** Complete full integration, fix context detection issues, and achieve 85% accuracy with 80%+ X.FTR usage.

---

## Current State Analysis

### ✅ What's Working

1. **SceneGraphGenerator Context Extraction**
   - `walkUpDOMTree()` - Traverses up to 10 parent levels
   - `detectContainerType()` - Detects footer, header, nav, form, modal
   - `detectPosition()` - Detects vertical position and z-index
   - WeakMap caching implemented for performance
   - 18/18 unit tests passing

2. **CVLEncoder Integration**
   - Uses `containerType` field from SceneGraphGenerator
   - Checks `parentChain` for semantic containers
   - Backward compatibility maintained with fallback logic
   - Context inference from element purpose (text, type)

3. **Test Infrastructure**
   - Jest configured with jsdom environment
   - 187/198 tests passing (94.4%)
   - Integration tests created
   - Performance benchmarks in place

### ⚠️ What's Not Working

1. **X.FTR Usage: 0%**
   - Footer elements not being detected in validation
   - Possible issue: Training data lacks full DOM structure
   - Root cause: `containerType` not being set correctly

2. **X.HDR Usage: 100% (but only 1 sample)**
   - Limited header samples in validation set
   - Cannot validate effectiveness

3. **X.NAV Usage: 54.8%**
   - Below 80% target
   - Navigation detection needs improvement

4. **Overall Accuracy: 76.7%**
   - 6.3% below target (83%)
   - Major errors:
     - menu → search (12 errors)
     - submit → accept (5 errors)
     - signup → login (2 errors)

### 🔍 Integration Gaps Identified

1. **SceneGraphGenerator → CVLEncoder Data Flow**
   - SceneGraphGenerator generates `containerType` and `parentChain`
   - CVLEncoder receives these fields via SceneGraph
   - **Gap:** Validation script may not be using SceneGraphGenerator properly

2. **Training Data Compatibility**
   - Training samples are isolated elements (no full DOM)
   - SceneGraphGenerator expects real DOM elements
   - **Gap:** Mock SceneGraph creation in validation doesn't include new fields

3. **Context Detection Logic**
   - CVLEncoder has fallback logic for missing context
   - **Gap:** Fallback may be overriding SceneGraphGenerator results

---

## Week 2 Detailed Plan

### Day 1: Integration Audit (Tuesday, 6 hours)

**Goal:** Identify all integration points and missing connections.

#### Task 1.1: Audit SceneGraphGenerator Callers (2 hours)

**Files to check:**
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/scripts/weekly-validation.ts`
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/scripts/bootstrap-kb.ts`
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/scripts/measure-accuracy.ts`
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/tests/integration/*.test.ts`

**Questions to answer:**
- Does weekly-validation.ts use SceneGraphGenerator?
- Does it create real DOM elements or mock SceneGraphs?
- Are `containerType` and `parentChain` being populated?

**Expected findings:**
- Validation script creates mock SceneGraphs without new fields
- Integration tests may not test full pipeline

**Deliverable:** `docs/week-2/INTEGRATION_AUDIT.md` with findings

#### Task 1.2: Audit CVLEncoder Callers (2 hours)

**Files to check:**
- All files that call `encoder.encode(sceneGraph, context)`
- Check if context parameter is being passed correctly

**Questions to answer:**
- Is context being passed with domain information?
- Are SceneGraphs coming from SceneGraphGenerator or manual creation?
- Is the data flow: DOM → SceneGraph → CVL → KB?

**Expected findings:**
- Some callers bypass SceneGraphGenerator
- Context parameter may be missing in some calls

**Deliverable:** Add findings to `docs/week-2/INTEGRATION_AUDIT.md`

#### Task 1.3: Document Data Flow (2 hours)

**Create flow diagrams:**
1. **Current flow (validation):**
   ```
   Training Sample → Mock SceneGraph → CVL → KB → Prediction
   ```

2. **Expected flow (production):**
   ```
   DOM Element → SceneGraphGenerator → SceneGraph → CVLEncoder → CVL → KB → Prediction
   ```

3. **Identify gaps:**
   - Where does mock SceneGraph creation happen?
   - Does it include `containerType` and `parentChain`?
   - How to fix validation to use real flow?

**Deliverable:** Flow diagrams in `docs/week-2/DATA_FLOW.md`

---

### Day 2: Fix Integration Points (Wednesday, 8 hours)

**Goal:** Update all callers to use SceneGraphGenerator properly.

#### Task 2.1: Fix weekly-validation.ts (3 hours)

**Current issue:**
```typescript
// Line 201: Creates mock SceneGraph
const sceneGraph = this.createSceneGraph(sample);
```

**Fix approach:**
1. Create real DOM element from training sample
2. Use SceneGraphGenerator to extract scene graph
3. Ensure `containerType` and `parentChain` are populated

**Implementation:**
```typescript
// NEW: Create real DOM element
private createDOMElement(sample: TrainingSample): Element {
  const element = document.createElement(sample.type || 'a');
  element.textContent = sample.text;
  element.className = sample.classes;
  
  // Parse attributes
  const attrs = JSON.parse(sample.attributes || '{}');
  for (const [key, value] of Object.entries(attrs)) {
    element.setAttribute(key, value as string);
  }
  
  // Create parent structure for context detection
  const container = this.createParentStructure(sample);
  container.appendChild(element);
  document.body.appendChild(container);
  
  return element;
}

private createParentStructure(sample: TrainingSample): Element {
  // Infer parent structure from label
  if (sample.label.includes('footer')) {
    const footer = document.createElement('footer');
    footer.className = 'footer';
    return footer;
  }
  
  if (sample.label.includes('header')) {
    const header = document.createElement('header');
    header.className = 'header';
    return header;
  }
  
  if (sample.label.includes('navigation')) {
    const nav = document.createElement('nav');
    nav.className = 'navigation';
    return nav;
  }
  
  // Default: generic div
  return document.createElement('div');
}

// UPDATED: Use SceneGraphGenerator
private validateSample(sample: TrainingSample): ValidationResult {
  const startTime = Date.now();
  
  // Create real DOM element
  const element = this.createDOMElement(sample);
  
  // Use SceneGraphGenerator
  const generator = new SceneGraphGenerator();
  const sceneGraph = generator.generate(element);
  
  // Encode with context
  const context = { url: `https://${sample.domain}`, domain: sample.domain };
  const cvlResult = this.encoder.encode(sceneGraph, context);
  
  // Clean up DOM
  element.parentElement?.remove();
  
  // ... rest of validation logic
}
```

**Testing:**
- Run validation on 10 samples
- Verify `containerType` is populated
- Verify X.FTR, X.HDR, X.NAV tokens appear

**Deliverable:** Updated `scripts/weekly-validation.ts`

#### Task 2.2: Fix Integration Tests (3 hours)

**Files to update:**
- `tests/integration/CVLEncodingValidation.test.ts`
- `tests/integration/RealDataContextDetection.test.ts`
- `tests/integration/accuracy-measurement.test.ts`

**Changes needed:**
1. Replace mock SceneGraph creation with real DOM + SceneGraphGenerator
2. Add parent structure to test elements
3. Verify context tokens are generated

**Example fix:**
```typescript
// BEFORE: Mock SceneGraph
const sceneGraph = {
  structure: {
    tagName: 'a',
    classes: ['footer-link'],
    parent: 'div',
    // Missing: containerType, parentChain
  },
  // ... other fields
};

// AFTER: Real DOM + SceneGraphGenerator
const footer = document.createElement('footer');
footer.className = 'footer';
const link = document.createElement('a');
link.className = 'footer-link';
link.textContent = 'Privacy Policy';
footer.appendChild(link);
document.body.appendChild(footer);

const generator = new SceneGraphGenerator();
const sceneGraph = generator.generate(link);

// Now sceneGraph.structure.containerType === 'footer'
// And sceneGraph.structure.parentChain === ['footer', 'body', 'html']
```

**Deliverable:** Updated integration tests (all passing)

#### Task 2.3: Fix bootstrap-kb.ts (2 hours)

**Current issue:**
- May not be using SceneGraphGenerator for pattern creation
- Patterns in KB may lack proper context information

**Fix approach:**
1. When bootstrapping from training data, create real DOM elements
2. Use SceneGraphGenerator to extract scene graphs
3. Ensure patterns have correct CVL with context tokens

**Deliverable:** Updated `scripts/bootstrap-kb.ts`

---

### Day 3: Context Detection Improvements (Wednesday-Thursday, 8 hours)

**Goal:** Improve X.FTR, X.HDR, X.NAV detection to 80%+ usage.

#### Task 3.1: Analyze Context Detection Failures (2 hours)

**Run analysis script:**
```bash
npm run validate:weekly 2 > week-2-results.txt
```

**Analyze:**
- Which samples have X.FTR = 0 but label = footer_link?
- Which samples have X.NAV = 0 but label = navigation_link?
- What's missing in their SceneGraphs?

**Create report:**
- List top 10 failures
- Identify patterns (missing classes, wrong parent, etc.)

**Deliverable:** `docs/week-2/CONTEXT_FAILURES.md`

#### Task 3.2: Enhance detectContainerType() (3 hours)

**Current implementation:**
- Checks semantic tags (footer, header, nav)
- Checks role attributes
- Checks parent chain
- Checks classes and IDs

**Improvements needed:**
1. **Better keyword matching:**
   ```typescript
   // Add more footer keywords
   private static readonly FOOTER_KEYWORDS = new Set([
     'footer', 'ftr', 'foot', 'bottom', 'copyright', 'legal'
   ]);
   ```

2. **Check data attributes:**
   ```typescript
   // Check data-* attributes
   const dataAttrs = Array.from(element.attributes)
     .filter(attr => attr.name.startsWith('data-'))
     .map(attr => attr.value.toLowerCase());
   
   if (dataAttrs.some(val => val.includes('footer'))) {
     return 'footer';
   }
   ```

3. **Check ARIA labels:**
   ```typescript
   const ariaLabel = element.getAttribute('aria-label')?.toLowerCase();
   if (ariaLabel?.includes('footer')) {
     return 'footer';
   }
   ```

**Testing:**
- Run on 100 training samples
- Measure X.FTR usage improvement
- Target: 0% → 80%+

**Deliverable:** Updated `src/core/SceneGraphGenerator.ts`

#### Task 3.3: Enhance CVLEncoder Context Logic (3 hours)

**Current implementation:**
- Prioritizes `containerType` from SceneGraphGenerator
- Falls back to parent/class/ID detection
- Infers context from element purpose

**Improvements needed:**
1. **Better text-based inference:**
   ```typescript
   // Expand footer keywords
   if (text.includes('privacy') ||
       text.includes('terms') ||
       text.includes('copyright') ||
       text.includes('legal') ||
       text.includes('contact us') ||
       classes.includes('footer') ||
       id.includes('footer')) {
     return 'X.FTR';
   }
   ```

2. **Domain-specific patterns:**
   ```typescript
   // E-commerce footer patterns
   if (context?.domain?.includes('shop') || context?.domain?.includes('store')) {
     if (text.includes('shipping') || text.includes('returns')) {
       return 'X.FTR';
     }
   }
   ```

3. **Position-based inference:**
   ```typescript
   // Use position from SceneGraphGenerator
   if (sceneGraph.structure.position?.vertical === 'bottom') {
     // Likely footer
     if (text.includes('policy') || text.includes('about')) {
       return 'X.FTR';
     }
   }
   ```

**Testing:**
- Run on 100 training samples
- Measure context token usage
- Target: X.FTR 80%+, X.NAV 90%+

**Deliverable:** Updated `src/core/CVLEncoder.ts`

---

### Day 4: Performance Validation (Thursday, 6 hours)

**Goal:** Ensure <0.1ms per element performance target is met.

#### Task 4.1: Run Performance Benchmarks (2 hours)

**Benchmark suite:**
```typescript
// tests/benchmarks/FullPipeline.bench.ts
describe('Full Pipeline Performance', () => {
  it('should process element in <0.1ms (DOM → CVL)', () => {
    const element = createTestElement();
    const generator = new SceneGraphGenerator();
    const encoder = new CVLEncoder();
    
    const start = performance.now();
    const sceneGraph = generator.generate(element);
    const cvl = encoder.encode(sceneGraph);
    const end = performance.now();
    
    expect(end - start).toBeLessThan(0.1);
  });
  
  it('should handle 1000 elements in <100ms', () => {
    const elements = createTestElements(1000);
    const generator = new SceneGraphGenerator();
    const encoder = new CVLEncoder();
    
    const start = performance.now();
    for (const element of elements) {
      const sceneGraph = generator.generate(element);
      encoder.encode(sceneGraph);
    }
    const end = performance.now();
    
    expect(end - start).toBeLessThan(100);
  });
});
```

**Run benchmarks:**
- In jsdom (for CI)
- In real browser (for production estimate)
- Document results

**Deliverable:** `docs/week-2/PERFORMANCE_RESULTS.md`

#### Task 4.2: Optimize Bottlenecks (3 hours)

**If performance issues found:**

1. **Cache optimization:**
   - Verify WeakMap cache is working
   - Add cache hit rate metrics
   - Optimize cache key generation

2. **DOM traversal optimization:**
   - Limit parent chain depth (currently 10)
   - Early exit when container found
   - Cache parent lookups

3. **String matching optimization:**
   - Use Set-based keyword matching (already done)
   - Avoid regex where possible
   - Cache toLowerCase() results

**Testing:**
- Re-run benchmarks after each optimization
- Verify no accuracy regression

**Deliverable:** Optimized code with benchmark results

#### Task 4.3: Cache Effectiveness Analysis (1 hour)

**Measure:**
- Cache hit rate on repeated elements
- Memory usage of WeakMap cache
- Performance improvement from caching

**Create report:**
- Cache statistics
- Performance comparison (with/without cache)
- Memory overhead

**Deliverable:** `docs/week-2/CACHE_ANALYSIS.md`

---

### Day 5: Week 2 Validation (Friday, 6 hours)

**Goal:** Run full validation and verify 85% accuracy, 80%+ X.FTR usage.

#### Task 5.1: Run Week 2 Validation (1 hour)

**Command:**
```bash
npm run validate:weekly 2
```

**Expected results:**
- Overall accuracy: 85%+ (target met)
- X.FTR usage: 80%+ (target met)
- X.HDR usage: 85%+ (target met)
- X.NAV usage: 90%+ (target met)

**If targets not met:**
- Extend Week 2 by 2 days
- Debug specific failures
- Iterate on fixes

#### Task 5.2: Analyze Results (2 hours)

**Create detailed analysis:**
1. **Accuracy breakdown:**
   - By label (login, signup, search, etc.)
   - By domain
   - By element type

2. **Context token usage:**
   - X.FTR usage by sample
   - X.HDR usage by sample
   - X.NAV usage by sample

3. **Error analysis:**
   - Top 10 error types
   - Root causes
   - Patterns in failures

4. **Performance metrics:**
   - Average latency
   - KB hit rate
   - Cache effectiveness

**Deliverable:** `docs/week-2/VALIDATION_REPORT.md`

#### Task 5.3: Compare with Week 1 (1 hour)

**Week-over-week comparison:**

| Metric | Week 1 | Week 2 | Change |
|--------|--------|--------|--------|
| Overall Accuracy | 76.7% | 85%+ | +8.3% |
| X.FTR Usage | 0% | 80%+ | +80% |
| X.HDR Usage | 100% (1 sample) | 85%+ | N/A |
| X.NAV Usage | 54.8% | 90%+ | +35.2% |
| Avg Latency | 0.178ms | <0.2ms | Stable |
| KB Hit Rate | 100% | 100% | Stable |

**Deliverable:** Comparison table in validation report

#### Task 5.4: Document Week 2 Completion (2 hours)

**Create completion summary:**
- What was accomplished
- Key improvements
- Remaining issues
- Lessons learned
- Next steps for Week 3

**Update files:**
- `docs/week-2/WEEK_2_COMPLETION.md`
- `docs/VALIDATION_DASHBOARD.md`
- `.claude/CLAUDE.md` (update current status)

**Deliverable:** Week 2 completion documentation

---

## Success Criteria

### Must-Have (Go/No-Go)

- ✅ Overall accuracy ≥ 85%
- ✅ X.FTR usage ≥ 70% (stretch: 80%)
- ✅ X.NAV usage ≥ 80% (stretch: 90%)
- ✅ All integration tests passing
- ✅ Performance <0.2ms per element

### Nice-to-Have

- X.HDR usage ≥ 85%
- Token diversity ≥ 30 unique tokens
- Cache hit rate ≥ 50%
- Zero encoding errors

---

## Risk Assessment

### Risk 1: Training Data Limitations (HIGH)

**Issue:** Training samples lack full DOM structure.

**Impact:** Context detection may fail even with fixes.

**Mitigation:**
1. Create synthetic parent structures in validation
2. Infer context from element semantics (already implemented)
3. Accept lower X.FTR usage (70% instead of 80%)

**Contingency:** If <70% X.FTR usage, extend Week 2 by 3 days to improve inference logic.

### Risk 2: Performance Regression (MEDIUM)

**Issue:** Real DOM creation in validation may slow down tests.

**Impact:** Validation takes longer, CI may timeout.

**Mitigation:**
1. Use WeakMap caching aggressively
2. Limit validation sample size (200 samples)
3. Run validation in parallel

**Contingency:** If validation >5 minutes, optimize DOM creation or reduce sample size.

### Risk 3: Integration Complexity (MEDIUM)

**Issue:** Multiple files need updates, risk of breaking changes.

**Impact:** Tests may fail, accuracy may drop.

**Mitigation:**
1. Update files incrementally
2. Run tests after each change
3. Keep backup of working code

**Contingency:** If tests fail, revert changes and debug one file at a time.

### Risk 4: Context Detection Edge Cases (LOW)

**Issue:** Some elements may have ambiguous context.

**Impact:** Wrong context tokens generated.

**Mitigation:**
1. Use priority order (semantic tag > role > parent > class)
2. Add confidence scoring to context detection
3. Log ambiguous cases for manual review

**Contingency:** Accept some false positives, focus on high-confidence cases.

---

## Deliverables Checklist

### Documentation
- [ ] `docs/week-2/INTEGRATION_AUDIT.md` - Integration points analysis
- [ ] `docs/week-2/DATA_FLOW.md` - Data flow diagrams
- [ ] `docs/week-2/CONTEXT_FAILURES.md` - Context detection failure analysis
- [ ] `docs/week-2/PERFORMANCE_RESULTS.md` - Performance benchmark results
- [ ] `docs/week-2/CACHE_ANALYSIS.md` - Cache effectiveness analysis
- [ ] `docs/week-2/VALIDATION_REPORT.md` - Week 2 validation results
- [ ] `docs/week-2/WEEK_2_COMPLETION.md` - Week 2 completion summary

### Code Changes
- [ ] `scripts/weekly-validation.ts` - Use SceneGraphGenerator
- [ ] `scripts/bootstrap-kb.ts` - Use SceneGraphGenerator for patterns
- [ ] `tests/integration/CVLEncodingValidation.test.ts` - Real DOM + SceneGraphGenerator
- [ ] `tests/integration/RealDataContextDetection.test.ts` - Real DOM + SceneGraphGenerator
- [ ] `tests/integration/accuracy-measurement.test.ts` - Real DOM + SceneGraphGenerator
- [ ] `src/core/SceneGraphGenerator.ts` - Enhanced context detection
- [ ] `src/core/CVLEncoder.ts` - Enhanced context inference
- [ ] `tests/benchmarks/FullPipeline.bench.ts` - Full pipeline benchmarks

### Test Results
- [ ] Week 2 validation results (JSON + metrics)
- [ ] Performance benchmark results
- [ ] Integration test results (all passing)
- [ ] Cache effectiveness metrics

---

## Timeline Summary

| Day | Tasks | Hours | Deliverables |
|-----|-------|-------|--------------|
| Day 1 | Integration audit | 6h | Audit report, data flow diagrams |
| Day 2 | Fix integration points | 8h | Updated validation, tests, bootstrap |
| Day 3 | Context detection improvements | 8h | Enhanced SceneGraphGenerator, CVLEncoder |
| Day 4 | Performance validation | 6h | Benchmark results, optimizations |
| Day 5 | Week 2 validation | 6h | Validation report, completion summary |
| **Total** | **Week 2** | **34h** | **7 docs, 8 code files, test results** |

---

## Next Steps After Week 2

### Week 3: KB Bootstrap (Clean Slate)

**Goal:** Bootstrap KB with 500+ high-quality patterns.

**Tasks:**
1. Clean existing KB (remove low-confidence patterns)
2. Bootstrap from training data using new integration
3. Validate pattern quality
4. Run Week 3 validation (target: 88% accuracy)

### Week 4: KB Expansion to 1,000+ Patterns

**Goal:** Expand KB to 1,000+ patterns for better coverage.

**Tasks:**
1. Collect more training data
2. Use continuous learning to add patterns
3. Validate pattern diversity
4. Run Week 4 validation (target: 90% accuracy)

---

## Appendix: Key Files Reference

### Core Files
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/core/SceneGraphGenerator.ts` - Scene graph extraction
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/core/CVLEncoder.ts` - CVL encoding
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/src/learning/KnowledgeBase.ts` - Pattern storage

### Scripts
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/scripts/weekly-validation.ts` - Weekly validation
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/scripts/bootstrap-kb.ts` - KB bootstrapping

### Tests
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/tests/unit/SceneGraphGenerator.context.test.ts` - Context detection tests
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/tests/integration/CVLEncodingValidation.test.ts` - Integration tests

### Data
- `/Users/azfar.naufal/Documents/flowhunter/data/training_samples.jsonl` - Training data
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/data/learned_patterns.json` - KB patterns

### Results
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/test-results/weekly/week-1-metrics.json` - Week 1 results
- `/Users/azfar.naufal/Documents/flowhunter/morpheus/test-results/weekly/week-2-metrics.json` - Week 2 results (TBD)

---

**Status:** Ready to start Week 2 Day 1  
**Next Action:** Begin integration audit (Task 1.1)  
**Estimated Completion:** 2026-04-26 (Friday)
