# FormatPM Formatter Directory — `formatter/`

This folder houses the concrete formatting visitors and decorators that reconstruct source text from AST nodes according to ecosystem style standards.

## Components

1. **`originpm.rs`:** Implements the visual formatter visitor for the OriginPM AST. Enforces standard spacing, parentheses removal, and exact block indentation margins.
2. **`vectorpm.rs`:** Formats VectorPM pipelines, steps, and inline interpolation mappings.
3. **`yaml.rs`:** Serializes AST representation back to YAML for `manifest.yaml` and `pkg.lock` with deterministic tag margins and lexicographical lists sorting.
