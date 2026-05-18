/**
 * Token Lexical Sanitizer (FormatPM)
 * Normalizes keyword capitalization, logical operators, and converts block comments to single lines.
 */

export function normalizeTokens(content, reporter = null, filePath = "") {
  let lines = content.split('\n');
  const normalizedLines = [];

  let inBlockComment = false;
  let blockCommentLines = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const lineNum = idx + 1;

    // Check block comment conversions
    if (inBlockComment) {
      const endIdx = rawLine.indexOf('*/');
      if (endIdx !== -1) {
        inBlockComment = false;
        const segment = rawLine.substring(0, endIdx).trim();
        if (segment) blockCommentLines.push(segment);
        
        // Output block comment lines converted to '#' comments
        for (const bLine of blockCommentLines) {
          normalizedLines.push(`${" ".repeat(rawLine.search(/\S/) || 0)}# ${bLine}`);
        }
        blockCommentLines = [];
        
        const rest = rawLine.substring(endIdx + 2).trim();
        if (rest) {
          lines[idx] = rest; // Reprocess the rest of the line
          idx--; 
        }
        continue;
      } else {
        blockCommentLines.push(rawLine.trim());
        continue;
      }
    }

    const startIdx = rawLine.indexOf('/*');
    if (startIdx !== -1) {
      if (reporter) reporter.report("FMT204", filePath, lineNum, startIdx + 1, rawLine);
      inBlockComment = true;
      const leadingSpaces = rawLine.substring(0, startIdx);
      const segment = rawLine.substring(startIdx + 2).trim();
      if (segment) blockCommentLines.push(segment);
      continue;
    }

    // Process normal line tokens
    let result = "";
    let inString = false;
    let stringChar = null;
    let i = 0;

    while (i < rawLine.length) {
      const char = rawLine[i];
      const nextChar = rawLine[i + 1];

      // String literal skipping
      if ((char === '"' || char === "'") && rawLine[i - 1] !== '\\') {
        if (!inString) {
          inString = true;
          stringChar = char;
        } else if (char === stringChar) {
          inString = false;
          stringChar = null;
        }
        result += char;
        i++;
        continue;
      }

      if (inString) {
        result += char;
        i++;
        continue;
      }

      // Skip single line comments immediately
      if (char === '#') {
        result += rawLine.substring(i);
        break;
      }

      // Check logical operator replacements
      if (char === '&' && nextChar === '&') {
        if (reporter) reporter.report("FMT201", filePath, lineNum, i + 1, rawLine, "Non-canonical '&&' operator detected. Use 'and'.");
        result += "and";
        i += 2;
        continue;
      }

      if (char === '|' && nextChar === '|') {
        if (reporter) reporter.report("FMT201", filePath, lineNum, i + 1, rawLine, "Non-canonical '||' operator detected. Use 'or'.");
        result += "or";
        i += 2;
        continue;
      }

      if (char === '!' && nextChar !== '=') {
        // Exclude != comparisons
        if (reporter) reporter.report("FMT201", filePath, lineNum, i + 1, rawLine, "Non-canonical '!' operator detected. Use 'not'.");
        result += "not ";
        i++;
        continue;
      }

      // Standardize boolean and none casing
      const remaining = rawLine.substring(i);
      const trueMatch = remaining.match(/^(true)\b/);
      if (trueMatch) {
        if (reporter) reporter.report("FMT202", filePath, lineNum, i + 1, rawLine, "Lowercase boolean 'true' detected. Standard form is 'True'.");
        result += "True";
        i += 4;
        continue;
      }

      const falseMatch = remaining.match(/^(false)\b/);
      if (falseMatch) {
        if (reporter) reporter.report("FMT202", filePath, lineNum, i + 1, rawLine, "Lowercase boolean 'false' detected. Standard form is 'False'.");
        result += "False";
        i += 5;
        continue;
      }

      const nullMatch = remaining.match(/^(null|nil|None)\b/);
      if (nullMatch) {
        if (reporter) reporter.report("FMT202", filePath, lineNum, i + 1, rawLine, `Non-canonical empty value '${nullMatch[1]}' detected. Use lowercase 'none'.`);
        result += "none";
        i += nullMatch[1].length;
        continue;
      }

      result += char;
      i++;
    }

    normalizedLines.push(result);
  }

  return normalizedLines.join('\n');
}
