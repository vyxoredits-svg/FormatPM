# Diagnostics Usability & Output Formats Review
## Domain: Developer Experience & Integrations

Clear diagnostics and machine-readable outputs are essential for integrating formatters into CI/CD build scripts, editor extensions, and pre-commit checks. FormatPM implements a **Unified Diagnostic Engine** (`diagnostics/`) that balances colorized terminal scannability with machine-readable stability.

---

## 1. Multi-Format Output Support

FormatPM supports three distinct output formats via the `--format` flag:

| Format | Output Destination | Best Suited For |
| :--- | :--- | :--- |
| **`text`** (Default) | Standard Console | Colorized developer terminal scans. |
| **`json`** | stdout / stderr | Editor extensions and local formatting plugins. |
| **`ndjson`** | Sequential stdout | Monorepo logs streaming and automated CI tools. |

---

## 2. Structured Diagnostics Schema

All reported formatting anomalies (warnings, errors, fatals) yield identical JSON payloads, preserving line, column, context, and remediation mappings:

```json
[
  {
    "status": "warning",
    "diagnostic": {
      "code": "FMT301",
      "severity": "Warning",
      "category": "CONFIGURATION",
      "filePath": "C:/workspace/manifest.yaml",
      "line": 6,
      "column": 1,
      "message": "Lexicographical ordering violation inside dependency maps or capability whitelists.",
      "context": "  originpm-json: \"^0.3.0\"",
      "remediation": "Reorder fields alphabetically to guarantee stable, deterministic git histories."
    }
  }
]
```

---

## 3. High-Quality ANSI Colorized Diffs

When executing `fmt diff <file>`, the engine computes a line-by-line comparison showing required styling changes:
* **`-` Red:** Lines that violate canonical styling.
* **`+` Green:** Replacements conforming to ecosystem style rules.
* **`Line Context` Grey:** Surrounding unchanged lines to improve readability.

---

## 4. Anomaly Remediation Rules

Every error code includes actionable remediation steps, eliminating developer confusion:
* **`FMT101`:** Remediates tabs to spaces instantly.
* **`FMT201`/`FMT202`:** Points developers directly to keyword translations and case corrections.
* **`FMT400`:** Alerts developer-operations if a compiler parsing discrepancy occurs, keeping the raw codebase safe.
