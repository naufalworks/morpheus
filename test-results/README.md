# MORPHEUS Test Results Directory

This directory contains test results and analysis reports for MORPHEUS.

## Files

### Test Results
- `*.json` - Raw test results from test runs
- `sample-results.json` - Example test results with 20 classifications

### Analysis Reports
- `analysis-{timestamp}.md` - Markdown reports with comprehensive metrics
- `analysis-{timestamp}.csv` - CSV exports for spreadsheet analysis

### Templates
- `validation-template.md` - Template for manual validation

## Usage

### Running Tests
```bash
# Run real-world tests (saves results here)
npm run test:real-world

# Run quick validation
npm run test:quick
```

### Analyzing Results
```bash
# Analyze all test results in this directory
npm run analyze
```

This will generate:
1. Console report with colored output
2. Markdown report: `analysis-{timestamp}.md`
3. CSV export: `analysis-{timestamp}.csv`

### Viewing Results

**Console:** Immediate summary with key metrics

**Markdown:** Comprehensive report with:
- Overall metrics (accuracy, latency, cost)
- Site-by-site breakdown
- Label-by-label breakdown
- Framework detection stats
- Error analysis
- Recommendations for improvement

**CSV:** Import into Excel/Google Sheets for custom analysis

## Metrics Tracked

### Accuracy
- Overall accuracy (if validation data available)
- Accuracy by site
- Accuracy by label
- Error rate

### Latency
- Average latency
- P50, P95, P99 percentiles
- Min/max latency
- Latency by site

### Knowledge Base
- KB hit rate (% from knowledge base vs Claude)
- Patterns learned
- KB coverage by site/label

### Cost
- Total cost
- Average cost per classification
- Projected monthly cost (100k classifications)

### Framework Detection
- Distribution of detected frameworks (React, Vue, Angular, etc.)

## Performance Targets

MORPHEUS aims for:
- **Accuracy:** 95%
- **Latency (P95):** < 500ms
- **KB Hit Rate:** 90%
- **Monthly Cost:** < $3 (100k classifications)

## Sample Results

The `sample-results.json` file contains 20 test classifications showing:
- 90% accuracy (18/20 correct)
- 80% KB hit rate
- $2.40 projected monthly cost
- 392ms average latency

## Recommendations

Analysis reports automatically generate recommendations for:
- Improving accuracy on problematic sites/labels
- Optimizing latency for slow classifications
- Increasing KB coverage to reduce Claude calls
- Reducing costs through better pattern learning

## Integration

Test results can come from:
- `test-real-world.ts` - Real website testing
- `test-debug-submit.ts` - Debug testing
- Custom test scripts

All scripts should output JSON in the format:
```json
{
  "timestamp": 1713772800000,
  "site": "example.com",
  "url": "https://example.com/page",
  "element": "Element description",
  "result": {
    "label": "predicted_label",
    "confidence": 0.95,
    "source": "knowledge_base",
    "latency": 0.18,
    "cost": 0
  },
  "expected": "actual_label",
  "correct": true
}
```

## Troubleshooting

### No results found
Ensure JSON files exist in this directory and don't start with `analysis-`.

### Missing accuracy metrics
Add `expected` and `correct` fields to test results for accuracy calculation.

### High latency
Check P95 latency in reports. If > 500ms, review recommendations for optimization.

### Low KB hit rate
If < 85%, increase pattern learning or review fuzzy matching threshold.

For more details, see `../README-ANALYSIS.md`
