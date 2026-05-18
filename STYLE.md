# FormatPM Canonical Style Specification — `STYLE.md`

Version: `0.1.0`  
Compliance: `CorePM 0.1.0`  
Ecosystem Identity: `±`  
Status: `Specification-First`  

---

## 1. Introduction & Stylistic Intent

The objective of FormatPM style rules is to maximize the cognitive parsing speed of human readers and minimize the variance in code bases. There is exactly one canonical way to represent any language construct. Stylistic variety is considered syntax pollution.

---

## 2. OriginPM (.opm) Style Rules

All OriginPM source files must adhere to the following formatting standards. The formatter enforces these rules during AST visualization:

### A. File Headers & Structure Order
1. **Module Declaration:** Every file must start with exactly one `module` declaration on Line 1. No empty lines above the module keyword are allowed.
2. **Imports:** Imports follow the module declaration after exactly one blank line. Multiple import statements must be sorted lexicographically by their target module path.
3. **Empty Lines:** Exactly one blank line must separate imports from top-level declarations (types, functions), and exactly two blank lines must separate top-level functions or types from one another.
4. **Trailing Newline:** Every file must terminate with exactly one line feed (`\n`) character.

```python
module System.IO

import System.CSV
import System.Network

# Two empty lines between imports and first top-level declaration


pub type NetworkConfig:
    port: Int
    host: String
```

### B. Named Parameter Spacing
To ensure Named Parameters are highly distinct:
* **Rule:** A single space must follow the colon in named parameter calls, but **no space** is allowed before the colon.
* **Incorrect:** `Http.get(url : "https://api.com")` or `Http.get(url:"https://api.com")`
* **Correct:** `Http.get(url: "https://api.com")`

### C. Function and Type Declarations
* **Visual Block Boundaries:** Functions, types, loops, and conditional blocks are always initiated with a colon (`:`). The colon must immediately follow the parameter list, return type, or expression, with **no preceding space**.
* **Type Signatures:** Parameter names and types are separated by a colon, formatted as `parameterName: TypeSignature` (no space before, exactly one space after).
* **Return Arrow Spacing:** The return arrow `->` must be padded by exactly one space on both sides.
* **Incorrect:** `function processData(data:JSON)->Result :`
* **Correct:** `pub async function processData(data: JSON) -> Result:`

### D. Operators and Spacing
1. **Binary Operators:** All binary arithmetic, assignment, comparison, and logical operators (`+`, `-`, `*`, `/`, `%`, `=`, `==`, `!=`, `<`, `>`, `<=`, `>=`, `and`, `or`) must be padded with exactly one space on both sides.
2. **Unary Operators:** Unary operators (`not`, `-` for negation) must have no space between them and their primary expression target if it is symbolic, and exactly one space if it is a keyword.
   * *Correct:* `not isClosed`, `-42`
3. **Punctuation:** Commas in parameter lists and arguments must have **no space before** and **exactly one space after**.
   * *Correct:* `calculateMetrics(score, age, True)`
4. **Parentheses:** No space is permitted inside parenthetical groupings.
   * *Correct:* `(totalScore + 10) * multiplier`

---

## 3. VectorPM (.vpm) Style Rules

VectorPM orchestrates workflows and features a clean, block-oriented structure:

### A. Pipeline & Workflow Declarations
* **Header Structure:** Must start with the `pipeline` or `workflow` keyword, followed by a PascalCase identifier, followed by a trailing colon (`:`).
* **Spacing Boundaries:** A pipeline or workflow block must be immediately followed by a 4-space indent block. Steps inside the workflow must be separated by exactly one blank line.

```python
# Canonical VectorPM pipeline layout
pipeline CustomerIngestion:

    step readCsv:
        call Csv.parse(file: "customers.csv")

    step filterActive:
        let active = filter(readCsv.output, status: "Active")
        call Db.insertMany(records: active)
```

### B. Step Declarations
* **Declaration Block:** Step names are always camelCase, preceded by the `step` keyword, and terminated with a colon (`:`).
* **Step Calling Structure:** The keyword `call` must be lowercase. When executing module actions, there must be no space before the argument parenthesis.
* **Inline Expressions:** Values bound using `let` must follow the same operator spacing rules as OriginPM.

