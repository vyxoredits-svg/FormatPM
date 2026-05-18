# FormatPM CLI Directory — `cli/`

This folder orchestrates the CLI frontend commands, global flags parsing, parallel thread execution, and caches.

## Components

1. **`mod.rs`:** Handles input arguments parsing and command routing.
2. **`commands.rs`:** Houses individual routines for subcommands (`format`, `check`, `diff`, `normalize`, `workspace`, `validate`).
3. **`output.rs`:** Directs standard stdout/stderr streams to appropriate JSON, NDJSON, or visual terminal layouts.
