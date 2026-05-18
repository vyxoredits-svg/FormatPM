# FormatPM (Format±) — Ecosystem Formatting & Normalization Authority

<p align="center">
  <img src="https://img.shields.io/badge/Ecosystem-±-vibrantgreen?style=for-the-badge" alt="Ecosystem Standard" />
  <img src="https://img.shields.io/badge/Compliance-CorePM%200.1.0-blue?style=for-the-badge" alt="Compliance" />
  <img src="https://img.shields.io/badge/Status-Battle--Tested-success?style=for-the-badge" alt="Status" />
  <img src="https://img.shields.io/badge/Runtime-Node.js%20ESM-9437ff?style=for-the-badge" alt="Runtime" />
</p>

---

## 1. Executive Summary

**FormatPM (`Format±`)** is the canonical, deterministic formatting, style consistency, and syntactic normalization authority for the entire `±` ecosystem (including `OriginPM`, `VectorPM`, `manifest.yaml`, and `pkg.lock`). 

FormatPM is **not** a general-purpose, infinitely configurable code prettifier. It enforces **one canonical, readability-first style** across all projects. By banning style configuration files (e.g., no `.prettierrc` or `.editorconfig` equivalent) and eliminating "style wars," FormatPM guarantees ecosystem-wide uniformity. Every developer, AI agent, and automated CI compiler pipeline formats code in the exact same byte-for-byte deterministic pattern.

### Core Architecture Pillars

```mermaid
graph TD
    A[Source File / Directory] --> B[FormatPM Engine]
    B --> C[Lexical Normalization]
    B --> D[Strict Indentation Enforcer]
    B --> E[Ecosystem AST Formatter]
    C --> F[Whitespace, Line Endings, Tokens]
    D --> G[4-Space Scoping, Tab Elimination]
    E --> H[OriginPM AST, VectorPM AST, Config YAML]
    B --> I[Output Generator]
    I --> J[Deterministic Output File]
    I --> K[Traceable Diagnostics JSON/NDJSON]
```

---

## 2. The FormatPM Philosophy

FormatPM is engineered under five unyielding constraints:

1. **Deterministic & Idempotent:** `format(format(code)) == format(code)`. FormatPM will output the exact same byte sequence for a given AST regardless of platform (Windows vs. Unix), CPU architecture, or editor.
2. **Zero-Configuration:** There are zero stylistic toggle options. No choices between tabs or spaces, single or double quotes, trailing commas, or line length limits. One layout exists, and it is the canonical layout of the `±` ecosystem.
3. **Readability-First Engineering:** Format rules are designed to optimize human cognitive flow and semantic scanning. Code is styled to read like standard technical prose.
4. **AI-Native Parsing Compatibility:** Syntactic structures are standardized into clean, uniform layouts to simplify regex scanning, parser tokenization, and code block extraction by AI coding agents.
5. **No Config Wars:** The tool has zero formatting configuration. A file is either in the canonical format, or it must be normalized.

---

## 3. Supported Ecosystem Targets

FormatPM operates as a multi-language, multi-syntax normalization engine with dedicated AST formatters and token normalizers for:

| Target File / Extension | Language / Syntax Standard | Formatting Philosophy |
| :--- | :--- | :--- |
| `.opm` | **OriginPM** (Core Language) | Strict indentation blocks (4 spaces), colon-delimited nesting, lowercase keywords, named parameter spacing, Markdown docstring alignment. |
| `.vpm` | **VectorPM** (Orchestration) | Pipeline/workflow spacing rules, step block readability, explicit call-keyword alignments, parameter mapping. |
| `manifest.yaml` | **PkgPM Manifest** | Standardized YAML formatting, lexicographical sorting of keys, dependency maps, capability whitelist blocks, strict schema casing. |
| `pkg.lock` | **PkgPM Lockfile** | Lexicographically sorted package trees, absolute flat maps, exact whitespace structure for cryptographic checksum auditing. |
| `*.yaml`, `*.yml` | **Ecosystem Configs** | Deterministic indentation, standard line wraps, sorted lists where semantically ordered. |

---

## 4. Repository Structure

The physical directory structure of the FormatPM repository is designed to maintain strict separation of concerns, specification compliance, testing rigor, and cross-platform compatibility:

```text
Format±/
├── cli/                          # CLI shell parsing, commands, and options
│   ├── commands.js               # Subcommands router (format, check, diff, etc.)
│   └── mod.js                    # CLI bootstrap coordinator
├── diagnostics/                  # Structured diagnostic logging and error mappings
│   ├── codes.js                  # FormatPM stable diagnostic code database (FMT101-FMT400)
│   ├── diff.js                   # Precise visual diff generator (git-style color output)
│   └── reporter.js               # Text, JSON, and NDJSON diagnostic reporting engines
├── formatter/                    # Abstract and concrete formatting AST visitors
│   ├── originpm.js               # OriginPM-specific AST visual formatter
│   ├── vectorpm.js               # VectorPM-specific AST visual formatter
│   └── yaml.js                   # Manifest and lockfile deterministic YAML emitter
├── normalization/                # Direct stream lexical normalization
│   ├── indent.js                 # 4-space scoping stack enforcer & Tab eliminator
│   ├── newline.js                # CR/LF to POSIX LF strict conversion
│   ├── token.js                  # Logical operator keyword converter (&& -> and)
│   └── whitespace.js             # Trailing space removal and multi-space compression
├── parser/                       # Lightweight compiler parsers mapping to AST
│   ├── opm_ast.js                # OriginPM parser and AST representation
│   ├── vpm_ast.js                # VectorPM parser and AST representation
│   └── yaml_parser.js            # Custom non-destructive YAML parser & sorting auditor
├── rules/                        # Style enforcement criteria and layout rules
│   ├── layout.js                 # Block padding, line wraps, and file boundaries
│   ├── sorting.js                # Lexicographical order enforcers for lockfiles/manifests
│   └── spacing.js                # Inline tokens, colons, commas, and parentheses
├── standards/                    # Immutable reference specifications
│   ├── cli.md                    # CLI API surface and command outputs
│   ├── diagnostics.md            # Diagnostics and error reporting schema
│   ├── indentation.md            # Mathematical indentation and scope specification
│   ├── normalization.md          # Token and lexical normalization rules
│   ├── README.md                 # Standards overview
│   └── style.md                  # Canonical layout rule book
├── tests/                        # Comprehensive verification and validation suites
│   ├── dogfood.js                # Concurrency stress, 10-pass idempotency, & monorepo benchmark
│   └── harness.js                # Automated testing check for spaces, tabs, and operator replacements
├── validation/                   # Pre-commit and post-format verification pipelines
│   ├── checker.js                # AST structural integrity recursively walked verifier
│   └── safe_guard.js             # High-rigidity coordinator with write-safety abort gating
├── CLI.md                        # CLI Interface Spec
├── DIAGNOSTICS.md                # Error and Report Spec
├── INDENTATION.md                # Scope and Tab Spec
├── NORMALIZATION.md              # Lexical and Stream Spec
├── STYLE.md                      # Canonical Style Spec
├── ROADMAP.md                    # Delivery Phases Spec
├── README.md                     # Architecture Core Spec (This File)
├── fmt.js                        # CLI Entrypoint (Executable Node ESM Script)
├── fmt.cmd                       # Windows CMD Shell CLI Helper
└── package.json                  # ESM Config & Project Metadata
```

---

## 5. Mathematical Verification of Correctness

To prevent code corruption, the formatter operates on an **AST Equivalence Safety Gate** ($AST_1 \equiv AST_2$) before writing back to disk:

1. **Parser Phase:** Original source is parsed into an Abstract Syntax Tree ($AST_1$).
2. **Format Phase:** $AST_1$ is formatted into canonical visual text ($S_f$).
3. **Re-parse Phase:** The visual text $S_f$ is parsed into a second Abstract Syntax Tree ($AST_2$).
4. **Equivalence Assert:** The validator recursively walks both structures. If any node, statement, or modifier is altered or lost, the formatter immediately cancels disk write operations and aborts with a fatal `FMT400` issue.

---

## 6. CLI Quickstart & Operations

FormatPM is executed locally via standard Node.js commands or using the `fmt` shortcut on Windows:

### 1. In-place Format
Rewrite codebases to canonical visual styles instantly:
```bash
node fmt.js format src/auth.opm workflows/ingestion.vpm manifest.yaml
```

### 2. Style Compliance Check
Verify compliance without modifying files (returns exit code `2` on style deviations):
```bash
node fmt.js check src/auth.opm
```

### 3. Print Visual Differences
Highlight required visual layout adjustments:
```bash
node fmt.js diff src/auth.opm
```

### 4. Concurrent Monorepo Workspace Sweep
Format massive repositories recursively with concurrent workers and fast content-caching:
```bash
node fmt.js workspace .
```

### 5. Running Automated Integration Tests
To execute both the integration harness and our massive 50-package concurrency stress suite, run:
```bash
npm test
```
Outputs:
```text
[PASS] Correctly yielded error code FMT101 (Tab Character Detected).
[PASS] Correctly yielded error code FMT102 (Indentation Multiple).
[PASS] Tokens normalized correctly: '&&' -> 'and', 'true' -> 'True', '||' -> 'or', '!' -> 'not'.
[PASS] AST Stress: OriginPM complex compiler file formatted without errors.
[PASS] Idempotency Stress: Verified absolute 10-pass formatting consistency.
[PASS] Monorepo Concurrency: Completed parallel format sweeps on 50 packages in 168ms.

[SUMMARY] All FormatPM Dogfooding & Stress-Testing Scenarios PASSED successfully!
```
