/**
 * Newline Normalization Module (FormatPM)
 * Strictly normalizes CRLF (\r\n) to LF (\n) and guarantees canonical EOF newline termination.
 */

export function normalizeNewlines(content) {
  // Convert all CRLF to LF
  let normalized = content.replace(/\r\n/g, '\n');
  // Convert isolated CR to LF
  normalized = normalized.replace(/\r/g, '\n');

  // Strip all trailing empty blank lines
  while (normalized.endsWith('\n\n')) {
    normalized = normalized.slice(0, -1);
  }

  // Ensure file ends with exactly one newline character
  if (normalized.length > 0 && !normalized.endsWith('\n')) {
    normalized += '\n';
  } else if (normalized === '\n') {
    normalized = '';
  }

  return normalized;
}
