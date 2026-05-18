/**
 * Custom Non-Destructive YAML Parser & Order Auditor (FormatPM)
 * Parses manifest.yaml and pkg.lock files while auditing lexicographical sorting.
 */

export class YamlParser {
  static tokenizeLine(rawLine) {
    const commentIdx = rawLine.indexOf('#');
    const line = commentIdx !== -1 ? rawLine.substring(0, commentIdx) : rawLine;
    const commentVal = commentIdx !== -1 ? rawLine.substring(commentIdx) : null;
    const trimmed = line.trim();

    if (!trimmed) {
      return { isEmpty: true, commentOnly: !!commentVal, commentVal };
    }

    const indent = rawLine.search(/\S/);

    let isListItem = false;
    let rest = trimmed;
    if (trimmed.startsWith('- ')) {
      isListItem = true;
      rest = trimmed.substring(2).trim();
    }

    const colonIdx = rest.indexOf(':');
    if (colonIdx !== -1) {
      const key = rest.substring(0, colonIdx).trim();
      const value = rest.substring(colonIdx + 1).trim();
      return {
        indent,
        isListItem,
        key,
        value,
        isEmpty: false,
        commentVal
      };
    }

    return {
      indent,
      isListItem,
      key: null,
      value: rest,
      isEmpty: false,
      commentVal
    };
  }

  static parse(content, reporter = null, filePath = "manifest.yaml") {
    const rawLines = content.split(/\r?\n/);
    const lines = rawLines.map(line => this.tokenizeLine(line));
    
    // Perform lexicographical audits while parsing
    this.auditLexicographicalOrdering(lines, rawLines, reporter, filePath);

    return this.parseRange(lines, 0, lines.length - 1);
  }

  static parseRange(lines, startIndex, endIndex) {
    let result = null;
    let i = startIndex;

    while (i <= endIndex) {
      const line = lines[i];
      if (line.isEmpty) {
        i++;
        continue;
      }

      if (line.isListItem) {
        if (result === null) result = [];

        const childEnd = this.findBlockEnd(lines, i, endIndex);
        const parsedChild = this.parseListItem(lines, i, childEnd);
        result.push(parsedChild);
        i = childEnd + 1;
        continue;
      }

      if (line.key !== null) {
        if (result === null) result = {};

        const childEnd = this.findBlockEnd(lines, i, endIndex);
        if (childEnd > i) {
          result[line.key] = this.parseRange(lines, i + 1, childEnd);
        } else {
          result[line.key] = this.parseValue(line.value);
        }
        i = childEnd + 1;
        continue;
      }

      if (line.value !== null) {
        if (result === null) result = this.parseValue(line.value);
      }
      i++;
    }

    return result === null ? {} : result;
  }

  static findBlockEnd(lines, index, endIndex) {
    const baseIndent = lines[index].indent;
    let end = index;
    for (let j = index + 1; j <= endIndex; j++) {
      if (lines[j].isEmpty) continue;
      if (lines[j].indent > baseIndent) {
        end = j;
      } else {
        break;
      }
    }
    return end;
  }

  static parseListItem(lines, index, endIndex) {
    const line = lines[index];
    if (line.key !== null) {
      if (endIndex > index) {
        return { [line.key]: this.parseRange(lines, index + 1, endIndex) };
      } else {
        return { [line.key]: this.parseValue(line.value) };
      }
    }
    return this.parseValue(line.value);
  }

  static parseValue(val) {
    val = val.trim();
    if (val === '{}') return {};
    if (val.startsWith('{') && val.endsWith('}')) {
      return this.parseInlineMap(val);
    }
    if (val.startsWith('[') && val.endsWith(']')) {
      return val.slice(1, -1).split(',').map(s => this.stripQuotes(s.trim())).filter(s => s);
    }
    return this.stripQuotes(val);
  }

