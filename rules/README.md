# FormatPM Rules Directory — `rules/`

This folder declares the concrete stylistic formatting rules and constraints enforced by the engine.

## Components

1. **`layout.rs`:** Declares blank line counts, top-level block visual boundaries, and trailing file endings.
2. **`spacing.rs`:** Enforces spacing around binary/unary operator tokens, colon margins, commas, and parentheses.
3. **`sorting.rs`:** Enforces lexicographical order for package names, dependencies, and capability whitelists inside PkgPM configuration files.
