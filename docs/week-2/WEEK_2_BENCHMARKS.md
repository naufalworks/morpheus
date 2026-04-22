# Week 2 Integration Benchmarks

**Date:** 2026-04-22  
**Status:** Ready for Week 2 Testing  
**Purpose:** Validate SceneGraphGenerator → CVLEncoder integration performance

---

## Overview

Week 2 focuses on full integration testing of the SceneGraphGenerator → CVLEncoder pipeline. This document defines the benchmark suite, performance targets, methodology, and how to interpret results.

**Key Goal:** Ensure end-to-end pipeline meets <0.1ms per element target.

---

## Performance Targets

### Primary Targets

| Metric | Target | Rationale |
|--------|--------|-----------|
| Single element end-to-end | <0.1ms | Real-time UI classification requirement |
| Batch 1000 elements | <100ms | Bulk processing efficiency |
| Cache hit rate | >50% | Typical web page has repeated patterns |
| Context detection overhead | <0.2ms | Allow extra time for DOM traversal |
| Memory usage | <10MB for 10,000 elements | Scalability requirement |
| Throughput | >10,000 elements/second | Production load handling |

### Component Breakdown

| Component | Target | Current (Week 1) |
|-----------|--------|------------------|
| SceneGraph generation | <0.05ms | 0.03ms (✓) |
| CVL encoding | <0.01ms | 0.005ms (✓) |
| Context detection | <0.04ms | 0.02ms (✓) |
| Total pipeline | <0.1ms | TBD |

---

## Benchmark Suite

### 1. End-to-End Performance

**File:** `tests/benchmarks/Week2Integration.bench.ts`

**Tests:**
- Single element processing (<0.1ms)
- Batch 1000 elements (<100ms)
- Throughput measurement (>10,000 elements/second)

**Example:**
```typescript
const start = performance.now();
const sceneGraph = generator.generate(element);
const cvl = encoder.encode(sceneGraph);
const end = performance.now();

expect(end - start).toBeLessThan(0.1);
```

### 2. Cache Effectiveness

**Tests:**
- Cache hit rate (>50%)
- Mixed hit/miss patterns
- Cache speedup measurement

**Methodology:**
1. Create elements with 50% duplicates
2. First pass: populate cache
3. Second pass: measure cache hits
4. Verify cache hits <0.01ms

**Expected Results:**
- Cache miss: ~0.05ms
- Cache hit: ~0.005ms
- Speedup: 10x

### 3. Context Detection Performance

**Tests:**
- Simple context detection (<0.2ms)
- Nested context detection (<0.2ms)
- Context accuracy validation

**Scenarios:**
- Footer links
- Form buttons
- Navigation menus
- Modal dialogs
- Nested contexts (nav > form > button)

### 4. Memory Efficiency

**Tests:**
- 10,000 elements memory usage (<10MB)
- WeakMap garbage collection
- Memory leak detection

**Methodology:**
1. Measure heap size before processing
2. Process 10,000 elements
3. Measure heap size after
4. Calculate memory per element

**Note:** Requires Chrome with `--enable-precise-memory-info` flag.

### 5. Performance Statistics

**Tests:**
- Detailed metrics (min, avg, p50, p95, p99, max)
- Component breakdown (SceneGraph vs CVL)
- Regression detection

**Output Example:**
```
End-to-End Performance (100 elements):
  Min: 0.012ms
  Avg: 0.045ms
  P50: 0.042ms
  P95: 0.078ms
  P99: 0.095ms
  Max: 0.120ms
```

### 6. Real-World Scenarios

**Tests:**
- Login form (4 elements)
- Navigation menu (5 elements)
- Complex dashboard (12+ elements)

**Purpose:** Validate performance on actual UI patterns.

### 7. Regression Detection

**Tests:**
- Week 1 baseline comparison
- CVL encoding overhead measurement
- Performance degradation detection

**Baseline (Week 1):**
- SceneGraph: 0.03ms
- CVL: 0.005ms
- Total: 0.035ms

---

## Running Benchmarks

### Quick Run

```bash
cd /Users/azfar.naufal/Documents/flowhunter/morpheus
npm test -- tests/benchmarks/Week2Integration.bench.ts
```

### With Detailed Output

```bash
npm test -- tests/benchmarks/Week2Integration.bench.ts --verbose
```

### Real Browser Testing

For accurate performance measurement, run in real browser:

```bash
# Install Playwright if not already installed
npm install -D playwright

# Run benchmarks in real browser
npx playwright test tests/benchmarks/Week2Integration.bench.ts
```

### Continuous Monitoring

```bash
# Run benchmarks on every change
npm test -- tests/benchmarks/Week2Integration.bench.ts --watch
```

