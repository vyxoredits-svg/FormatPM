# FormatPM Parser Directory — `parser/`

This folder contains the compiler frontend and AST parsing components of the **FormatPM** engine.

## Components

1. **`opm_ast.rs`:** Parses OriginPM (`.opm`) files into Abstract Syntax Tree (AST) representations. Ensures block boundaries (colons, 4-space indentations) map to explicit scoping blocks in memory.
2. **`vpm_ast.rs`:** Parses VectorPM (`.vpm`) orchestrations and step declarations into logical syntax nodes.
3. **`yaml_parser.rs`:** A specialized, non-destructive YAML parser that preserves comments and spacing coordinates for manifests and package lockfiles, enabling stable, lossless formatting checks.