  static stripQuotes(s) {
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      return s.slice(1, -1);
    }
    return s;
  }

  static parseInlineMap(s) {
    if (s.startsWith('{') && s.endsWith('}')) {
      s = s.slice(1, -1);
    }
    const result = {};
    const parts = s.split(',');
    for (const p of parts) {
      const idx = p.indexOf(':');
      if (idx !== -1) {
        const k = this.stripQuotes(p.substring(0, idx).trim());
        const v = this.stripQuotes(p.substring(idx + 1).trim());
        result[k] = v;
      }
    }
    return result;
  }

  static auditLexicographicalOrdering(lines, rawLines, reporter, filePath) {
    // Walks the tokenized line tree and verifies sorting of adjacent elements at same indent depth
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (line.isEmpty) {
        i++;
        continue;
      }

      // Check adjacent maps ordering
      if (line.key === "dependencies" || line.key === "dev-dependencies" || line.key === "packages") {
        const blockEnd = this.findBlockEnd(lines, i, lines.length - 1);
        const childKeys = [];
        const childLines = [];
        
        for (let k = i + 1; k <= blockEnd; k++) {
          const cLine = lines[k];
          if (cLine.isEmpty) continue;
          if (cLine.indent === line.indent + 2 && cLine.key !== null) {
            childKeys.push(cLine.key);
            childLines.push({ key: cLine.key, num: k + 1, raw: rawLines[k] });
          }
        }

        // Verify child keys are strictly sorted
        for (let idx = 0; idx < childKeys.length - 1; idx++) {
          if (childKeys[idx].localeCompare(childKeys[idx + 1]) > 0) {
            if (reporter) {
              reporter.report("FMT301", filePath, childLines[idx + 1].num, 1, childLines[idx + 1].raw,
                `Lexicographical sorting violation inside dependencies map: '${childKeys[idx + 1]}' should appear before '${childKeys[idx]}'`);
            }
          }
        }
      }

      // Check adjacent capabilities ordering
      if (line.key === "capabilities") {
        const blockEnd = this.findBlockEnd(lines, i, lines.length - 1);
        const capNames = [];
        const capLines = [];

        for (let k = i + 1; k <= blockEnd; k++) {
          const cLine = lines[k];
          if (cLine.isEmpty) continue;
          if (cLine.indent === line.indent + 2 && cLine.isListItem && cLine.key !== null) {
            capNames.push(cLine.key);
            capLines.push({ key: cLine.key, num: k + 1, raw: rawLines[k] });
          }
        }

        for (let idx = 0; idx < capNames.length - 1; idx++) {
          if (capNames[idx].localeCompare(capNames[idx + 1]) > 0) {
            if (reporter) {
              reporter.report("FMT301", filePath, capLines[idx + 1].num, 1, capLines[idx + 1].raw,
                `Lexicographical sorting violation inside capabilities whitelist: '${capNames[idx + 1]}' should appear before '${capNames[idx]}'`);
            }
          }
        }
      }

      i++;
    }
  }

  static stringify(obj, indent = 0) {
    let result = "";
    const pad = " ".repeat(indent);
    const sortedKeys = Object.keys(obj).sort();

    for (const key of sortedKeys) {
      const val = obj[key];
      if (val === null || val === undefined) continue;

      if (Array.isArray(val)) {
        result += `${pad}${key}:\n`;
        const sortedArray = [...val].sort((a, b) => {
          if (typeof a === 'string' && typeof b === 'string') return a.localeCompare(b);
          if (typeof a === 'object' && typeof b === 'object') {
            const ak = Object.keys(a)[0];
            const bk = Object.keys(b)[0];
            return ak.localeCompare(bk);
          }
          return 0;
        });

        for (const item of sortedArray) {
          if (typeof item === 'object') {
            const innerKey = Object.keys(item)[0];
            const innerVal = item[innerKey];
            result += `${pad}  - ${innerKey}:\n`;
            if (Array.isArray(innerVal)) {
              const sortedInnerVal = [...innerVal].sort();
              for (const innerItem of sortedInnerVal) {
                result += `${pad}      - "${innerItem}"\n`;
              }
            } else {
              result += `${pad}      - "${innerVal}"\n`;
            }
          } else {
            result += `${pad}  - "${item}"\n`;
          }
        }
      } else if (typeof val === 'object') {
        result += `${pad}${key}:\n`;
        result += this.stringify(val, indent + 2);
      } else {
        result += `${pad}${key}: "${val}"\n`;
      }
    }
    return result;
  }
}