---

## Interpreting Results

### Success Criteria

✅ **Pass:** All targets met
- Single element: <0.1ms
- Batch 1000: <100ms
- Cache hit rate: >50%
- Throughput: >10,000/sec

⚠️ **Warning:** Some targets missed but within 20%
- Single element: 0.1-0.12ms
- Batch 1000: 100-120ms
- Cache hit rate: 40-50%

❌ **Fail:** Targets significantly missed
- Single element: >0.12ms
- Batch 1000: >120ms
- Cache hit rate: <40%

### Performance Analysis

**If targets are missed:**

1. **Check jsdom vs real browser:**
   - jsdom is slower than real browsers
   - Run in Chrome/Firefox for accurate measurement
   - jsdom results should be 2-3x slower

2. **Identify bottlenecks:**
   - SceneGraph generation slow? → Optimize DOM traversal
   - CVL encoding slow? → Optimize token matching
   - Context detection slow? → Optimize ancestor traversal

3. **Profile with Chrome DevTools:**
   ```javascript
   console.profile('morpheus');
   const sceneGraph = generator.generate(element);
   const cvl = encoder.encode(sceneGraph);
   console.profileEnd('morpheus');
   ```

4. **Check cache effectiveness:**
   - Low cache hit rate? → Verify WeakMap usage
   - Cache not working? → Check element identity

### Common Issues

**Issue:** Tests fail in jsdom but pass in browser
- **Cause:** jsdom performance overhead
- **Solution:** Use real browser for accurate benchmarks

**Issue:** High variance in results
- **Cause:** Garbage collection, background tasks
- **Solution:** Run multiple iterations, use median

**Issue:** Memory test fails
- **Cause:** `performance.memory` not available
- **Solution:** Run Chrome with `--enable-precise-memory-info`

**Issue:** Cache not effective
- **Cause:** Elements recreated instead of reused
- **Solution:** Verify element identity with WeakMap

---

## jsdom vs Real Browser

### Performance Differences

| Metric | jsdom | Chrome | Firefox |
|--------|-------|--------|---------|
| DOM access | 2-3x slower | Baseline | Similar to Chrome |
| Style computation | 5-10x slower | Baseline | Similar to Chrome |
| Layout calculation | Not available | Baseline | Similar to Chrome |
| Overall | 2-3x slower | Baseline | Similar to Chrome |

### When to Use Each

**jsdom (CI/CD):**
- ✅ Fast test execution
- ✅ No browser dependencies
- ✅ Easy automation
- ❌ Less accurate performance
- ❌ No real layout/rendering

**Real Browser (Validation):**
- ✅ Accurate performance
- ✅ Real layout/rendering
- ✅ Production-like environment
- ❌ Slower test execution
- ❌ Requires browser installation

### Recommendation

1. **Development:** Use jsdom for fast iteration
2. **Validation:** Use real browser for final validation
3. **CI/CD:** Use jsdom with relaxed targets (2-3x)
4. **Production:** Monitor real browser performance

---

## Performance Dashboard

### Week 1 Baseline

| Component | Target | Actual | Status |
|-----------|--------|--------|--------|
| SceneGraph | <0.05ms | 0.03ms | ✅ Pass |
| CVL Encoding | <0.01ms | 0.005ms | ✅ Pass |
| Context Detection | <0.04ms | 0.02ms | ✅ Pass |

### Week 2 Targets

| Metric | Target | Actual | Status |
|--------|--------|--------|--------|
| End-to-End | <0.1ms | TBD | ⏳ Pending |
| Batch 1000 | <100ms | TBD | ⏳ Pending |
| Cache Hit Rate | >50% | TBD | ⏳ Pending |
| Throughput | >10,000/sec | TBD | ⏳ Pending |
| Memory | <10MB | TBD | ⏳ Pending |

### Week 3+ Trends

Track performance over time to detect regressions:

```
Week 1: 0.035ms (baseline)
Week 2: TBD
Week 3: TBD
Week 4: TBD
```

---

## Benchmark Methodology

### Timing Measurement

**Use `performance.now()` for high precision:**
```typescript
const start = performance.now();
// ... operation ...
const end = performance.now();
const duration = end - start; // milliseconds with microsecond precision
```

**Avoid `Date.now()`:**
- Only millisecond precision
- Subject to system clock changes

### Statistical Analysis

**Always calculate:**
- Min, Max, Average
- Median (P50)
- P95, P99 (tail latency)

**Why P95/P99 matter:**
- Average can hide outliers
- P95 = 95% of requests faster than this
- P99 = 99% of requests faster than this
- Production SLAs often use P95/P99

