# FormatPM Development & Implementation Roadmap — `ROADMAP.md`

Version: `0.1.0`  
Compliance: `CorePM 0.1.0`  
Ecosystem Identity: `±`  
Status: `Specification-First`  

---

## 1. Roadmap Architecture

The implementation of **FormatPM** is partitioned into five sequential, highly rigid delivery phases. Because FormatPM represents the canonical formatting and normalization authority of the ecosystem, each phase must pass a strict suite of unit, integration, and mathematical correctness checks before the project proceeds to the subsequent milestone.

```mermaid
gantt
    title FormatPM Implementation Gantt
    dateFormat  YYYY-MM-DD
    section Core Development
    Phase 1: Lexical Stream Normalizer   :active, des1, 2026-05-19, 10d
    Phase 2: AST Parser & Visual Visitor :        des2, after des1, 14d
    Phase 3: YAML Config & Lock Formatter:        des3, after des2, 8d
    section Tooling & Gating
    Phase 4: Diagnostics CLI & Diffs     :        des4, after des3, 10d
    Phase 5: High-Rigidity Testing Suite :        des5, after des4, 12d
```

---

## 2. Core Implementation Phases

### Phase 1: Stream-Level Lexical Normalization Engine
* **Objective:** Build the direct byte-stream cleaner to sanitize incoming source files before parsing.
* **Deliverables:**
  1. `normalization/newline.rs`: Implements CR/LF to LF strict conversion.
  2. `normalization/whitespace.rs`: Deletes trailing whitespace and collapses consecutive spaces.
  3. `normalization/token.rs`: Capitalization conversions for keywords and boolean literals (`True`/`False`), and operators replacement (e.g. `&&` to `and`).
* **Verification Gates:** 
  * Byte-perfect identical outputs on identical files regardless of OS origins.
  * Successful warning emissions for non-canonical logical operators.

### Phase 2: Language AST Formatter Development (.opm & .vpm)
* **Objective:** Implement AST visitors for OriginPM and VectorPM syntaxes to format visual block code.
* **Deliverables:**
  1. `parser/opm_ast.rs` & `vpm_ast.rs`: Syntactic structures for language nodes.
  2. `formatter/originpm.rs`: OriginPM structural decorator applying 4-space rules, method alignments, and named parameter spacing.
  3. `formatter/vectorpm.rs`: VectorPM step layout, workflow block gaps, and inline interpolation alignments.
* **Verification Gates:**
  * Strict formatting of complex workflows and generic Nominal type blocks.
  * Elimination of all redundant parentheses and colons padding space.

### Phase 3: Manifest & Lockfile Deterministic YAML Formatter
* **Objective:** Construct a non-destructive, deterministic YAML formatter for ecosystem manifests and package lockfiles.
* **Deliverables:**
  1. `parser/yaml_parser.rs`: Custom parser to read metadata structures.
  2. `formatter/yaml.rs`: YAML serializer enforcing double-space tag indents, mandatory top-level field ordering, and lexicographical sortings on lists/dependencies maps.
* **Verification Gates:**
  * Absolute lockfile layout stability across package resolution updates.
  * Automatic capability class sorting (`env.read` -> `fs.write` -> `net.outbound`).

### Phase 4: Diagnostics Engine & CLI Frontend
* **Objective:** Assemble the programmatic CLI commands, exit codes, and diff visualizers.
* **Deliverables:**
  1. `cli/commands.rs`: Handles `format`, `check`, `diff`, `normalize`, `workspace`, and `validate` options.
  2. `diagnostics/diff.rs`: Implements Git-style unified red/green terminal diff highlighting.
  3. `diagnostics/reporter.rs`: Generates structured, streamable JSON and NDJSON outputs mapping errors to stable diagnostic codes (`FMT101` - `FMT400`).
* **Verification Gates:**
  * Exit code verification (`0` on clean, `2` on formatting mismatch, `4` on safety violation).
  * Smooth streaming integrations with IDE format-on-save systems.

### Phase 5: High-Rigidity Safety Verification & Testing
* **Objective:** Develop stress tests, idempotency checks, and validation engines.
* **Deliverables:**
  1. `validation/checker.rs`: Executes mathematical AST logic validations ($T_1 \equiv T_2$).
  2. `tests/idempotency/`: Automated harness verifying that $format(format(x)) == format(x)$ across all test files.
  3. `tests/large_workspace/`: Stress tests executing parallel, alphabetical formatting sweeps across multi-thousand-file repositories.
* **Verification Gates:**
  * 100% test coverage on mixed newline files, tabs rejection warnings (`OPM1003`), and complex nested match scopes.
  * Byte-for-byte exact reproducibility verified across Windows, macOS, and Linux pipelines.

---

## 3. Success Metrics and Verification Standards

FormatPM will be declared production-ready when it satisfies the following performance and safety targets:

1. **Zero Logic Distortion (AST Equivalence):** 100% of formatting operations must yield structurally equivalent syntax trees. If an AST mismatch occurs, the engine must trigger `FMT400` and fail-safe without modifying the original code.
2. **Byte-Level Idempotency:** The second run of `fmt format` on any source file must result in a byte-for-byte identical file, producing `0` modified bytes.
3. **Execution Speed:** The formatter must parse, normalize, and format at a minimum rate of **50,000 lines of code per second** per CPU core, ensuring instantaneous saves in editors and swift CI checks.
4. **Zero-Configuration Uniformity:** There must be no configuration flags that allow developers to alter the layout style, guaranteeing complete style cohesion across the ecosystem.
