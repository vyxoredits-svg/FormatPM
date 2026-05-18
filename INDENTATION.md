# FormatPM Indentation & Scoping Specification — `INDENTATION.md`

Version: `0.1.0`  
Compliance: `CorePM 0.1.0`  
Ecosystem Identity: `±`  
Status: `Specification-First`  

---

## 1. The Indentation Philosophy

OriginPM and VectorPM are structural, indentation-based languages. Because visual structure directly dictates logical execution scope, indentation formatting is not merely cosmetic—it has semantic weight. FormatPM acts as the strict mathematical coordinator of visual scoping, guaranteeing that indentation is clean, unambiguous, and perfectly aligned across all platforms.

---

## 2. Mathematically Strict 4-Space Scoping

FormatPM enforces a strict **4-space indentation standard** for all block nestings. 

### A. The Golden Rule
* **Standard:** Every nested scope level must increase the indentation by exactly **4 space characters** (` `, byte `0x20`).
* **Non-conforming Spacing:** Any line whose indentation is not a multiple of 4 spaces (e.g., 2, 3, 5, 6, 7 spaces) represents an illegal layout.
* **Auto-Correction Bounds:**
  1. During check/diff, non-4-space aligned margins are flagged as critical formatting violations (`FMT102`).
  2. The AST formatter auto-aligns all statements inside a block to matches of `depth * 4` spaces, based on the node hierarchy of the abstract syntax tree.

### B. Visual Block Starters (The Colon Standard)
Any construct that opens a new visual block must end with a trailing colon (`:`). The colon serves as the syntactic marker that tells the parser to expect a scope transition on the subsequent lines:
* **Allowed Block Starters:** `type:`, `function():`, `if:`, `else if:`, `else:`, `while:`, `match:`, `step:`, `pipeline:`, `workflow:`.
* **Visual Representation:**
```python
# Parent block (Depth 0)
pub function processData(x: Int) -> Bool:
    # Child block (Depth 1 - Indented by 4 spaces)
    if x > 100:
        # Grandchild block (Depth 2 - Indented by 8 spaces)
        return True
    else:
        return False
```

---

## 3. Mixed Spacing Rejection & Tab Bans

To eliminate the classic "tabs vs. spaces" visual discrepancies and compilation failures, the `±` ecosystem enforces a total ban on horizontal tab characters (`\t`, byte `0x09`) in code indentation:

### A. Mixed Spacing Rejection (Error `OPM1003` / `FMT101`)
* **Standard:** A source file must never contain tab characters in leading indentation lines.
* **Lexer Enforcement:** The lexical analyzer sweeps the beginning of every line. If a tab character is encountered within the leading spacing margins, compilation and formatting are instantly aborted.
* **Error Trigger:** The tool throws a high-priority diagnostic error:
  * **Code:** `FMT101` (aligned with compiler error `OPM1003`)
  * **Reason:** "Mixed spacing rejected: leading tab detected in indentation boundary."
  * **Remediation:** The CLI will recommend running `fmt normalize` which converts all leading tabs to 4 spaces safely before editing.

---

## 4. Scope Stack Mechanics & Virtual Tokens

The formatter and compiler use a **Scope Stack** during lexical analysis to track depth and yield virtual scoping tokens:

```mermaid
stateDiagram-v2
    [*] --> Depth_0: Initialize Stack [0]
    Depth_0 --> Depth_1: Indent 4 Spaces (Push 4, Yield INDENT)
    Depth_1 --> Depth_2: Indent 8 Spaces (Push 8, Yield INDENT)
    Depth_2 --> Depth_1: Outdent 4 Spaces (Pop 8, Yield OUTDENT)
    Depth_1 --> Depth_0: Outdent 0 Spaces (Pop 4, Yield OUTDENT)
    Depth_0 --> [*]: EOF (Flush Stack, Yield Remaining OUTDENTs)
```

### A. The Scope Stack
The parser maintains a stack of integers representing the column offsets of active indentation blocks, initialized as `[0]`.

### B. Scoping Rules
For each line parsed:
1. Let $S$ be the number of leading spaces on the active line.
2. Let $D$ be the value at the top of the stack (current scope depth).
3. If $S > D$:
   * If $S - D == 4$: Push $S$ onto the stack and yield a virtual `INDENT` token.
   * If $S - D \neq 4$: Flag an indentation mismatch violation (`FMT102`). The offset is corrected to $D + 4$ in the formatted AST.
4. If $S < D$:
   * The compiler pops values off the stack until it finds an integer matching $S$.
   * For every value popped, it yields a virtual `OUTDENT` token.
   * If no matching value is found (e.g., stack has `[0, 4, 8]` and $S$ is 2), it triggers an unaligned outdent diagnostic error (`FMT103`).
5. If $S == D$: No visual scope change occurs; standard statement parsing continues.

### C. End-of-File Scoping
Upon hitting the End-Of-File (EOF), the parser flushes all remaining indentation levels on the stack (except 0) and yields a corresponding `OUTDENT` token for each depth popped, ensuring all nested scopes are syntactically closed.

---

## 5. Visual Formatting Constraints for Specific Scopes

1. **Multiline List & Maps:** Lists inside type fields, arguments, or custom schemas that span multiple lines must align their brackets and have children indented by exactly $+4$ spaces relative to the declaration level.
2. **Method Chaining:** Nested pipelines or chained step calling sequences must align on their dot (`.`) operators, offset by $+4$ spaces if wrapped to a new line.
3. **Empty Lines inside Scopes:** An empty line inside an indentation block must carry no visual indentation spaces itself (trailing whitespace normalization rules will sweep them, leaving a pure `\n`).