### Sample Size

**Minimum samples:**
- Quick test: 10 iterations
- Validation: 100 iterations
- Production: 1000+ iterations

**Why:**
- Reduce variance
- Detect outliers
- Statistical significance

### Warm-up

**Always warm up before measurement:**
```typescript
// Warm-up (not measured)
for (let i = 0; i < 10; i++) {
  generator.generate(element);
}

// Actual measurement
const start = performance.now();
for (let i = 0; i < 100; i++) {
  generator.generate(element);
}
const end = performance.now();
```

**Why:**
- JIT compilation
- Cache warming
- GC stabilization

---

## Performance Regression Detection

### Automated Checks

**Add to CI/CD:**
```bash
# Run benchmarks
npm test -- tests/benchmarks/Week2Integration.bench.ts

# Check for regressions
if [ $? -ne 0 ]; then
  echo "Performance regression detected!"
  exit 1
fi
```

### Manual Review

**Weekly performance review:**
1. Run full benchmark suite
2. Compare with previous week
3. Investigate any regressions >10%
4. Document findings

### Performance Budget

**Set hard limits:**
- Single element: 0.1ms (hard limit)
- Batch 1000: 100ms (hard limit)
- Memory: 10MB (hard limit)

**Fail build if exceeded.**

---

## Optimization Strategies

### If SceneGraph is slow:

1. **Reduce DOM traversals:**
   - Cache parent lookups
   - Use WeakMap for container types
   - Limit ancestor traversal depth

2. **Optimize style computation:**
   - Cache computed styles
   - Use getComputedStyle() sparingly
   - Batch style reads

3. **Reduce allocations:**
   - Reuse objects
   - Use object pools
   - Avoid unnecessary arrays

### If CVL Encoding is slow:

1. **Optimize token matching:**
   - Use Map for O(1) lookups
   - Avoid regex when possible
   - Cache token mappings

2. **Reduce string operations:**
   - Use array join instead of concatenation
   - Avoid unnecessary toLowerCase()
   - Cache normalized strings

3. **Optimize token ordering:**
   - Use fixed order (no sorting)
   - Pre-compute category order
   - Avoid array operations

### If Cache is ineffective:

1. **Verify WeakMap usage:**
   - Check element identity
   - Ensure elements not recreated
   - Test cache hit rate

2. **Optimize cache key:**
   - Use element reference (not attributes)
   - Avoid serialization
   - Keep keys simple

3. **Monitor cache size:**
   - WeakMap allows GC
   - No manual cleanup needed
   - Check memory usage

---

## Next Steps

### Week 2 Tasks

1. **Run benchmark suite:**
   - Execute all tests
   - Record baseline results
   - Document findings

2. **Analyze results:**
   - Compare with targets
   - Identify bottlenecks
   - Plan optimizations

3. **Optimize if needed:**
   - Focus on biggest bottlenecks
   - Measure impact of each change
   - Re-run benchmarks

4. **Document results:**
   - Update performance dashboard
   - Record optimization decisions
   - Share findings with team

### Week 3 Preparation

1. **Knowledge Base integration:**
   - Add KB lookup benchmarks
   - Target: <0.2ms KB lookup
   - Measure cache effectiveness

2. **Pattern matching:**
   - Add fuzzy matching benchmarks
   - Target: <0.5ms pattern match
   - Test with 1000+ patterns

3. **End-to-end pipeline:**
   - SceneGraph → CVL → KB → Result
   - Target: <0.5ms total
   - 90% KB hit rate

---

## References

### Related Documents

- `CLAUDE.md` - Project architecture
- `WEEK_1_DAY_4_COMPLETE.md` - Week 1 results
- `PHASE1_COMPLETION_SUMMARY.md` - Phase 1 summary

### Code Files

- `src/core/SceneGraphGenerator.ts` - Scene graph generation
- `src/core/CVLEncoder.ts` - CVL encoding
- `tests/benchmarks/SceneGraphGenerator.bench.ts` - Week 1 benchmarks
- `tests/benchmarks/Week2Integration.bench.ts` - Week 2 benchmarks (new)

### Performance Tools

- Chrome DevTools Profiler
- Node.js `--prof` flag
- `performance.now()` API
- `performance.memory` API (Chrome only)

---

## Conclusion

Week 2 benchmarks validate the full SceneGraphGenerator → CVLEncoder integration. Success means:

✅ End-to-end pipeline <0.1ms  
✅ Batch processing efficient  
✅ Cache working effectively  
✅ Memory usage reasonable  
✅ Ready for Week 3 KB integration

**Next:** Run benchmarks and document results in `WEEK_2_COMPLETE.md`.
