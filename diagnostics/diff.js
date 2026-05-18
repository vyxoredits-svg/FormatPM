/**
 * FormatPM ANSI colorized unified differential highlighter
 */

export function generateDiff(original, formatted, filePath = "Source File") {
  const origLines = original.split(/\r?\n/);
  const fmtLines = formatted.split(/\r?\n/);
  
  let hasChanges = false;
  let diffOut = `\x1b[1m[FMT_DIFF] Changes required for file: ${filePath}\x1b[0m\n`;

  const maxLines = Math.max(origLines.length, fmtLines.length);
  
  let i = 0;
  let j = 0;

  while (i < origLines.length || j < fmtLines.length) {
    const oLine = origLines[i];
    const fLine = fmtLines[j];

    if (oLine === fLine) {
      // Unchanged lines (skipped or grayed in compact view)
      i++;
      j++;
    } else {
      hasChanges = true;
      
      if (i < origLines.length && (j >= fmtLines.length || !fmtLines.slice(j).includes(oLine))) {
        // Line was deleted or changed
        diffOut += `\x1b[90mLine ${i + 1}:\x1b[0m \x1b[31m- ${oLine}\x1b[0m\n`;
        i++;
      }
      
      if (j < fmtLines.length && (i >= origLines.length || !origLines.slice(i).includes(fLine))) {
        // Line was added or changed
        diffOut += `\x1b[90mLine ${j + 1}:\x1b[0m \x1b[32m+ ${fLine}\x1b[0m\n`;
        j++;
      }
    }
  }

  return { hasChanges, diffString: hasChanges ? diffOut : "" };
}
