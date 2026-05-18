#!/usr/bin/env node

/**
 * FormatPM (Format±) — Canonical formatting & AST-safe validation authority for the ± ecosystem
 * Version: 0.1.0 | Compliance: CorePM 0.1.0 | Ecosystem Identity: ±
 */

import fs from 'fs';
import path from 'path';
import { DiagnosticReporter } from './diagnostics/reporter.js';
import {
  runFormat,
  runCheck,
  runDiff,
  runNormalize,
  runWorkspace,
  runValidate
} from './cli/commands.js';

const [,, subcommand, ...args] = process.argv;

// Global settings
const isJson = process.argv.includes('--format=json');
const isNdjson = process.argv.includes('--format=ndjson');
const dryRun = process.argv.includes('--dry-run');
const noCache = process.argv.includes('--no-cache');

const formatMode = isNdjson ? 'ndjson' : (isJson ? 'json' : 'text');
const reporter = new DiagnosticReporter(formatMode);

const helpText = `
FormatPM (Format±) — Sibling ecosystem formatting and style consistency authority.

USAGE:
    node fmt.js <SUBCOMMAND> [targets...] [FLAGS]

SUBCOMMANDS:
    format       In-place rewrite target files with canonical styles
    check        Check code style compliance without overwriting (returns code 2 on failure)
    diff         Render line-by-line unified ANSI colorized diffs of style violations
    normalize    Perform fast stream lexical conversions (CRLF -> LF, trailing trim)
    workspace    Recursively format/check entire monorepos concurrently with cache
    validate     Run deep logic compilers and strict AST equivalence validations

FLAGS:
    --format=json     Stream diagnostics output formatted in standard JSON structure
    --format=ndjson   Stream output records as newline-delimited NDJSON objects
    --dry-run         Show adjustments that would be made without altering files
    --no-cache        Ignore local workspace caches and run full processing sweeps

EXAMPLES:
    node fmt.js format src/main.opm
    node fmt.js check src/main.opm --format=json
    node fmt.js workspace .
`;

async function main() {
  if (!subcommand || subcommand === '--help' || subcommand === '-h') {
    console.log(helpText);
    process.exit(0);
  }

  // Filter out flags from targets list
  const targets = args.filter(a => !a.startsWith('--'));

  switch (subcommand) {
    case 'format':
      if (targets.length === 0) {
        console.error("Error: Please specify one or more target files to format.");
        process.exit(1);
      }
      runFormat(targets, reporter, dryRun);
      break;

    case 'check':
      if (targets.length === 0) {
        console.error("Error: Please specify one or more target files to check.");
        process.exit(1);
      }
      runCheck(targets, reporter);
      break;

    case 'diff':
      if (targets.length === 0) {
        console.error("Error: Please specify one or more target files to diff.");
        process.exit(1);
      }
      runDiff(targets, reporter);
      break;

    case 'normalize':
      if (targets.length === 0) {
        console.error("Error: Please specify one or more target files to normalize.");
        process.exit(1);
      }
      runNormalize(targets, dryRun);
      break;

    case 'workspace': {
      const workspaceDir = targets[0] || '.';
      await runWorkspace(workspaceDir, reporter, dryRun, !noCache);
      break;
    }

    case 'validate':
      if (targets.length === 0) {
        console.error("Error: Please specify one or more target files to validate.");
        process.exit(1);
      }
      runValidate(targets, reporter);
      break;

    default:
      console.error(`Error: Unknown subcommand '${subcommand}'.`);
      console.error(helpText);
      process.exit(1);
  }
}

main().catch(err => {
  console.error(`Fatal CLI Error: ${err.message}`);
  process.exit(1);
});