### C. Inline Expression Interpolation
* **Rule:** Variable references inside double-quoted string expressions must be enclosed in curly braces with **no padding space** inside the braces.
* **Correct:** `"Processed {count} items in {duration}ms"`
* **Incorrect:** `"Processed { count } items"`

---

## 4. `manifest.yaml` Configuration Style

Ecosystem manifests dictate compilation and capability restrictions. To maintain deterministic git history, FormatPM enforces a standard, non-configurable YAML structure:

### A. Block Order Enforcements
Every manifest must arrange its top-level keys in the following immutable sequence:
1. Identification fields (`name`, `version`, `summary`, `license`)
2. Compliance block (`corepm:`)
3. Provenance blocks (`authors`, `repository`)
4. Dependency blocks (`dependencies`, `dev-dependencies`)
5. Security sandbox block (`metadata: { stability, capabilities }`)

### B. Indentation and List Spacing
* **Indentation Level:** Exactly two spaces per indentation depth. No tab characters allowed.
* **List Elements:** Items in standard YAML arrays must be indented with two spaces and start with a hyphen (`-`) followed by exactly one space.
* **Map Key Padding:** Colons separating keys and values must have no space before them, and exactly one space after.

```yaml
# Correct Indentation Layout
name: example-package
version: 1.0.0

corepm:
  version: 0.1.0
  reference: COREPM_REFERENCE

authors:
  - name: CorePM Devs
  - name: VectorPM Working Group
```

### C. Dependency and Capability Ordering
* **Lexicographical Ordering:** Dependencies in `dependencies` and `dev-dependencies` must be sorted alphabetically by their package key.
* **Capability Ordering:** Security capabilities inside `metadata.capabilities` must be arranged alphabetically by their capability class:
  1. `env.read`
  2. `fs.read`
  3. `fs.write`
  4. `net.inbound`
  5. `net.outbound`
  6. `proc.exec`
* **Capability Parameters:** Target lists (e.g., directory paths, hostnames) must be sorted lexicographically to guarantee stable diffs.

```yaml
# Sorted Capabilities
metadata:
  stability: stable
  capabilities:
    - fs.read:
        - "$WORKSPACE/logs"
        - "/etc/ssl/certs/ca-certificates.crt"
    - fs.write:
        - "$WORKSPACE/logs/metrics.log"
    - net.outbound:
        - "datadog-api.com:443"
```

---

## 5. `pkg.lock` Lockfile Style

Lockfiles must never contain arbitrary ordering or erratic indentation. FormatPM enforces strict YAML structures on `pkg.lock` files to prevent merge conflicts:

### A. Immutable Layout
1. **Header Metadata:** Must declare `lockfile_version: 1`, `corepm_version: 0.1.0`, and `generated_at: "ISO_8601_TIMESTAMP"` in that exact order.
2. **Standard Package Map:** The `packages:` map contains all resolved dependencies.
3. **Lexicographical Package Keys:** Packages must be listed alphabetically by package identifier in the format `name@version` (e.g., `originpm-json@0.3.2` comes after `http-metrics-reporter@1.4.2`).
4. **Field Sorting:** Within each package block, properties must be arranged in the exact order:
   * `resolved`
   * `integrity`
   * `signature`
   * `dependencies` (alphabetically sorted sub-map)
   * `capabilities` (alphabetically sorted array by class and value)

```yaml
# Canonical Sorted Lockfile Block
packages:
  http-metrics-reporter@1.4.2:
    resolved: "https://registry.pkgpm.org/packages/http-metrics-reporter/1.4.2.tar.zst"
    integrity: "sha256-4a5f6e7d8c9b0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b"
    signature: "ed25519-sig:M2MzZDRlNWY2YTdiOGM5ZDBlMWYyYTNiNGM1ZDZlN2Y4YTliMGMxZDJlM2Y0YTVi"
    dependencies:
      originpm-json: "0.3.2"
      vectorpm-logging: "1.1.4"
    capabilities:
      - env.read: ["LOG_LEVEL"]
      - fs.read: ["$WORKSPACE/logs"]
```
