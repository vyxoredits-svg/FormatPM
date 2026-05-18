# FormatPM Diagnostics Directory — `diagnostics/`

This folder handles error logging, stable code mappings, and ANSI/JSON/NDJSON reporting engines.

## Components

1. **`codes.rs`:** Defines the stable FormatPM diagnostic database (`FMT101` to `FMT400`).
2. **`reporter.rs`:** Streams machine-readable audits in JSON and line-delimited NDJSON formats.
3. **`diff.rs`:** Implements unified git-style visual red/green differential highlighting for developer terminals.
