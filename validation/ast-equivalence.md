# AST Equivalence & Semantic Preservation Proof
## Domain: Mathematical Equivalence Safety Gate

Under the core laws of the `±` ecosystem, **formatting must never modify program execution logic, reorder executable constructs, or alter compiler semantics.** FormatPM mathematically guarantees this invariant by running an active **AST Equivalence Safety Gate** (`validation/checker.js`) on every formatted file before writing changes to disk.

---

## 1. The AST Equivalence Theorem

Let $S$ be a source file representing a syntactically valid program in OriginPM or VectorPM.
Let $F$ be the formatted visual output produced by the formatting visitor $E$:
$$F = E(P(S))$$
where:
* $P$ is the compiler-parser mapping source text to a structured syntax tree ($P: Text \rightarrow AST$).
* $E$ is the emitter-visitor mapping the AST back to canonical visual text ($E: AST \rightarrow Text$).

We define two syntax trees:
1. $AST_1 = P(S)$ (The AST parsed from the normalized original source stream).
2. $AST_2 = P(F)$ (The AST parsed from the formatted visual representation).

**Theorem:** Formatting is semantic-preserving if and only if $AST_1 \equiv AST_2$.
If $AST_1 \not\equiv AST_2$, FormatPM immediately aborts writing, throws diagnostic code `FMT400` (Fatal Validation Mismatch), and preserves the original file $S$ byte-for-byte.

---

## 2. Recursive Structural Equivalence Proof Matrix

To verify that $AST_1 \equiv AST_2$, `checker.js` recursively walks both JSON structures, stripping visual layout properties (such as exact whitespace columns) while validating all execution-critical branches:

| Node Construction | Structural Equivalence Rules Asserted | Ignored Layout Noise |
| :--- | :--- | :--- |
| **Declarations** | Types, names, modifier keywords (`pub`, `async`), parameter definitions, and return types must match. | Spacing around types and commas. |
| **Function Parameters** | Exact array sequence of names and types must match. | Variable whitespace offsets. |
| **Statement Blocks** | Token streams, operator sequences, calls, variables, and comments must match in precise order. | Multiple empty lines, tab boundaries. |
| **YAML Configurations** | Key mappings and child attributes must match. | Line arrangement and property keys order. |

---

## 3. Equivalence Abort & Auto-Recovery Workflow

If an equivalence anomaly occurs (e.g. if the emitter fails to print a statement or token), the system aborts safe-writes:

```
[SafeFormatter execution]
       │
       ▼
 Emitted: formattedContent
       │
       ▼
 checkAstEquivalence(step3, formattedContent)
       │
  ┌────┴────┐
  ▼         ▼
[PASS]   [FAIL] ──► 1. Capture original contents in memory
  │                 2. Cancel disk write operations
  │                 3. Call DiagnosticReporter with FMT400
  │                 4. Print AST divergence details and paths
  ▼                 5. Exit compiler runner with exit status 1
[Writeback]
```

> [!IMPORTANT]
> **Idempotency Multiplier:** Every format pass is immediately followed by a second formatting check:
> $$E(P(E(P(S)))) \equiv E(P(S))$$
> This guarantees that the layout engine stabilizes on its first visual pass and introduces zero subsequent drift.
