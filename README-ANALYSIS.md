# MORPHEUS Test Results Analysis

## Overview

The `analyze-results.ts` script provides comprehensive analysis of MORPHEUS test results, including accuracy, latency, cost, and recommendations for improvement.

## Usage

### Basic Usage

```bash
npx tsx analyze-results.ts
```

This will:
1. Load all JSON files from `test-results/` directory
2. Calculate comprehensive metrics
3. Print console report with color formatting
4. Generate markdown report (`analysis-{timestamp}.md`)
5. Export CSV for spreadsheet analysis (`analysis-{timestamp}.csv`)

### Test Result Format

Test results should be stored as JSON files in `test-results/` directory:

```json
[
  {
    "timestamp": 1713772800000,
    "site": "github.com",
    "url": "https://github.com/login",
    "element": "Sign in button",
    "result": {
      "label": "login_button",
      "confidence": 0.95,
      "source": "knowledge_base",
      "latency": 0.18,
      "cost": 0
    },
    "expected": "login_button",
    "correct": true
  }
]
```

### Fields

**Required:**
- `timestamp`: Unix timestamp in milliseconds
- `site`: Domain name (e.g., "github.com")
- `url`: Full URL
- `element`: Element description
- `result`: Classification result object
  - `label`: Predicted label
  - `confidence`: 0-1 confidence score
  - `source`: "knowledge_base" or "claude_teacher"
  - `latency`: Latency in milliseconds
  - `cost`: Cost in dollars (0 for KB hits)

**Optional:**
- `expected`: Expected label for accuracy calculation
- `correct`: Boolean indicating if prediction was correct
- `result.reasoning`: Claude's reasoning (for Claude calls)
- `result.learned`: Boolean indicating if pattern was learned

## Metrics Calculated

### Overall Metrics
- Total tests
- Accuracy (if validation data available)
- Error rate
- KB hit rate
- Patterns learned

### Latency Distribution
- Average latency
- P50, P95, P99 percentiles
- Min/max latency

### Cost Analysis
- Total cost
- Average cost per classification
- Projected monthly cost (100k classifications)

### By Site
- Tests per site
- Accuracy per site
- Average latency per site
- KB hit rate per site
- Patterns learned per site
- Errors per site

### By Label
- Tests per label
- Accuracy per label
- Average confidence per label
- KB hit rate per label

### Framework Detection
- Distribution of detected frameworks

## Output Files

### Console Report
Colorized summary printed to console with:
- Overall metrics
- Latency distribution
- Knowledge Base performance
- Cost analysis
- Top sites by test count
- Top labels by test count
- Framework detection
- Error list

### Markdown Report
Comprehensive report saved to `test-results/analysis-{timestamp}.md` with:
- All metrics in table format
- Detailed breakdowns by site and label
- Recommendations for improvement

### CSV Export
Spreadsheet-friendly export saved to `test-results/analysis-{timestamp}.csv` with:
- Site-level metrics
- Easy import into Excel/Google Sheets

## Recommendations

The script automatically generates recommendations based on:

### Accuracy Issues
- Identifies sites with < 80% accuracy
- Identifies labels with < 80% accuracy or < 0.70 confidence
- Suggests CVL token improvements

### Latency Issues
- Flags P95 latency > 500ms
- Suggests KB optimization strategies
- Recommends profiling slow classifications

### KB Coverage Issues
- Flags KB hit rate < 85%
- Suggests pattern learning improvements
- Recommends fuzzy matching threshold review

### Cost Issues
- Flags projected monthly cost > $5
- Suggests KB hit rate improvements
- Recommends model selection strategies

## Example Output

```
================================================================================
MORPHEUS TEST RESULTS ANALYSIS
================================================================================

📊 OVERALL METRICS
--------------------------------------------------------------------------------
Total Tests:           20
Accuracy:              90.0% (18/20)
Error Rate:            10.0%

⚡ LATENCY
--------------------------------------------------------------------------------
Average:               392.63ms
P50:                   170μs
P95:                   1.99s
P99:                   2.08s

🧠 KNOWLEDGE BASE
--------------------------------------------------------------------------------
KB Hits:               16 (80.0%)
Claude Calls:          4 (20.0%)
Patterns Learned:      4

💰 COST
--------------------------------------------------------------------------------
Total Cost:            $0.0005
Avg per Classification: $0.000024
Projected Monthly:     $2.40 (100k classifications)
```

## Integration with Test Scripts

The analysis script is designed to work with test results from:
- `test-real-world.ts` - Real-world website testing
- `test-debug-submit.ts` - Debug testing
- Any custom test scripts that output the correct JSON format

## Performance Targets

The script compares results against MORPHEUS targets:
- **Accuracy:** 95%
- **Latency (P95):** < 500ms
- **KB Hit Rate:** 90%
- **Monthly Cost:** < $3 (100k classifications)

## Troubleshooting

### No test result files found
Ensure JSON files exist in `test-results/` directory and don't start with `analysis-`.

### Invalid JSON format
Verify test results match the expected schema with required fields.

### Missing expected labels
Accuracy metrics require `expected` and `correct` fields in test results.

## Future Enhancements

Potential improvements:
- ASCII charts for latency distribution
- Trend analysis across multiple test runs
- Anomaly detection for outliers
- Automated A/B testing comparison
- Integration with CI/CD pipelines
