/**
 * Stable FormatPM Diagnostic Error and Warning Codes (FMT100 - FMT400)
 */

export const DIAGNOSTIC_CODES = {
  FMT101: {
    code: "FMT101",
    severity: "Error",
    category: "INDENTATION",
    message: "Leading tab character detected inside visual indentation block.",
    remediation: "Convert leading tabs to 4-space alignments by running 'fmt normalize'."
  },
  FMT102: {
    code: "FMT102",
    severity: "Error",
    category: "INDENTATION",
    message: "Indentation column offset is not a mathematical multiple of 4 spaces.",
    remediation: "Ensure indentation is strictly structured in multiples of 4 spaces."
  },
  FMT103: {
    code: "FMT103",
    severity: "Error",
    category: "INDENTATION",
    message: "Outdent depth mismatch. Line offset does not match any active scope in stack.",
    remediation: "Check block indentation boundaries and ensure blocks align with outer scope offsets."
  },
  FMT201: {
    code: "FMT201",
    severity: "Warning",
    category: "TOKENIZATION",
    message: "Non-canonical logical operator symbol detected. Suffix operator forms are banned.",
    remediation: "Use standard lowercase operator keywords: 'and', 'or', 'not'."
  },
  FMT202: {
    code: "FMT202",
    severity: "Warning",
    category: "TOKENIZATION",
    message: "Casing violation on keyword or boolean representation.",
    remediation: "Format keywords in strictly lowercase, and booleans in PascalCase ('True', 'False')."
  },
  FMT203: {
    code: "FMT203",
    severity: "Warning",
    category: "TOKENIZATION",
    message: "Trailing whitespace or Windows-style line endings (CRLF) detected.",
    remediation: "Clean trailing margins and normalize line endings to standard LF."
  },
  FMT204: {
    code: "FMT204",
    severity: "Warning",
    category: "TOKENIZATION",
    message: "Multi-line block comments (e.g. /* ... */) are banned under the Single Comment Standard.",
    remediation: "Reformat block comments to a sequence of single-line '#' comments."
  },
  FMT301: {
    code: "FMT301",
    severity: "Warning",
    category: "CONFIGURATION",
    message: "Lexicographical ordering violation inside dependency maps or capability whitelists.",
    remediation: "Reorder fields alphabetically to guarantee stable, deterministic git histories."
  },
  FMT302: {
    code: "FMT302",
    severity: "Error",
    category: "CONFIGURATION",
    message: "Incorrect tag indentation or block sequence in manifest.yaml.",
    remediation: "Reformat configuration blocks to comply strictly with canonical yaml schemas."
  },
  FMT400: {
    code: "FMT400",
    severity: "Fatal",
    category: "VALIDATION",
    message: "Mathematical structural AST logic equivalence validation failed.",
    remediation: "Formatting was aborted to prevent code corruption. Please report this parser/emitter mismatch."
  }
};

export function getDiagnostic(code) {
  return DIAGNOSTIC_CODES[code] || {
    code: "FMT_UNKNOWN",
    severity: "Error",
    category: "GENERAL",
    message: "An unknown formatting anomaly was detected.",
    remediation: "Run formatting verification to validate structural compliance."
  };
}
