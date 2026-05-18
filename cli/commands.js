/**
 * FormatPM Subcommand Router & Interface Implementation (FormatPM)
 * Connects CLI flags and targets directly to engine components.
 */

import fs from 'fs';
import path from 'path';
import { SafeFormatter } from '../validation/safe_guard.js';
import { generateDiff } from '../diagnostics/diff.js';
import { WorkspaceCoordinator } from '../workspace/coordinator.js';
import { normalizeNewlines } from '../normalization/newline.js';
import { normalizeWhitespace } from '../normalization/whitespace.js';
import { normalizeTokens } from '../normalization/token.js';
import { analyzeIndentation } from '../normalization/indent.js';

export function runFormat(paths, reporter, dryRun = false) {
  const formatter = new SafeFormatter(reporter);
  let totalFormatted = 0;

  for (const p of paths) {
    const res = formatter.formatFile(p, dryRun);
    if (res.modified) {
      totalFormatted++;
      if (dryRun) {
        console.log(`\x1b[33m[CHECK] File would be modified: ${p}\x1b[0m`);
      } else {
        console.log(`\x1b[32m[FORMATTED] In-place rewrites completed for: ${p}\x1b[0m`);
      }
    } else {
      console.log(`\x1b[90m[CLEAN] File already in canonical format: ${p}\x1b[0m`);
    }
  }

  reporter.flush();
}

export function runCheck(paths, reporter) {
  const formatter = new SafeFormatter(reporter);
  let hasDeviations = false;

  for (const p of paths) {
    const res = formatter.formatFile(p, true); // Runs in dry-run mode
    if (res.modified) {
      hasDeviations = true;
      console.error(`\x1b[31m[MISMATCH] Formatting deviations found in: ${p}\x1b[0m`);
    } else {
      console.log(`\x1b[32m[OK] File complies with canonical style: ${p}\x1b[0m`);
    }
  }

  reporter.flush();

  if (hasDeviations || reporter.hasErrors()) {
    process.exit(2); // Exit with code 2 on style deviations
  }
}

export function runDiff(paths, reporter) {
  const formatter = new SafeFormatter(reporter);

  for (const p of paths) {
    const res = formatter.formatFile(p, true);
    if (res.modified) {
      const diff = generateDiff(res.original, res.output, p);
      if (diff.hasChanges) {
        console.log(diff.diffString);
      }
    } else {
      console.log(`\x1b[90mNo visual changes required for: ${p}\x1b[0m`);
    }
  }

  reporter.flush();
}

export function runNormalize(paths, dryRun = false) {
  let normalizedCount = 0;

  for (const p of paths) {
    if (!fs.existsSync(p)) continue;
    const content = fs.readFileSync(p, 'utf8');

    // Run direct stream normalizations only, bypass full parsing/emitters
    let step1 = normalizeNewlines(content);
    let step2 = normalizeWhitespace(step1);
    let step3 = normalizeTokens(step2, null, p);

    const isModified = content !== step3;
    if (isModified) {
      normalizedCount++;
      if (!dryRun) {
        fs.writeFileSync(p, step3, 'utf8');
        console.log(`\x1b[32m[NORMALIZED] Lexical stream cleanup completed for: ${p}\x1b[0m`);
      } else {
        console.log(`\x1b[33m[CHECK] Stream changes required for: ${p}\x1b[0m`);
      }
    } else {
      console.log(`\x1b[90m[CLEAN] Stream already clean: ${p}\x1b[0m`);
    }
  }
}

export async function runWorkspace(dir, reporter, dryRun = false, useCache = true) {
  console.log(`\x1b[36m➔ Recursive workspace scan initiated at: ${path.resolve(dir)}\x1b[0m`);
  const coordinator = new WorkspaceCoordinator(dir, reporter, dryRun);
  const summary = await coordinator.run(useCache);

  console.log(`\x1b[32m[WORKSPACE SUMMARY] Processing finished in ${summary.durationMs}ms.\x1b[0m`);
  console.log(` -> Files Audited: ${summary.totalFilesChecked}`);
  console.log(` -> Files Modified: ${summary.modifiedFiles}`);
}

export function runValidate(paths, reporter) {
  const formatter = new SafeFormatter(reporter);

  for (const p of paths) {
    if (!fs.existsSync(p)) continue;
    const content = fs.readFileSync(p, 'utf8');

    // Runs stream indentations and syntax validator checking
    analyzeIndentation(content, reporter, p);
    
    // Attempt formatting visual compile gating
    const res = formatter.formatFile(p, true);
    if (!reporter.hasErrors()) {
      console.log(`\x1b[32m[VALIDATION PASS] Syntactic, indentation, and logic checkers passed for: ${p}\x1b[0m`);
    }
  }

  reporter.flush();
}
