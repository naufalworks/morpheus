# Knowledge Base Rebuild Strategy

**Date:** 2026-04-22  
**Status:** Design Phase  
**Target:** 92%+ accuracy, 2-3 weeks completion

---

## Executive Summary

**Current State:**
- KB has only 2 patterns (critically low)
- Both patterns lack context tokens (X.*)
- Average confidence: 0.925 (acceptable)
- No conflicting patterns detected
- Token count: 2 per pattern (too sparse, target: 4-6)

**Problem:** KB is essentially empty and patterns are too generic without context awareness.

**Recommended Approach:** **Option A - Clean Slate** (with validation bootstrap)

**Rationale:**
1. Only 2 patterns exist - minimal loss from clean slate
2. Both patterns lack context tokens (critical for accuracy)
3. Token sequences too short (2 tokens vs target 4-6)
4. Fresh start ensures consistent quality standards
5. 226 validation+test samples available for bootstrap

---

## Current KB Quality Analysis

### Pattern Inventory

| CVL | Label | Confidence | Usage | Confirmations | Has Context | Token Count | Quality Score |
|-----|-------|------------|-------|---------------|-------------|-------------|---------------|
| E.BTN T.LOG | login_button | 0.95 | 2 | 3 | ❌ | 2 | 3/7 |
| E.BTN T.SUB | submit_button | 0.90 | 1 | 2 | ❌ | 2 | 2/7 |

### Quality Issues Identified

1. **Missing Context Tokens (100% of patterns)**
   - No X.* tokens (X.FRM, X.HDR, X.NAV, etc.)
   - Cannot distinguish same element in different contexts
   - Example: "E.BTN T.LOG" could be in form, modal, or header

2. **Insufficient Token Density**
   - Average: 2 tokens per pattern
   - Target: 4-6 tokens per pattern
   - Missing: Color (C.*), Shape (S.*), Size (Z.*), Action (A.*)

3. **Low Usage Counts**
   - Pattern 1: 2 uses
   - Pattern 2: 1 use
   - Insufficient validation in production

4. **Generic Patterns**
   - "E.BTN T.LOG" too broad (login button anywhere)
   - Should be: "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM"

### Available Training Data

- **Training:** 181 samples
- **Validation:** 45 samples  
- **Test:** 2 samples
- **Total:** 228 samples

**Label Distribution (Validation Set):**
1. menu: 21 samples (47%)
2. search: 9 samples (20%)
3. submit: 5 samples (11%)
4. signup: 4 samples (9%)
5. login: 3 samples (7%)
6. Other: 3 samples (7%) - accept, cart, close

---

## Recommended Strategy: Option A - Clean Slate

### Why Clean Slate?

**Pros:**
- ✅ Only 2 patterns to lose (minimal impact)
- ✅ Ensures consistent quality from start
- ✅ All patterns will have context tokens
- ✅ All patterns will have 4-6 token density
- ✅ Clean architecture, no legacy issues
- ✅ Faster than selective cleanup (no manual review)

