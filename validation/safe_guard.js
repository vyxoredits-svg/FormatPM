/**
 * High-Integrity Safe Formatting Gating Coordinator (FormatPM)
 * Integrates stream normalizers, AST formatters, equivalence checkers, and idempotency validators.
 */

import fs from 'fs';
import path from 'path';
import { normalizeNewlines } from '../normalization/newline.js';
import { normalizeWhitespace } from '../normalization/whitespace.js';
import { normalizeTokens } from '../normalization/token.js';
import { analyzeIndentation } from '../normalization/indent.js';
import { OpmParser } from '../parser/opm_ast.js';
import { VpmParser } from '../parser/vpm_ast.js';
import { YamlParser } from '../parser/yaml_parser.js';
import { formatOpm } from '../formatter/originpm.js';
import { formatVpm } from '../formatter/vectorpm.js';
import { formatYaml } from '../formatter/yaml.js';
import { checkAstEquivalence } from './checker.js';

export class SafeFormatter {
  constructor(reporter) {
    this.reporter = reporter;
  }

  formatFile(filePath, dryRun = false) {
    const ext = path.extname(filePath);
    const basename = path.basename(filePath);

    if (!fs.existsSync(filePath)) {
      throw new Error(`Target file not found: '${filePath}'`);
    }

    const originalContent = fs.readFileSync(filePath, 'utf8');

    // 1. Direct Stream Lexical Normalizations
    let step1 = normalizeNewlines(originalContent);
    let step2 = normalizeWhitespace(step1);
    
    // 2. Tab Elimination and Indentation stack trace (enforced strictly on OPM/VPM files)
    if (ext === '.opm' || ext === '.vpm') {
      analyzeIndentation(step2, this.reporter, filePath);
    }

    // 3. Token logical spelling adjustments
    let step3 = normalizeTokens(step2, this.reporter, filePath);

    // 4. Parser & Formatting Visitors
    let formattedContent = "";

    try {
      if (ext === '.opm') {
        const parser = new OpmParser(step3, filePath);
        const ast = parser.parse();
        formattedContent = formatOpm(ast);
      } else if (ext === '.vpm') {
        const parser = new VpmParser(step3, filePath);
        const ast = parser.parse();
        formattedContent = formatVpm(ast);
      } else if (basename === 'manifest.yaml' || basename === 'pkg.lock') {
        const parsedObj = YamlParser.parse(step3, this.reporter, filePath);
        const kind = basename === 'manifest.yaml' ? 'manifest' : 'lockfile';
        formattedContent = formatYaml(parsedObj, kind);
      } else if (ext === '.yaml' || ext === '.yml') {
        const parsedObj = YamlParser.parse(step3, this.reporter, filePath);
        formattedContent = formatYaml(parsedObj, 'generic');
      } else {
        // Unsupported format: leave original content unchanged
        return { modified: false, output: originalContent };
      }
    } catch (err) {
      this.reporter.report("FMT400", filePath, 1, 1, originalContent,
        `Compilation parser failure during formatting visitors execution: ${err.message}`);
      return { modified: false, output: originalContent };
    }

    // 5. Mathematical AST Equivalence Verification
    const isEquivalent = checkAstEquivalence(step3, formattedContent, ext, filePath);
    if (!isEquivalent) {
      this.reporter.report("FMT400", filePath, 1, 1, originalContent,
        "Mathematical logic equivalence assertion failed! Formatted output structure diverged from original AST.");
      return { modified: false, output: originalContent };
    }

    // 6. Idempotency Verification Check: format(format(x)) === format(x)
    let reFormatted = "";
    if (ext === '.opm') {
      const p = new OpmParser(formattedContent, filePath);
      reFormatted = formatOpm(p.parse());
    } else if (ext === '.vpm') {
      const p = new VpmParser(formattedContent, filePath);
      reFormatted = formatVpm(p.parse());
    } else if (ext === '.yaml' || ext === '.yml' || basename === 'manifest.yaml' || basename === 'pkg.lock') {
      const parsed = YamlParser.parse(formattedContent, null, filePath);
      const kind = basename === 'manifest.yaml' ? 'manifest' : (basename === 'pkg.lock' ? 'lockfile' : 'generic');
      reFormatted = formatYaml(parsed, kind);
    }

    if (formattedContent !== reFormatted) {
      this.reporter.report("FMT400", filePath, 1, 1, formattedContent,
        "Idempotency violation! Formatting the visual output a second time yielded binary modifications.");
      return { modified: false, output: originalContent };
    }

    const modified = originalContent !== formattedContent;

    // 7. Safe writeback gating
    if (modified && !dryRun) {
      fs.writeFileSync(filePath, formattedContent, 'utf8');
    }

    return { modified, output: formattedContent, original: originalContent };
  }
}
