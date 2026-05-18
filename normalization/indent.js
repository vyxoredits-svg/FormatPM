/**
 * Indentation Scoping and Tab Elimination Engine (FormatPM)
 * Tracks active scope stack depth, handles tab bans, and yields virtual INDENT/OUTDENT tokens.
 */

export function analyzeIndentation(content, reporter = null, filePath = "") {
  const lines = content.split('\n');
  const scopeStack = [0];
  const virtualTokens = [];

  let inBlockComment = false;
  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const lineNum = idx + 1;

    // Skip scanning inside multi-line block comments
    if (inBlockComment) {
      if (rawLine.includes("*/")) {
        inBlockComment = false;
      }
      continue;
    }
    if (rawLine.includes("/*")) {
      inBlockComment = true;
      if (rawLine.includes("*/")) {
        inBlockComment = false;
      }
      continue;
    }

    // 1. Skip completely empty lines inside scopes
    if (!rawLine.trim()) {
      continue;
    }

    // 2. Scan for illegal leading tab characters
    const leadingSpacesMatch = rawLine.match(/^([ \t]*)/);
    const leadingMargin = leadingSpacesMatch ? leadingSpacesMatch[1] : "";
    
    if (leadingMargin.includes('\t')) {
      if (reporter) {
        reporter.report("FMT101", filePath, lineNum, leadingMargin.indexOf('\t') + 1, rawLine);
      } else {
        throw new Error(`[FMT101] Mixed spacing detected on line ${lineNum}: leading tab inside indentation margin.`);
      }
    }

    const currentSpaces = leadingMargin.length;

    // 3. Verify indentation is a multiple of 4 spaces
    if (currentSpaces % 4 !== 0) {
      if (reporter) {
        reporter.report("FMT102", filePath, lineNum, currentSpaces + 1, rawLine,
          `Indentation of ${currentSpaces} spaces is not a mathematical multiple of 4.`);
      }
    }

    // 4. Trace depth transitions
    let activeDepth = scopeStack[scopeStack.length - 1];

    if (currentSpaces > activeDepth) {
      // Must increase exactly by 4 spaces
      const step = currentSpaces - activeDepth;
      if (step === 4) {
        scopeStack.push(currentSpaces);
        virtualTokens.push({ type: "INDENT", line: lineNum, depth: currentSpaces });
      } else {
        if (reporter) {
          reporter.report("FMT102", filePath, lineNum, currentSpaces + 1, rawLine,
            `Malformed block depth jump from ${activeDepth} to ${currentSpaces} spaces. Expected strictly +4 offset.`);
        }
        // Auto-correct recovery logic: align scope stack
        scopeStack.push(activeDepth + 4);
        virtualTokens.push({ type: "INDENT", line: lineNum, depth: activeDepth + 4 });
      }
    } else if (currentSpaces < activeDepth) {
      // Pop stack until matching indentation is reached
      let matched = false;
      while (scopeStack.length > 0) {
        const top = scopeStack[scopeStack.length - 1];
        if (top === currentSpaces) {
          matched = true;
          break;
        }
        scopeStack.pop();
        virtualTokens.push({ type: "OUTDENT", line: lineNum, depth: top - 4 });
      }

      if (!matched) {
        if (reporter) {
          reporter.report("FMT103", filePath, lineNum, currentSpaces + 1, rawLine,
            `Unaligned outdent: indentation depth ${currentSpaces} does not match any active scope block.`);
        }
      }
    }
  }

  // 5. Clean remaining indentation stacks at EOF
  while (scopeStack.length > 1) {
    const top = scopeStack.pop();
    virtualTokens.push({ type: "OUTDENT", line: lines.length, depth: top - 4 });
  }

  return virtualTokens;
}