**Cons:**
- ❌ Loses 2 existing patterns (acceptable - they're low quality)
- ❌ Requires re-learning common patterns (mitigated by bootstrap)

**Decision:** Clean slate is optimal given minimal existing knowledge.

---

## Pattern Quality Criteria

### High-Quality Pattern Requirements

```typescript
interface QualityPattern {
  // Confidence & Validation
  confidence: number;        // ≥ 0.90 (required)
  confirmations: number;     // ≥ 2 (required)
  usageCount: number;        // ≥ 3 (after 1 week)
  
  // Token Requirements
  hasElementToken: boolean;  // E.* (required)
  hasTextToken: boolean;     // T.* (required for buttons/links)
  hasContextToken: boolean;  // X.* (required)
  tokenCount: number;        // ≥ 4 tokens (required)
  
  // Quality Checks
  noConflicts: boolean;      // No other patterns with same CVL
  hasSceneGraph: boolean;    // Full scene graph stored
  hasDomain: boolean;        // Domain recorded
}
```

### Quality Scoring System

**Score Components (0-10 scale):**
1. Confidence ≥ 0.95: +2 points
2. Confirmations ≥ 3: +1 point
3. Usage ≥ 5: +1 point
4. Has context token: +2 points (critical)
5. Token count ≥ 4: +2 points
6. Has text token (for interactive elements): +1 point
7. No conflicts: +1 point

**Quality Tiers:**
- **Excellent:** 8-10 points (keep always)
- **Good:** 6-7 points (keep, monitor)
- **Fair:** 4-5 points (review after 1 month)
- **Poor:** 0-3 points (remove immediately)

**Current Patterns:**
- Pattern 1 (login_button): 3/10 (Poor)
- Pattern 2 (submit_button): 2/10 (Poor)

---

## Three-Phase Learning Pipeline

### Phase 1: Bootstrap (Week 1)

**Goal:** Build foundation with 200+ high-quality patterns from ground truth

**Data Source:** 226 validation+test samples (45 val + 181 train subset)

**Process:**
1. **Day 1-2: Data Preparation**
   - Extract 200 diverse samples from training/validation data
   - Ensure label distribution matches production (menu, search, login, etc.)
   - Create mock scene graphs from available metadata

2. **Day 3-4: Pattern Generation**
   - Generate CVL sequences with full token density (4-6 tokens)
   - Ensure all patterns have context tokens (X.*)
   - Set confidence = 0.95 (ground truth)
   - Set confirmations = 5 (bootstrap validation)

3. **Day 5: Validation**
   - Test on 45 validation samples
   - Target: 90%+ accuracy
   - Fix any encoding issues

4. **Day 6-7: Quality Assurance**
   - Check for conflicts (same CVL, different labels)
   - Verify token density (avg 4-6 tokens)
   - Verify 100% have context tokens
   - Document pattern coverage by label

**Deliverables:**
- 200+ high-quality patterns
- 90%+ accuracy on validation set
- Zero conflicts
- 100% context token coverage

**Success Criteria:**
- ✅ 200+ patterns in KB
- ✅ 90%+ accuracy on 45 validation samples
- ✅ Average token count: 4-6
- ✅ 100% patterns have X.* token
- ✅ Zero conflicting patterns

### Phase 2: Expansion (Week 2-3)

**Goal:** Expand to 1,000+ patterns through production learning

**Data Source:** 50+ diverse websites (real-world usage)

**Process:**
1. **Week 2: Controlled Expansion**
   - Deploy to 10% of traffic
   - Run on 20 diverse websites
   - Learn new patterns with Claude API (confidence < 0.85)
   - Apply quality filters (confidence ≥ 0.90)
   - Target: 500 patterns

2. **Week 3: Full Expansion**
   - Deploy to 50% of traffic
   - Run on 50+ websites
   - Continue learning with Claude API
   - Monitor KB hit rate (target: 70%+)
   - Target: 1,000+ patterns

**Quality Filters:**
- Confidence ≥ 0.90 (reject lower)
- Token count ≥ 4 (reject sparse patterns)
- Must have context token (X.*)
- No conflicts with existing patterns

**Monitoring:**
- KB hit rate (target: 70%+ by end of week 3)
- Average confidence (target: 0.92+)
- Pattern growth rate (target: 50-100/day)
- Conflict detection (target: 0 conflicts)

**Deliverables:**
- 1,000+ patterns in KB
- 91%+ accuracy on 500 diverse samples
- 70%+ KB hit rate
- Conflict resolution process

**Success Criteria:**
- ✅ 1,000+ patterns in KB
- ✅ 91%+ accuracy on 500 samples
- ✅ 70%+ KB hit rate
- ✅ < 5 conflicts (resolved)
- ✅ Average confidence: 0.92+

### Phase 3: Refinement (Week 4)

**Goal:** Achieve 92%+ accuracy through refinement

**Process:**
1. **Day 1-2: Conflict Resolution**
   - Identify conflicting patterns (same CVL, different labels)
   - Manual review with domain experts
   - Keep highest confidence pattern
   - Add distinguishing tokens to others

2. **Day 3-4: Low-Usage Cleanup**
   - Remove patterns with usage < 3 after 1 month
   - Remove patterns with confidence < 0.90
   - Remove patterns without context tokens (should be 0)

3. **Day 5-6: Accuracy Validation**
   - Test on 1,000 diverse samples
   - Measure accuracy by label category
   - Identify weak categories (< 90% accuracy)
   - Add targeted patterns for weak categories

4. **Day 7: Final Validation**
   - Full test on 1,000+ samples
   - Target: 92%+ overall accuracy
   - Document coverage gaps
   - Plan for continuous improvement

**Deliverables:**
- 92%+ accuracy on 1,000 samples
- Zero conflicts
- Documented coverage by label
- Continuous improvement plan

**Success Criteria:**
- ✅ 92%+ accuracy on 1,000 samples
- ✅ Zero conflicting patterns
- ✅ 90%+ accuracy per label category
- ✅ 80%+ KB hit rate
- ✅ Average confidence: 0.93+

---

## Validation Checkpoints

### Checkpoint 1: After Bootstrap (Week 1)
- **Metric:** Accuracy on 45 validation samples
- **Target:** 90%+
- **Action if failed:** Review CVL encoding logic, fix token generation

### Checkpoint 2: After Expansion (Week 3)
- **Metric:** Accuracy on 500 diverse samples
- **Target:** 91%+
- **Action if failed:** Increase confidence threshold, add more bootstrap patterns

### Checkpoint 3: After Refinement (Week 4)
- **Metric:** Accuracy on 1,000 diverse samples
- **Target:** 92%+
- **Action if failed:** Manual pattern review, add targeted patterns for weak categories

### Continuous Monitoring
- **Daily:** KB hit rate, pattern growth, conflict detection
- **Weekly:** Accuracy by label category, confidence distribution
- **Monthly:** Usage-based cleanup, pattern quality audit

---

## Risk Mitigation

### Risk 1: Accuracy Below 92%
**Probability:** Medium  
**Impact:** High  
**Mitigation:**
- Increase bootstrap patterns to 300+
- Add more context tokens (X.*)
- Manual review of misclassified samples
- Increase confidence threshold to 0.92

### Risk 2: Too Many Conflicts
**Probability:** Low  
**Impact:** Medium  
**Mitigation:**
- Strict conflict detection during learning
- Reject patterns with CVL conflicts
- Add distinguishing tokens automatically
- Manual review process for conflicts

### Risk 3: Low KB Hit Rate (< 70%)
**Probability:** Medium  
**Impact:** Medium  
**Mitigation:**
- Add more diverse bootstrap patterns
- Lower confidence threshold to 0.85 (more learning)
- Expand to more websites faster
- Fuzzy matching improvements

### Risk 4: Pattern Quality Degradation
**Probability:** Low  
**Impact:** High  
**Mitigation:**
- Automated quality checks on every pattern
- Reject patterns below quality threshold
- Monthly quality audits
- Rollback mechanism (see below)

---

## Rollback Strategy

### Backup Points
1. **Pre-rebuild:** Current KB (2 patterns) - saved as `learned_patterns.backup.json`
2. **Post-bootstrap:** Week 1 KB (200 patterns) - saved as `learned_patterns.week1.json`
3. **Post-expansion:** Week 3 KB (1,000 patterns) - saved as `learned_patterns.week3.json`
4. **Post-refinement:** Week 4 KB (final) - saved as `learned_patterns.final.json`

### Rollback Triggers
- Accuracy drops below 85% on validation set
- KB hit rate drops below 50%
- More than 10 conflicting patterns detected
- System latency exceeds 1ms (KB lookup issue)

### Rollback Process
1. Stop learning pipeline
2. Restore previous backup
3. Analyze failure cause
4. Fix issue in staging environment
5. Resume from last good checkpoint

### Incremental Deployment
- **Week 1:** 0% traffic (offline bootstrap)
- **Week 2:** 10% traffic (controlled expansion)
- **Week 3:** 50% traffic (full expansion)
- **Week 4:** 100% traffic (production)

**Rollback at each stage if:**
- Accuracy < 90% (Week 2)
- Accuracy < 91% (Week 3)
- Accuracy < 92% (Week 4)

---

## Timeline Breakdown

### Week 1: Bootstrap (Days 1-7)
- **Day 1-2:** Data preparation (200 samples)
- **Day 3-4:** Pattern generation with full tokens
- **Day 5:** Validation (90%+ accuracy target)
- **Day 6-7:** Quality assurance and documentation
- **Deliverable:** 200+ high-quality patterns

### Week 2: Controlled Expansion (Days 8-14)
- **Day 8-9:** Deploy to 10% traffic, 10 websites
- **Day 10-11:** Monitor and learn (target: 300 patterns)
- **Day 12-13:** Expand to 20 websites (target: 500 patterns)
- **Day 14:** Checkpoint validation (91%+ accuracy)
- **Deliverable:** 500+ patterns, 70%+ KB hit rate

### Week 3: Full Expansion (Days 15-21)
- **Day 15-16:** Deploy to 50% traffic, 30 websites
- **Day 17-18:** Continue learning (target: 800 patterns)
- **Day 19-20:** Expand to 50 websites (target: 1,000 patterns)
- **Day 21:** Checkpoint validation (91%+ accuracy)
- **Deliverable:** 1,000+ patterns, 75%+ KB hit rate

### Week 4: Refinement (Days 22-28)
- **Day 22-23:** Conflict resolution
- **Day 24-25:** Low-usage cleanup
- **Day 26-27:** Accuracy validation (1,000 samples)
- **Day 28:** Final validation and documentation
- **Deliverable:** 92%+ accuracy, production-ready KB

**Total Duration:** 28 days (4 weeks)

---

## Expected Outcomes

### Quantitative Targets

| Metric | Current | Week 1 | Week 2 | Week 3 | Week 4 | Target |
|--------|---------|--------|--------|--------|--------|--------|
| Pattern Count | 2 | 200 | 500 | 1,000 | 1,000+ | 1,000+ |
| Accuracy | N/A | 90% | 91% | 91% | 92% | 92%+ |
| KB Hit Rate | N/A | N/A | 70% | 75% | 80% | 80%+ |
| Avg Confidence | 0.925 | 0.95 | 0.92 | 0.92 | 0.93 | 0.92+ |
| Avg Token Count | 2 | 5 | 5 | 5 | 5 | 4-6 |
| Context Token % | 0% | 100% | 100% | 100% | 100% | 100% |
| Conflicts | 0 | 0 | < 5 | < 5 | 0 | 0 |

### Qualitative Outcomes

1. **High-Quality Patterns**
   - All patterns have context tokens (X.*)
   - All patterns have 4-6 token density
   - All patterns validated with confidence ≥ 0.90

2. **Production-Ready KB**
   - 92%+ accuracy on diverse samples
   - 80%+ KB hit rate (fast classification)
   - Zero conflicting patterns
   - Comprehensive label coverage

3. **Continuous Learning**
   - Automated quality filters
   - Conflict detection and resolution
   - Usage-based cleanup
   - Monthly quality audits

4. **Documentation**
   - Pattern coverage by label
   - Accuracy by category
   - Known limitations
   - Continuous improvement plan

---

## Implementation Checklist

### Pre-Rebuild (Day 0)
- [ ] Backup current KB to `learned_patterns.backup.json`
- [ ] Document current state (2 patterns, quality scores)
- [ ] Prepare 200 bootstrap samples from training data
- [ ] Review CVL encoding logic for context tokens

### Week 1: Bootstrap
- [ ] Generate 200+ patterns with full token density
- [ ] Verify 100% have context tokens (X.*)
- [ ] Verify average token count: 4-6
- [ ] Test on 45 validation samples (90%+ accuracy)
- [ ] Save checkpoint: `learned_patterns.week1.json`

### Week 2: Controlled Expansion
- [ ] Deploy to 10% traffic
- [ ] Run on 20 diverse websites
- [ ] Monitor KB hit rate (target: 70%+)
- [ ] Apply quality filters (confidence ≥ 0.90)
- [ ] Checkpoint validation (91%+ accuracy)
- [ ] Save checkpoint: `learned_patterns.week2.json`

### Week 3: Full Expansion
- [ ] Deploy to 50% traffic
- [ ] Run on 50+ websites
- [ ] Monitor pattern growth (target: 1,000+)
- [ ] Detect and resolve conflicts
- [ ] Checkpoint validation (91%+ accuracy)
- [ ] Save checkpoint: `learned_patterns.week3.json`

### Week 4: Refinement
- [ ] Resolve all conflicts (target: 0)
- [ ] Remove low-usage patterns (usage < 3)
- [ ] Test on 1,000 diverse samples (92%+ accuracy)
- [ ] Document coverage by label
- [ ] Save final: `learned_patterns.final.json`
- [ ] Deploy to 100% traffic

### Post-Deployment
- [ ] Monitor accuracy daily (target: 92%+)
- [ ] Monitor KB hit rate (target: 80%+)
- [ ] Monthly quality audits
- [ ] Continuous improvement plan

---

## Success Metrics

### Primary Metrics
1. **Accuracy:** 92%+ on 1,000 diverse samples
2. **KB Hit Rate:** 80%+ (fast classification without Claude)
3. **Pattern Count:** 1,000+ high-quality patterns
4. **Conflicts:** 0 conflicting patterns

### Secondary Metrics
1. **Average Confidence:** 0.93+
2. **Token Density:** 4-6 tokens per pattern
3. **Context Token Coverage:** 100%
4. **Label Coverage:** 90%+ accuracy per category

### Operational Metrics
1. **Latency:** < 0.5ms average (KB lookup)
2. **Claude API Calls:** < 20% (after Week 3)
3. **Storage Size:** < 10MB (1,000 patterns)
4. **Learning Rate:** 50-100 patterns/day (Week 2-3)

---

## Next Steps

1. **Immediate (Day 0):**
   - Review and approve this strategy
   - Backup current KB
   - Prepare bootstrap data (200 samples)

2. **Week 1 Start:**
   - Implement bootstrap script
   - Generate 200+ patterns with full tokens
   - Validate on 45 samples (90%+ target)

3. **Week 2 Start:**
   - Deploy to 10% traffic
   - Monitor and learn on 20 websites
   - Checkpoint validation (91%+ target)

4. **Week 3 Start:**
   - Deploy to 50% traffic
   - Expand to 50+ websites
   - Target: 1,000+ patterns

5. **Week 4 Start:**
   - Refinement and conflict resolution
   - Final validation (92%+ target)
   - Production deployment (100% traffic)

---

## Conclusion

**Recommended Approach:** Clean slate with validation bootstrap

**Key Advantages:**
- Minimal loss (only 2 low-quality patterns)
- Ensures consistent quality from start
- 100% context token coverage
- Clear path to 92%+ accuracy

**Timeline:** 4 weeks (28 days)

**Risk Level:** Low (with checkpoints and rollback strategy)

**Expected Outcome:** Production-ready KB with 1,000+ high-quality patterns, 92%+ accuracy, 80%+ KB hit rate

**Approval Required:** Proceed with Week 1 bootstrap implementation
