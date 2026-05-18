# FormatPM Validation Directory — `validation/`

This folder coordinates the mathematical and safety verification processes of the formatter.

## Components

1. **`checker.rs`:** Verifies that formatting operations preserve logical structure. Compares the initial parsed AST ($T_1$) with the post-format parsed AST ($T_2$) to ensure structural logic equivalence ($T_1 \equiv T_2$).
2. **`safe_guard.rs`:** Prevents writing corrupted or safety-failing outputs to developer files. If an AST equivalence check or idempotency scan fails, it cancels the disk write, raises an emergency `FMT400` error, and leaves original files intact.
