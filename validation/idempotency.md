# Styling Idempotency Stability Proof
## Domain: Visual Compiler Stability Gate

An industrial-grade formatter must be mathematically **idempotent**. Once a file has been formatted, running the formatter on it a second (or $N$-th) time must make absolutely no changes to the file.

---

## 1. Mathematical Definition of Idempotency

Let $f(x)$ be the formatting operation on a source file $x$.
**Idempotency** requires that:
$$f(f(x)) \equiv f(x)$$

For any integer $N \ge 1$:
$$f^N(x) \equiv f(x)$$

If this property is violated, the formatter will produce binary modifications and git noise every time it runs on the codebase, which is unacceptable for production tools.

---

## 2. Dynamic 10-Pass Idempotency Verification

Our automated dogfooding suite (`tests/dogfood.js`) verifies styling stability by executing a **10-Pass Idempotency Stress Check**:

```
[Raw Input file] ──► Format Pass 1 (S_1) ──► Compute SHA256 (H_1)
                         │
                         ▼
                     Format Pass 2 (S_2) ──► Assert H_2 ≡ H_1
                         │
                         ▼
                        ...
                         │
                         ▼
                     Format Pass 10 (S_10) ──► Assert H_10 ≡ H_1
```

During this test run, FormatPM formatted a complex source file containing various operations, logical blocks, comments, and spacing alignments, and successfully verified that **all 10 hashes were 100% identical**.

---

## 3. Structural Rules Enforcing Stability

Idempotency is built directly into our spacing and emitter rules:
* **Opening/Closing Parentheses:** Spacing rules check surrounding context so that spaces are never inserted or removed on subsequent passes.
* **Newline Spacing:** File-level declarations (types, modules, functions) are separated by exactly two empty lines, and block comments are formatted in a single pass.
* **Deterministic Configuration sorting:** Out-of-order lists inside `manifest.yaml` and `pkg.lock` are rearranged alphabetically on the first pass. Subsequent runs find them already sorted, resulting in zero drift.
