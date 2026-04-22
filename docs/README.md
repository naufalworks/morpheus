# MORPHEUS Documentation

Welcome to the MORPHEUS documentation. This guide will help you understand and use the scene graph-based UI classification system.

## Quick Links

- **[Architecture](ARCHITECTURE.md)** - System design and components
- **[API Reference](API.md)** - Public API documentation  
- **[Development Guide](DEVELOPMENT.md)** - Setup, testing, and contributing
- **[Getting Started](guides/getting-started.md)** - Quick start guide

## What is MORPHEUS?

MORPHEUS is a novel UI classification system that:
- Extracts scene graphs directly from DOM (no screenshots)
- Encodes to compact CVL tokens (100x smaller than images)
- Learns continuously from Claude (no manual retraining)
- Achieves 84.5% accuracy with 0.17ms latency

## Core Concepts

### Scene Graphs
Structured representation of UI elements extracted from DOM, including:
- Geometry (size, position, aspect ratio)
- Appearance (colors, borders, shadows)
- Content (text, icons, placeholders)
- Structure (tags, classes, parent chain, container type)
- Behavior (clickable, hoverable, event listeners)

### CVL (Custom Visual Language)
Compact token vocabulary for encoding scene graphs:
- **E.*** - Element type (BTN, LNK, INP, etc.)
- **T.*** - Text content (LOG, SIG, SRC, etc.)
- **C.*** - Color (BLU, RED, GRN, etc.)
- **S.*** - Shape (RND, SQR, CIR, etc.)
- **Z.*** - Size (SM, MD, LG)
- **A.*** - Action (CLK, SUB, NAV, etc.)
- **X.*** - Context (NAV, FRM, HDR, FTR, MOD)
- **F.*** - Framework (RCT, VUE, ANG, etc.)

### Knowledge Base
Self-validating pattern storage with:
- CVL-based indexing for fast lookup
- Domain-specific boosting
- Fuzzy matching with edit distance
- Continuous learning from Claude

## Guides

### Getting Started
- [Quick Start](guides/getting-started.md) - Basic usage
- [CVL Tokens](guides/cvl-tokens.md) - Token vocabulary reference
- [Scene Graphs](guides/scene-graphs.md) - Scene graph structure

### Advanced Topics
- [Continuous Learning](guides/continuous-learning.md) - How learning works
- [Performance Optimization](guides/performance.md) - Caching and optimization
- [Integration](guides/integration.md) - Integrating with your app

## Project Status

**Current Version:** 0.1.0  
**Status:** Week 1 Complete (84.5% accuracy)

### Recent Achievements
- ✅ Context detection (parentChain, containerType, position)
- ✅ Context-aware text encoding (T.NAV, T.HDR, T.FTR)
- ✅ WeakMap caching for performance
- ✅ 267 tests (100% passing core tests)

### Roadmap
- Week 2: Real-world validation on live websites
- Week 3-4: KB expansion to 1,000+ patterns
- Week 5-6: Context-aware pattern matching
- Week 7-8: Production deployment

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md) for guidelines.

## License

MIT - see [LICENSE](../LICENSE)

## Support

- **Issues:** [GitHub Issues](https://codeberg.org/keizer/morpheus/issues)
- **Discussions:** [GitHub Discussions](https://codeberg.org/keizer/morpheus/discussions)

## Archive

Historical documents and weekly reports are in [archive/](archive/)
