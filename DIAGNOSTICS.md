# FormatPM Diagnostics & Reporting Specification — `DIAGNOSTICS.md`

Version: `0.1.0`  
Compliance: `CorePM 0.1.0`  
Ecosystem Identity: `±`  
Status: `Specification-First`  

---

## 1. Traceable Diagnostics Design

To support AI integrations, compiler toolchains, and developer terminals, FormatPM features a robust, structured diagnostics reporting engine. Every formatting mismatch, lexical anomaly, or block violation is mapped to a unique, stable error code. Output is consumable by either human developers or machine agents using streaming standard output channels.

---

## 2. FormatPM Diagnostic Code Database (FMT100 - FMT999)

The table below lists the formal, stable error and warning codes emitted by the FormatPM engine:

| Error Code | Severity | Classification | Description / Syntactic Violation | Action / Remediation |
| :--- | :--- | :--- | :--- | :--- |
| **`FMT101`** | `Error` | Indentation | Leading tab character detected in indentation margin. Maps to compiler error `OPM1003`. | Replaced by 4 spaces via `fmt normalize`. |
| **`FMT102`** | `Error` | Indentation | Indentation column offset is not a mathematical multiple of 4 spaces. | Auto-aligned to `depth * 4` by AST formatter. |
| **`FMT103`** | `Error` | Indentation | Outdent depth mismatch. Line alignment does not match any active scope in stack. | AST parsing fails. Correct indentation depth. |
| **`FMT201`** | `Warning` | Tokenization | Non-canonical logical operator symbol (e.g. `&&`, `||`, `!`) detected. | Auto-normalized to explicit keywords `and`, `or`, `not`. |
| **`FMT202`** | `Warning` | Tokenization | Casing violation on keyword or boolean representation (e.g. `LET`, `true`). | Auto-normalized to lowercase keyword or `True`/`False`. |
| **`FMT203`** | `Warning` | Tokenization | Trailing whitespace or carriage-return (`CRLF`) detected. | Auto-stripped and converted to standard `LF` ending. |
| **`FMT204`** | `Warning` | Tokenization | Block comment format (e.g., `/* ... */`) detected. | Auto-converted to sequence of single line `#` comments. |
| **`FMT301`** | `Error` | Configuration | Lexicographical ordering violation in dependencies or capabilities list. | Sorted alphabetically by the formatter automatically. |
| **`FMT302`** | `Error` | Configuration | Incorrect tag indentation or block sequence in `manifest.yaml`. | Reformatted to conform to canonical schema orders. |
| **`FMT400`** | `Fatal` | Validation | Formatted AST equivalence check failed. Structural logic mismatch detected. | Fatal formatter safety abort. Original file preserved. |

---

## 3. Structured Machine Formats (JSON & NDJSON)

All diagnostics and audits can be streamed using standard structured schemas. When the `--format=json` or `--format=ndjson` flag is provided, FormatPM outputs JSON records to standard streams.

### A. JSON Single Diagnostic Schema
```json
{
  "code": "FMT201",
  "severity": "Warning",
  "filePath": "src/auth.opm",
  "line": 42,
  "column": 18,
  "message": "Non-canonical logical operator '&&' used. The ecosystem requires lowercase keyword 'and'.",
  "context": "if user.isAuthorized && token.isValid:",
  "remediation": {
    "action": "replace",
    "target": "&&",
    "replacement": "and",
    "autoFixable": true
  }
}
```

### B. Workspace Audit Summary (JSON format)
```json
{
  "summary": {
    "totalFilesChecked": 124,
    "cleanFiles": 98,
    "modifiedFiles": 26,
    "totalErrorsFound": 14,
    "totalWarningsFound": 32,
    "durationMs": 42
  },
  "diagnostics": [
    {
      "code": "FMT101",
      "severity": "Error",
      "filePath": "src/utils.opm",
      "line": 15,
      "column": 1,
      "message": "Leading tab character detected inside visual indentation block.",
      "context": "\tlet x = 10",
      "remediation": {
        "action": "replace",
        "target": "\t",
        "replacement": "    ",
        "autoFixable": true
      }
    }
  ]
}
```

---

## 4. Precise Human Visual Diff Format

When running `fmt diff` or running format validations in verbose mode, FormatPM outputs Git-style colorized unified diffs to the terminal using standard ANSI sequences. 

### Diff Visualization Standard
1. Line numbers are preserved on the left-hand margin to locate edits instantly.
2. Deleted/modified lines are marked with a minus sign (`-`) and colorized in red (`ANSI 31`).
3. Added/normalized lines are marked with a plus sign (`+`) and colorized in green (`ANSI 32`).
4. Context lines are colored gray or white.

```text
[FMT_DIFF] Changes required for file: src/auth.opm
Line 40: 
Line 41: pub function checkSession(user: User) -> Bool:
Line 42: -     if user.isActive && user.hasToken() :
Line 42: +     if user.isActive and user.hasToken():
Line 43:           return True
```

---

## 5. Mathematical Equivalence Failure (`FMT400`)

The ultimate safety mechanism of FormatPM is the mathematical structural AST validation.
If the formatted code $S_f$, when re-parsed, produces a syntax tree $T_2$ that is not structurally identical to the original syntax tree $T_1$, FormatPM aborts the operation.

```text
[FATAL ERROR] FMT400: Formatter Safety Violation
File: src/pipeline.vpm
Reason: The formatted output failed the mathematical logic equivalence validation.
Details: An AST mismatch occurred at node: PipelineDecl -> Block -> LetBinding (Line 12).
Action: The formatting operation was aborted. The source file was NOT written to disk.
        Please report this bug to the FormatPM stewardship team.
```
This guarantee ensures that even in the presence of unforeseen parser or emitter bugs, FormatPM will never corrupt code logic on a developer's machine.
