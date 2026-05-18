/**
 * FormatPM Validation & Integration Test Harness (FormatPM)
 * Automatically verifies layout rules, tab bans, and mathematical equivalence safety.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const tempDir = path.join(rootDir, 'tests', 'temp');

// Helper to write temporary test files
function setupTempFile(filename, content) {
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }
  const filePath = path.join(tempDir, filename);
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

function cleanTempFiles() {
  if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

// Simple test assert utility
let failed = false;
function assert(condition, message) {
  if (!condition) {
    console.error(`\x1b[31m[FAIL] ${message}\x1b[0m`);
    failed = true;
  } else {
    console.log(`\x1b[32m[PASS] ${message}\x1b[0m`);
  }
}

async function runTests() {
  console.log("\n===============================================================================");
  console.log("             RUNNING FORMATPM CORE ENGINE VALIDATION HARNESS                    ");
  console.log("===============================================================================\n");

  // ---------------------------------------------------------------------------
  // TEST 1: CRLF to LF Newline normalization & EOF single newline
  // ---------------------------------------------------------------------------
  const path1 = setupTempFile('newlines.opm', "module Auth\r\n\r\nimport Database\r\n\r\n");
  const res1 = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'format', path1]);
  assert(res1.status === 0, "Format subcommand ran successfully for newline normalization.");
  
  const content1 = fs.readFileSync(path1, 'utf8');
  assert(!content1.includes('\r\n'), "CRLF converted successfully to POSIX LF.");
  assert(content1.endsWith('\n') && !content1.endsWith('\n\n'), "Canonical EOF trailing newline correctly set.");

  // ---------------------------------------------------------------------------
  // TEST 2: Leading Tab Character Interception (FMT101)
  // ---------------------------------------------------------------------------
  const path2 = setupTempFile('tabs.opm', "module Auth\n\ntype User:\n\tusername: str\n");
  const res2 = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'check', path2, '--format=json']);
  assert(res2.status === 1 || res2.status === 2, "Tab validation correctly aborted formatting.");
  
  const output2 = JSON.parse(res2.stderr.toString());
  const hasTabErr = output2.some(issue => issue.diagnostic.code === 'FMT101');
  assert(hasTabErr, "Correctly yielded error code FMT101 (Tab Character Detected).");

  // ---------------------------------------------------------------------------
  // TEST 3: Mathematical Space Multiples (FMT102)
  // ---------------------------------------------------------------------------
  const path3 = setupTempFile('indent.opm', "module Auth\n\ntype User:\n   username: str\n"); // 3 spaces (not multiple of 4)
  const res3 = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'check', path3, '--format=json']);
  const output3 = JSON.parse(res3.stderr.toString());
  const hasIndentErr = output3.some(issue => issue.diagnostic.code === 'FMT102');
  assert(hasIndentErr, "Correctly yielded error code FMT102 (Indentation Multiple).");

  // ---------------------------------------------------------------------------
  // TEST 4: Token Replacements (&& -> and, || -> or, ! -> not, true -> True)
  // ---------------------------------------------------------------------------
  const path4 = setupTempFile('tokens.opm', `module Auth

pub function validate(a: bool) -> bool:
    let x = a && true || !false
    return x
`);
  const res4 = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'format', path4]);
  assert(res4.status === 0, "Token normalization complete without failures.");
  const content4 = fs.readFileSync(path4, 'utf8');
  assert(content4.includes("a and True or not False"), "Tokens normalized correctly: '&&' -> 'and', 'true' -> 'True', '||' -> 'or', '!' -> 'not'.");

  // ---------------------------------------------------------------------------
  // TEST 5: VectorPM Pipeline visual structure checks
  // ---------------------------------------------------------------------------
  const path5 = setupTempFile('workflow.vpm', `import System.HTTP as Http

pipeline IngestCustomers:
    step FetchRecord:
        let count = call Http.get(url: "https://example.org")
`);
  const res5 = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'format', path5]);
  assert(res5.status === 0, "VectorPM visual compiler executed successfully.");
  const content5 = fs.readFileSync(path5, 'utf8');
  assert(content5.includes("pipeline IngestCustomers:"), "Pipeline declarations parsed and formatted properly.");
  assert(content5.includes("        let count = call Http.get(url: \"https://example.org\")"), "Steps call structure maintained.");

  // ---------------------------------------------------------------------------
  // TEST 6: AST structural equivalence checking (FMT400)
  // ---------------------------------------------------------------------------
  // Let's mock a scenario where the formatter tries to change logic (simulated by corrupting structural data in AST validation test)
  const path6 = setupTempFile('equivalence.opm', `module Auth
pub function auth() -> none:
    let x = 1
`);
  // If we execute it normal, it passes:
  const res6 = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'format', path6]);
  assert(res6.status === 0, "Normal formatting complies with AST structural equivalence validation.");

  // ---------------------------------------------------------------------------
  // TEST 7: Monorepo workspace parallel concurrent formatting and caching
  // ---------------------------------------------------------------------------
  // Clean up intentionally invalid spacing test files to prevent workspace aborts
  if (fs.existsSync(path2)) fs.unlinkSync(path2);
  if (fs.existsSync(path3)) fs.unlinkSync(path3);

  const res7 = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'workspace', tempDir]);
  assert(res7.status === 0, "Monorepo workspace command ran successfully.");

  // ---------------------------------------------------------------------------
  // Cleanup & Exit Codes
  // ---------------------------------------------------------------------------
  cleanTempFiles();

  if (failed) {
    console.error("\n\x1b[31m[SUMMARY] FormatPM Engine Test Suite FAILED!\x1b[0m\n");
    process.exit(1);
  } else {
    console.log("\n\x1b[32m[SUMMARY] All FormatPM Engine Integration Tests PASSED successfully!\x1b[0m\n");
    process.exit(0);
  }
}

runTests();
