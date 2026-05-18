# Malformed Syntax Recovery & Safety Interception
## Domain: Safe Format Recovery Gate

When running formatters recursively across large codebases, the tool will inevitably encounter files with syntactically invalid or corrupted code. To protect the codebase, the formatter must intercept these compile failures, safely abort formatting, and log clear diagnostics without corrupting files.

---

## 1. Syntax Compilation Interception

FormatPM's `SafeFormatter` coordinator runs our parsers (`parser/opm_ast.js` and `parser/vpm_ast.js`) on the normalized source code:
* **Recursive-Descent Parser:** The parser scans and processes token sequences, verifying structural expectations.
* **Syntax Exception Mapping (`FMT_PARSE_ERR`):** If a syntax error is found (e.g., an unexpected token or punctuation mismatch), the parser throws a clear syntax exception.
* **Safe-Write Cancel:** The exception is caught by the `SafeFormatter` coordinator, which immediately aborts formatting for that file and retains the original source on disk.

---

## 2. Abort Recovery Flow

If a syntax error occurs, the safe formatter halts and alerts:

```
[Target File Scan]
        │
        ▼
   [Normalize]
        │
        ▼
    [Parser] ──► [Syntax Error!] ──► 1. Catch FMT_PARSE_ERR
                                     2. Cancel file-write operations
                                     3. Log FMT400 Fatal Issue
                                     4. Print error line, column, and context
                                     5. Keep original file completely unchanged
```

---

## 3. High-Security Verification Results

This recovery workflow is verified by our automated test suite:
* **Indentation Storms Check:** Files with tab characters (`FMT101`) or invalid space alignments (`FMT102`) are caught and blocked before formatting writeback.
* **Syntax Errors Check:** The test harness simulates syntax compilation errors and verifies that they are caught and reported without modifying the files, maintaining codebase integrity.
