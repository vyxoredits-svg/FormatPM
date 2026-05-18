# FormatPM Token & Stream Normalization Specification — `NORMALIZATION.md`

Version: `0.1.0`  
Compliance: `CorePM 0.1.0`  
Ecosystem Identity: `±`  
Status: `Specification-First`  

---

## 1. Direct Stream Lexical Normalization

Before any source file is parsed into an Abstract Syntax Tree (AST), the raw byte stream must undergo a series of lexical normalization sweeps. This direct stream cleanup standardizes line endings, whitespaces, and basic token streams, guaranteeing that the AST parser operates on a clean, cross-platform consistent sequence of characters.

```mermaid
graph LR
    A[Raw Source Bytes] --> B[Newline Normalizer]
    B --> C[Trailing Space Cleanup]
    C --> D[Multi-Space Compressor]
    D --> E[Token Normalizer]
    E --> F[AST-Ready Stream]
```

---

## 2. Newline Normalization

Operating system deviations in newline characters are the leading cause of multi-platform hash discrepancies and git merge anomalies. 
* **Standard:** The ecosystem standard line ending is strictly the **Line Feed** character (`LF`, `\n`, byte `0x0A`).
* **Enforcement Rules:**
  1. All Carriage Return + Line Feed combinations (`CRLF`, `\r\n`, bytes `0x0D 0x0A`) are immediately converted to `LF`.
  2. Isolated Carriage Return characters (`CR`, `\r`, byte `0x0D`) are converted to `LF`.
  3. The formatter performs this normalization in memory during check/diff phases, and writes standard `LF` bytes back to disk during format operations.
  4. Developers editing on Windows systems will receive standard `LF` writebacks. Text editors should be configured to preserve `LF` endings to avoid file modification warnings.

---

## 3. Whitespace Normalization

Whitespace coordinates visual block boundaries, so it must be mathematically consistent:

### A. Trailing Whitespace Elimination
* **Rule:** Trailing spaces (` `, byte `0x20`) or trailing tabs (`\t`, byte `0x09`) at the end of any line are strictly stripped.
* **Exceptions:** None. Lines containing only whitespace are collapsed into empty lines.

### B. Consecutive Spaces
* **Rule:** Consecutive horizontal spaces within a code line are compressed down to a single space, unless they:
  1. Reside inside string literals (e.g., `"Hello   World"` must remain intact).
  2. Are part of the leading line indentation (which is handled separately by the Indentation Engine).
  3. Align named arguments or structured maps within canonical margins.
* **Spacing Margins:** Slashes, tabs, and non-breaking spaces are strictly forbidden outside string literals.

### C. Blank Line Consolidation
To prevent sprawling or claustrophobic files, empty lines are limited to specific margins:
* **Max Consecutive Blank Lines:** Exactly **two** blank lines are allowed between top-level structures (such as type definitions, modules, or functions).
* **Internal Block Blank Lines:** A maximum of **one** consecutive blank line is permitted inside function bodies, step blocks, or nested control structures to separate distinct logical operations.
* **Excess Collapsing:** Any sequence of three or more consecutive empty lines is collapsed down to two (between top-level blocks) or one (inside scopes).

---

## 4. Token-Level Normalization

Tokens parsed from the stream must comply with strict naming and lexical boundaries:

### A. Case Normalization
The engine automatically normalizes keywords and identifiers that deviate from the standard naming conventions to protect language purity:
1. **Keywords:** Must always be strictly lowercase (`let`, `mut`, `pub`, `function`, `type`, `module`, `import`, `if`, `else`, `while`, `match`, `spawn`, `async`, `await`, `and`, `or`, `not`, `call`, `step`, `pipeline`, `workflow`). Any capitalization (e.g., `Let`, `FUNCTION`, `AND`) is flagged and auto-normalized to lowercase.
2. **Boolean Literals:** Strictly PascalCase: `True` and `False`. Lowercase representations (like `true` or `false`) are converted to their standard capitalized forms.
3. **Null Representation:** Strictly lowercase `none`. Alternate spellings (like `None`, `null`, `nil`, `NULL`) are rejected and mapped to `none`.

### B. Operator Representation
To enforce CorePM's simplicity and readability mandates, symbolic logic operators are strictly converted to the standard keyword representations:

| Non-Canonical Token | Canonical Format | Meaning | Action Taken |
| :--- | :--- | :--- | :--- |
| `&&` | `and` | Logical AND | Auto-normalized with diagnostic warning |
| `\|\|` | `or` | Logical OR | Auto-normalized with diagnostic warning |
| `!` (Unary) | `not` | Logical Negation | Auto-normalized with diagnostic warning |
| `nil` / `null` | `none` | Empty Value | Auto-normalized |
| `true` / `false` | `True` / `False` | Boolean | Auto-normalized |

---

## 5. Comment Normalization

Ecosystem law establishes the **Single Comment Standard**. The compiler and editor tools only accept single-line comment forms starting with `#`.

### A. Block Comment Elimination
* **Rule:** Multi-line block comments (e.g., `/* ... */` or `<!-- ... -->`) are completely banned in OriginPM and VectorPM source code.
* **Normalization Action:**
  1. The formatter scans for block comment delimiters.
  2. If detected, the formatter auto-converts each line of the block comment into an individual line comment prefixed with `# `.
  3. A diagnostic warning (`FMT204`) is emitted to alert the developer that block comments are deprecated and have been reformatted.

### B. Comment Margin Spacing
* **Rule:** A single line comment must be formatted with exactly one space between the comment token `#` and the first character of the comment text.
* **Incorrect:** `#Some comment` or `#   Too many spaces`
* **Correct:** `# Some comment`
* **Exception:** Comments used as horizontal visual separators (e.g., `# ---` or `# ===`) are permitted to have repeating symbol characters, provided they follow standard boundaries.

---

## 6. Canonical File Termination

* **Rule:** Every source file (`.opm`, `.vpm`, `manifest.yaml`, `pkg.lock`) must terminate with exactly **one** empty line containing only a single `LF` (`\n`) character.
* **Reasoning:** POSIX standards define lines as sequences of characters terminated by a newline. Missing trailing newlines cause git to warn "No newline at end of file" and corrupt file concatenation scripts. Multiple trailing newlines create useless file sprawl.
* **Normalization Action:** The formatter truncates all trailing blank lines at the end of a file down to exactly one trailing newline.
