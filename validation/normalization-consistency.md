# Stream & Token Normalization Consistency Audit
## Domain: Lexical Normalization Pipeline

Lexical normalization forms the foundation of FormatPM. By converting line endings, eliminating dead spaces, and standardizing token representations before syntactic analysis, the formatter provides deterministic inputs to the compiler parser.

---

## 1. Line Ending (POSIX LF) & EOF Alignment

Different operating systems utilize different line ending formats, causing unnecessary git commit conflicts and cross-platform verification failures. FormatPM normalizes all files to the **POSIX LF (`\n`) Standard**:

* **CRLF (`\r\n`) to LF (`\n`):** All carriage return characters are removed.
* **Trailing Whitespace Removal:** Spacing characters at the end of each line are trimmed to eliminate phantom modifications.
* **Canonical EOF Trailing Newline:** The normalization engine guarantees that every file ends with exactly one new line character (`\n`), stripping any consecutive trailing blank lines.

---

## 2. Token Normalization Rules

To maintain ecosystem-wide spelling standards, deprecated comparison operators and capitalization mismatches are translated into their canonical counterparts during stream normalization:

```
[Raw Operator Input]  ──►  [Canonical Keyword Representation]
       &&             ──►             and
       ||             ──►             or
        !             ──►             not
```

Additionally:
* **Boolean casing:** Boolean literals spelled as `true` or `false` are capitalized to standard `True` and `False` as required by the OriginPM specification.
* **Null casing:** Null keywords like `null` or `nil` are normalized to `none`.
* **Block comment conversions:** Banned multi-line block comments (`/* ... */`) are expanded into a sequence of canonical `#` single-line comments.

---

## 3. Spacing Stability & Token Separation

FormatPM implements a deterministic space-padding engine around expressions to improve code scannability:

```text
a&&true || !false    ──►    a and True or not False
let x=a+10           ──►    let x = a + 10
Http.get( url: "..." )──►   Http.get(url: "...")
```

### Deterministic Order of Normalization
To prevent parsing ambiguities, the normalizations execute in a strict, irreversible sequence:
1. `normalizeNewlines()`: Trims CRLF carriage returns.
2. `normalizeWhitespace()`: Removes trailing line spacing and compiles line offsets.
3. `normalizeTokens()`: Replaces symbols, spelling, and converts block comments.
4. `parse()`: Compiles the clean token list into a structured tree.
