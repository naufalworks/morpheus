# MORPHEUS Examples

This directory contains usage examples for MORPHEUS.

## Examples

### Basic Usage
[basic-usage.ts](basic-usage.ts) - Simple classification of a single element

```bash
ts-node examples/basic-usage.ts
```

### Batch Processing
[batch-processing.ts](batch-processing.ts) - Efficiently classify multiple elements

```bash
ts-node examples/batch-processing.ts
```

### Custom Vocabulary
[custom-vocabulary.ts](custom-vocabulary.ts) - Use a custom CVL vocabulary

```bash
ts-node examples/custom-vocabulary.ts
```

## Running Examples

### Prerequisites

```bash
npm install
npm run build
```

### Run an Example

```bash
# Using ts-node
ts-node examples/basic-usage.ts

# Or compile and run
npm run build
node dist/examples/basic-usage.js
```

## Creating Your Own Examples

1. Create a new `.ts` file in this directory
2. Import MORPHEUS components
3. Write your example code
4. Add it to this README

## See Also

- [API Reference](../docs/API.md)
- [Getting Started Guide](../docs/guides/getting-started.md)
- [Development Guide](../docs/DEVELOPMENT.md)
