# Benchmarks Directory

Performance benchmarks for MORPHEUS components.

---

## Structure

```
tests/benchmarks/
├── SceneGraphGenerator.bench.ts    # Week 1: SceneGraph generation
├── Week2Integration.bench.ts       # Week 2: Full pipeline integration
└── README.md                        # This file
```

---

## Running Benchmarks

### All Benchmarks
```bash
npm run bench:all
```

### Week 2 Only
```bash
npm run bench:week2
```

### Specific Test
```bash
npm test -- tests/benchmarks/Week2Integration.bench.ts -t "single element"
```

---

## Performance Targets

| Week | Component | Target | Status |
|------|-----------|--------|--------|
| 1 | SceneGraph generation | <0.05ms | ✅ Pass (0.03ms) |
| 1 | CVL encoding | <0.01ms | ✅ Pass (0.005ms) |
| 2 | End-to-end pipeline | <0.1ms | ⏳ Testing |
| 2 | Batch 1000 elements | <100ms | ⏳ Testing |
| 2 | Cache hit rate | >50% | ⏳ Testing |
| 3 | KB lookup | <0.2ms | 📅 Future |
| 3 | Pattern matching | <0.5ms | 📅 Future |

---

## Benchmark Guidelines

### Writing Benchmarks

1. **Use `performance.now()` for timing:**
   ```typescript
   const start = performance.now();
   // ... operation ...
   const end = performance.now();
   const duration = end - start;
   ```

2. **Always warm up before measurement:**
   ```typescript
   // Warm-up
   for (let i = 0; i < 10; i++) {
     operation();
   }
   
   // Measure
   const start = performance.now();
   operation();
   const end = performance.now();
   ```

3. **Calculate statistics:**
   ```typescript
   const durations: number[] = [];
   for (let i = 0; i < 100; i++) {
     const start = performance.now();
     operation();
     const end = performance.now();
     durations.push(end - start);
   }
   
   const avg = durations.reduce((a, b) => a + b) / durations.length;
   const p95 = durations.sort()[Math.floor(durations.length * 0.95)];
   ```

4. **Log results for analysis:**
   ```typescript
   console.log(`Operation: ${duration.toFixed(3)}ms`);
   ```

### Naming Convention

- `*.bench.ts` - Benchmark files
- `describe('Component Benchmarks')` - Top-level suite
- `it('should [action] in <Xms')` - Individual tests

### Performance Assertions

```typescript
// Hard limit
expect(duration).toBeLessThan(0.1);

// Soft limit (warning)
if (duration > 0.08) {
  console.warn('Approaching performance limit');
}
```

---

## jsdom vs Real Browser

### jsdom (Default)
- **Pros:** Fast, no dependencies, CI-friendly
- **Cons:** 2-3x slower than real browsers
- **Use for:** Development, CI/CD

### Real Browser (Playwright)
- **Pros:** Accurate, production-like
- **Cons:** Slower, requires browser
- **Use for:** Final validation, production testing

### Adjusting Targets

| Environment | Multiplier | Example (0.1ms target) |
|-------------|------------|------------------------|
| Chrome/Firefox | 1x | 0.1ms |
| jsdom | 2-3x | 0.2-0.3ms |
| CI/CD | 3-4x | 0.3-0.4ms |

---

## Interpreting Results

### Success ✅
All targets met within tolerance.

### Warning ⚠️
Some targets missed but within 20%.
- Monitor for regressions
- Consider optimization
- Document findings

### Failure ❌
Targets significantly missed (>20%).
- Investigate bottlenecks
- Profile with DevTools
- Optimize before proceeding

---

## Performance Monitoring

### Track Over Time
```bash
# Save results
npm run bench:week2 > results/week2-$(date +%Y%m%d).log

# Compare
diff results/week2-20260415.log results/week2-20260422.log
```

### Regression Detection
```bash
# CI/CD pipeline
npm run bench:all || exit 1
```

---

## Optimization Tips

### SceneGraph Generation
- Cache parent lookups (WeakMap)
- Limit ancestor traversal depth
- Batch style computations

### CVL Encoding
- Use Map for O(1) token lookups
- Avoid regex when possible
- Cache token mappings

### Cache Effectiveness
- Use WeakMap for automatic GC
- Verify element identity
- Monitor hit rate

---

## Documentation

- `docs/WEEK_2_BENCHMARKS.md` - Full benchmark documentation
- `docs/WEEK_2_QUICK_START.md` - Quick reference guide
- `docs/WEEK_2_RESULTS_TEMPLATE.md` - Results template

---

## Future Benchmarks

### Week 3: Knowledge Base
- KB lookup performance
- Pattern matching speed
- Index effectiveness

### Week 4: Claude Integration
- API call latency
- Learning loop performance
- Confidence estimation

### Week 5: Full Pipeline
- End-to-end classification
- Real-world scenarios
- Production load testing
