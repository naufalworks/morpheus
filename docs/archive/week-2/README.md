# Week 2: SceneGraphGenerator Integration with CVLEncoder

**Status:** Ready to Start  
**Start Date:** 2026-04-22  
**Target Completion:** 2026-04-26  
**Duration:** 5 days (34 hours)

---

## Quick Links

- [Implementation Plan](../WEEK_2_IMPLEMENTATION_PLAN.md) - Detailed 5-day plan
- [Week 1 Progress](../week-1/WEEK_1_PROGRESS.md) - Previous week summary
- [Validation Dashboard](../../test-results/weekly/README.md) - Metrics tracking

---

## Week 2 Goals

### Primary Goals
1. **Complete Integration:** Ensure SceneGraphGenerator → CVLEncoder data flow works end-to-end
2. **Fix Context Detection:** Achieve 80%+ X.FTR usage (currently 0%)
3. **Improve Accuracy:** Reach 85% overall accuracy (currently 76.7%)
4. **Validate Performance:** Maintain <0.2ms per element latency

### Success Metrics
- ✅ Overall accuracy ≥ 85%
- ✅ X.FTR usage ≥ 70% (stretch: 80%)
- ✅ X.NAV usage ≥ 80% (stretch: 90%)
- ✅ All integration tests passing
- ✅ Performance <0.2ms per element

---

## Daily Schedule

### Day 1: Integration Audit (6 hours)
- Audit SceneGraphGenerator callers
- Audit CVLEncoder callers
- Document data flow
- Identify integration gaps

**Deliverables:**
- `INTEGRATION_AUDIT.md`
- `DATA_FLOW.md`

### Day 2: Fix Integration Points (8 hours)
- Fix weekly-validation.ts to use SceneGraphGenerator
- Fix integration tests to use real DOM
- Fix bootstrap-kb.ts pattern creation

**Deliverables:**
- Updated validation script
- Updated integration tests
- Updated bootstrap script

### Day 3: Context Detection Improvements (8 hours)
- Analyze context detection failures
- Enhance detectContainerType() logic
- Enhance CVLEncoder context inference

**Deliverables:**
- `CONTEXT_FAILURES.md`
- Enhanced SceneGraphGenerator
- Enhanced CVLEncoder

### Day 4: Performance Validation (6 hours)
- Run performance benchmarks
- Optimize bottlenecks
- Analyze cache effectiveness

**Deliverables:**
- `PERFORMANCE_RESULTS.md`
- `CACHE_ANALYSIS.md`
- Optimized code

### Day 5: Week 2 Validation (6 hours)
- Run Week 2 validation
- Analyze results
- Compare with Week 1
- Document completion

**Deliverables:**
- `VALIDATION_REPORT.md`
- `WEEK_2_COMPLETION.md`
- Week 2 metrics JSON

---

## Current State (Week 1 Results)

### Metrics
- **Overall Accuracy:** 76.7% (target: 85%, gap: -8.3%)
- **X.FTR Usage:** 0% (target: 80%, gap: -80%)
- **X.HDR Usage:** 100% (1 sample only)
- **X.NAV Usage:** 54.8% (target: 90%, gap: -35.2%)
- **Avg Latency:** 0.178ms (target: <0.2ms, ✅)
- **KB Hit Rate:** 100% (✅)

### Top Errors
1. menu → search (12 errors)
2. submit → accept (5 errors)
3. signup → login (2 errors)
4. close → submit (3 errors)

### Root Causes Identified
1. **X.FTR = 0%:** Validation script creates mock SceneGraphs without `containerType`
2. **X.NAV = 54.8%:** Navigation detection needs better keyword matching
3. **menu → search errors:** Text-based classification confusion
4. **submit → accept errors:** Similar button types, need better context

---

## Integration Gaps

### Gap 1: Validation Script
**Issue:** `weekly-validation.ts` creates mock SceneGraphs instead of using SceneGraphGenerator.

**Impact:** New fields (`containerType`, `parentChain`) are not populated.

**Fix:** Create real DOM elements and use SceneGraphGenerator.

### Gap 2: Integration Tests
**Issue:** Tests create mock SceneGraphs without parent structure.

**Impact:** Context detection cannot be tested properly.

**Fix:** Create real DOM with parent containers.

### Gap 3: Bootstrap Script
**Issue:** May not use SceneGraphGenerator for pattern creation.

**Impact:** KB patterns lack proper context information.

**Fix:** Use SceneGraphGenerator when bootstrapping from training data.

---

## Files to Modify

### Scripts (3 files)
- `scripts/weekly-validation.ts` - Use SceneGraphGenerator
- `scripts/bootstrap-kb.ts` - Use SceneGraphGenerator for patterns
- `scripts/measure-accuracy.ts` - Use SceneGraphGenerator

### Tests (3 files)
- `tests/integration/CVLEncodingValidation.test.ts`
- `tests/integration/RealDataContextDetection.test.ts`
- `tests/integration/accuracy-measurement.test.ts`

### Core (2 files)
- `src/core/SceneGraphGenerator.ts` - Enhanced context detection
- `src/core/CVLEncoder.ts` - Enhanced context inference

### New Files (1 file)
- `tests/benchmarks/FullPipeline.bench.ts` - Full pipeline benchmarks

---

## Risk Management

### High Risk: Training Data Limitations
**Mitigation:** Create synthetic parent structures, accept 70% X.FTR usage.

### Medium Risk: Performance Regression
**Mitigation:** Use WeakMap caching, limit sample size, run in parallel.

### Medium Risk: Integration Complexity
**Mitigation:** Update incrementally, run tests after each change.

### Low Risk: Context Detection Edge Cases
**Mitigation:** Use priority order, add confidence scoring.

---

## Progress Tracking

Track daily progress in this directory:
- `DAY_1_INTEGRATION_AUDIT.md`
- `DAY_2_INTEGRATION_FIXES.md`
- `DAY_3_CONTEXT_IMPROVEMENTS.md`
- `DAY_4_PERFORMANCE_VALIDATION.md`
- `DAY_5_WEEK_2_VALIDATION.md`

---

## Next Steps

1. **Start Day 1:** Run integration audit
2. **Create audit report:** Document all integration points
3. **Identify gaps:** List missing connections
4. **Plan fixes:** Prioritize changes for Day 2

**Command to start:**
```bash
cd /Users/azfar.naufal/Documents/flowhunter/morpheus
# Review implementation plan
cat docs/WEEK_2_IMPLEMENTATION_PLAN.md
# Start Day 1 audit
```

---

**Last Updated:** 2026-04-22  
**Status:** Ready to Start  
**Next Action:** Begin Day 1 Integration Audit
