# FormatPM CLI Architecture & Programmatic Interface — `CLI.md`

Version: `0.1.0`  
Compliance: `CorePM 0.1.0`  
Ecosystem Identity: `±`  
Status: `Specification-First`  

---

## 1. Unified Command Ergonomics

To comply with CorePM's **Unified Command Ergonomics** standard (detailed in `CorePM/TOOLING.md`), all tools in the `±` ecosystem use non-interactive, deterministic commands suitable for developers, CI environments, and AI agents. 

FormatPM exposes its capabilities through the central command binary `fmt`, featuring structured streams, uniform flags, and deterministic exit codes.

---

## 2. Command Reference and Subcommands

The CLI exposes six dedicated subcommands to manage formatting, auditing, and normalization pipelines.

```mermaid
graph TD
    fmt[fmt CLI] --> format[fmt format]
    fmt --> check[fmt check]
    fmt --> diff[fmt diff]
    fmt --> normalize[fmt normalize]
    fmt --> workspace[fmt workspace]
    fmt --> validate[fmt validate]
```

### A. `fmt format [paths...]`
* **Purpose:** Formats specified files or directories in-place.
* **Behavior:** Rewrites non-compliant files to canonical standard after passing parsing, normalization, and mathematical AST verification.
* **Flags:**
  * `--dry-run`: Runs the complete formatting pipeline in memory but does not write changes to disk.
  * `--cache`: Utilizes the local build-cache database to speed up subsequent formatting runs.

### B. `fmt check [paths...]`
* **Purpose:** Checks if the target files comply with ecosystem style laws.
* **Behavior:** Scans files without altering their contents. 
* **Exit Codes:** Exits with code `0` if all files comply with style rules, or `2` if any formatting deviations or syntax errors are discovered.

### C. `fmt diff [paths...]`
* **Purpose:** Displays precise visual diffs of style violations.
* **Behavior:** Outputs Git-style colorized differences directly to `stdout`. 

### D. `fmt normalize [paths...]`
* **Purpose:** Performs stream-level lexical normalizations.
* **Behavior:** Safely sanitizes line endings (`CRLF` to `LF`), trailing spaces, and converts leading tabs to spaces without performing full syntactical AST reconstructions.
* **Usage:** Recommended for cleaning third-party files or resolving mixed spacing compile blocks.

### E. `fmt workspace [directory]`
* **Purpose:** Recursively scans and formats an entire package or multi-package workspace.
* **Behavior:** 
  1. Identifies the root `manifest.yaml` and executes formatting.
  2. Applies parallel CPU worker pools to maximize compilation speed.
  3. Sorts file scanning targets alphabetically to guarantee deterministic, reproducible runs.
  4. Automatically respects `.gitignore` and `exclude` paths listed in the workspace manifest.

### F. `fmt validate [paths...]`
* **Purpose:** Performs mathematical correctness validation.
* **Behavior:** 
  1. Runs strict idempotency checks ($format(format(S)) == format(S)$).
  2. Runs mathematical AST equivalence validations.
  3. Runs cross-platform compliance checks.
* **Exit Codes:** Exits with `0` if the code passes stability checks, or `4` if a mathematical parser-logic mismatch is detected.

---

## 3. Universal CLI Flags

These global options apply to all subcommands:

| Flag Command | Alias | Argument | Description |
| :--- | :--- | :--- | :--- |
| `--format` | `-f` | `text \| json \| ndjson` | Specifies the structured output layout for diagnostics. |
| `--verbose` | `-v` | None | Enables verbose trace logs for parser state auditing. |
| `--no-cache` | | None | Bypasses local format speed caches and forces full parsing. |
| `--exclude` | `-e` | `glob_pattern` | Excludes files matching the glob from formatting actions. |
| `--yes` | `-y` | None | Bypasses confirmation gates (enforcing non-interactive runs). |

---

## 4. Deterministic Exit Code Standards

FormatPM communicates execution results back to shells, IDE plugins, or CI engines using standardized exit codes:

* **`0` : SUCCESS** — The target files are clean, syntactically correct, and perfectly comply with ecosystem formatting laws.
* **`1` : SYNTAX ERROR** — The compiler frontend failed to parse a file due to a grammar violation.
* **`2` : FORMAT DEVIATIONS** — The check/diff subcommand found style layout variations in the files.
* **`3` : ENVIRONMENT ERROR** — A missing `manifest.yaml`, invalid CLI arguments, or lack of write privileges blocked operations.
* **`4` : SAFETY AUDIT FAILURE (`FMT400`)** — A mathematical AST equivalence violation or formatting logic corruption was detected.

---

## 5. Workspace Level Execution Mechanics

FormatPM workspace actions run under strict performance constraints:
1. **Parallel Worker Pools:** The engine spins up a thread-pool matching the system's logical CPU cores ($N$).
2. **Alphabetical File Processing:** File walking is sorted lexicographically. This eliminates the OS-specific directory-listing ordering differences (e.g. Linux `ext4` vs Windows `NTFS` sorting variations), achieving identical outputs.
3. **Local Cache Database:** Formatting results are stored in `%USERPROFILE%\.pkgpm\cache\format\` (or `~/.pkgpm/cache/format/`). Each entry contains the file path, size, modification timestamp, and a SHA-256 hash of the content. If the file is unmodified, the formatting phase is skipped.
