# FormatPM Testing Directory — `tests/`

This folder orchestrates the complete suite of visual and structural checks used to prove the correctness of FormatPM.

## Test Suites

1. **`idempotency/`:** Verifies that a second sweep of formatting results in zero binary byte changes ($format(format(x)) == format(x)$).
2. **`indentation/`:** Validates error triggers for mixed spacing, unaligned margins, and extreme outdents.
3. **`large_workspace/`:** Tests parallel thread pooling and file order determinism across huge repositories.
4. **`reproducibility/`:** Confirms identical binary outputs regardless of executing OS or hardware environment.
