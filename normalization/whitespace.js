/**
 * Whitespace & Space Compression Module (FormatPM)
 * Cleans trailing whitespace and collapses double internal spacing outside string literals.
 */

export function normalizeWhitespace(content) {
  const lines = content.split('\n');
  const normalizedLines = lines.map(line => {
    // Trim trailing spacing immediately
    const trimmed = line.trimEnd();
    if (!trimmed) return ""; // Collapse lines containing only whitespace

    let result = "";
    let inString = false;
    let stringChar = null;
    let spaceCount = 0;
    
    // Scan line character by character to bypass string literals safely
    let firstCharIndex = trimmed.search(/\S/);
    if (firstCharIndex === -1) firstCharIndex = 0;

    // Preserve initial indentation exactly
    result += trimmed.substring(0, firstCharIndex);

    for (let i = firstCharIndex; i < trimmed.length; i++) {
      const char = trimmed[i];

      if ((char === '"' || char === "'") && trimmed[i - 1] !== '\\') {
        if (!inString) {
          inString = true;
          stringChar = char;
        } else if (char === stringChar) {
          inString = false;
          stringChar = null;
        }
      }

      if (inString) {
        result += char;
        spaceCount = 0;
      } else {
        if (char === ' ') {
          spaceCount++;
          if (spaceCount === 1) {
            result += ' ';
          }
        } else {
          result += char;
          spaceCount = 0;
        }
      }
    }

    return result;
  });

  return normalizedLines.join('\n');
}
