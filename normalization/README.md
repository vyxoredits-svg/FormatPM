# FormatPM Normalization Directory — `normalization/`

This folder handles low-level lexical byte-stream cleanups prior to full syntactic parsing.

## Components

1. **`newline.rs`:** Normalizes all platform-specific carriage-return configurations (CRLF, CR) strictly down to standard Line Feed (`LF`) bytes.
2. **`whitespace.rs`:** Strips all trailing spaces and collapses unnecessary consecutive horizontal spacing.
3. **`token.rs`:** Normalizes cases of keywords/booleans, and converts non-canonical logical symbols (like `&&`, `||`, `!`) to standard lowercase keyword equivalents (`and`, `or`, `not`).
