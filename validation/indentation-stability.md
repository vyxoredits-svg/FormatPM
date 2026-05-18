# Indentation Scoping Stack & Tab-Ban Stability
## Domain: Layout Structure Scanner

The `±` ecosystem relies entirely on **visual indentation-based scoping** to organize program blocks, functions, workflows, and logical constructs. FormatPM includes a strict indentation stack tracking engine (`normalization/indent.js`) that enforces math layout laws while executing style audits.

---

## 1. Mathematical Column Rules

To guarantee layout readability, three strict mathematical constraints are enforced:

* **Tab Ban (`FMT101`):** Tab characters (`\t`) are strictly banned from indentation margins. Codebases must align exclusively using space characters.
* **4-Space Multiples (`FMT102`):** Indentation depth offsets must represent a strict mathematical multiple of 4 spaces (e.g., 0, 4, 8, 12, 16).
* **Single-Block Scope Transitions:** Indentation can only increase by exactly 4 spaces (`+4`) when opening a new block scope. Deep visual jumps (such as `0` to `8` spaces) are caught as malformed leaps.

---

## 2. Indentation Stack Engine Mechanics

The scope tracker processes lines using a standard stack-tracking algorithm:

```text
Let scopeStack = [0] (Base index representing global module level scope)
For each line with indentation space count C:
   Let activeDepth = top of scopeStack
   
   If C > activeDepth:
      If C - activeDepth == 4:
         Push C onto scopeStack
         Yield INDENT token
      Else:
         Flag FMT102 (Malformed depth jump)
         Align scopeStack to activeDepth + 4 (Auto-recovery)
         
   If C < activeDepth:
      Pop scopeStack until top equals C
      If C is not found in scopeStack:
         Flag FMT103 (Unaligned outdent boundary)
```

---

## 3. High-Security Edge Cases Resolved

Through dogfooding validation, two structural edge-cases were successfully resolved:

1. **Free-Form Block Comment Skip:** Text inside multi-line block comments (`/* ... */`) can contain random margins. The analyzer tracks comment entry/exit and completely skips lines inside comments to prevent false positive indentation errors.
2. **Language Target Restrictions:** YAML files naturally utilize 2-space configurations. Indentation checks are restricted exclusively to `.opm` (OriginPM) and `.vpm` (VectorPM) targets, bypassing `.yaml` or `.lock` configuration profiles.
