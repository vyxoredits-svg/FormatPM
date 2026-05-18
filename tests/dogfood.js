/**
 * FormatPM Enterprise Dogfooding & Concurrency Stress Test Harness (FormatPM)
 * Evaluates visual compilers, AST checkers, concurrent monorepos, and order linters under extreme load.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const dogfoodDir = path.join(rootDir, 'examples', 'dogfood_runs');

function setupTestDir(subName) {
  const target = path.join(dogfoodDir, subName);
  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }
  return target;
}

function cleanDogfoodRuns() {
  if (fs.existsSync(dogfoodDir)) {
    fs.rmSync(dogfoodDir, { recursive: true, force: true });
  }
}

let failed = false;
function assert(condition, message) {
  if (!condition) {
    console.error(`\x1b[31m[FAIL] ${message}\x1b[0m`);
    failed = true;
  } else {
    console.log(`\x1b[32m[PASS] ${message}\x1b[0m`);
  }
}

async function executeDogfooding() {
  console.log("\n===============================================================================");
  console.log("            STARTING FORMATPM REAL-WORLD VALIDATION & DOGFOODING                ");
  console.log("===============================================================================\n");

  cleanDogfoodRuns();

  // ---------------------------------------------------------------------------
  // STRESS 1: Indentation Storms (Mixed tabs/spaces, unaligned columns)
  // ---------------------------------------------------------------------------
  const indentDir = setupTestDir('indentation');
  
  // A. Tabs Attack
  const tabFile = path.join(indentDir, 'tabs_attack.opm');
  fs.writeFileSync(tabFile, `module IndentStorm
pub function badTabs():
\tlet x = 1
\t\tlet y = 2
`, 'utf8');

  // B. Columns Offset Mismatch
  const offsetFile = path.join(indentDir, 'offset_mismatch.opm');
  fs.writeFileSync(offsetFile, `module IndentStorm
pub function badOffset():
    let x = 1
   let y = 2 # 3-spaces offset (should raise FMT102)
`, 'utf8');

  // Verify tab detection exits with status 1/2 and reports FMT101
  const resTabs = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'check', tabFile, '--format=json']);
  assert(resTabs.status !== 0, "Indent Storm Tabs: Detections correctly aborted.");
  const tabsIssues = JSON.parse(resTabs.stderr.toString());
  assert(tabsIssues.some(i => i.diagnostic.code === 'FMT101'), "Indent Storm Tabs: Raised stable FMT101 tab error.");

  // Verify column offset detection reports FMT102
  const resOffset = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'check', offsetFile, '--format=json']);
  assert(resOffset.status !== 0, "Indent Storm Offset: Column check successfully rejected unaligned offsets.");
  const offsetIssues = JSON.parse(resOffset.stderr.toString());
  assert(offsetIssues.some(i => i.diagnostic.code === 'FMT102'), "Indent Storm Offset: Raised stable FMT102 offset error.");


  // ---------------------------------------------------------------------------
  // STRESS 2: Token Casing & Banned Operators Sanitizer
  // ---------------------------------------------------------------------------
  const tokenDir = setupTestDir('tokens');
  const tokenFile = path.join(tokenDir, 'banned_operators.opm');
  fs.writeFileSync(tokenFile, `module TokenSanitizer
pub function testOps(a: bool, b: bool) -> bool:
    let x = a && b || !a
    let isNull = null
    /*
       Multi-line comment blocks
       should be translated.
    */
    return x
`, 'utf8');

  const resTokens = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'format', tokenFile]);
  assert(resTokens.status === 0, "Token Sanitizer: Formatted banned logical symbols successfully.");
  
  const contentTokens = fs.readFileSync(tokenFile, 'utf8');
  assert(contentTokens.includes("a and b or not a"), "Token Sanitizer: Correctly rewritten to keyword logicals.");
  assert(contentTokens.includes("let isNull = none"), "Token Sanitizer: Standardized null casings to 'none'.");
  assert(contentTokens.includes("# Multi-line comment blocks"), "Token Sanitizer: Standardized block comment to single comments.");


  // ---------------------------------------------------------------------------
  // STRESS 3: Massive AST Equivalence Stress Check (.opm and .vpm)
  // ---------------------------------------------------------------------------
  const astDir = setupTestDir('ast_equivalence');
  
  // OriginPM Compiler AST Stress
  const complexOpm = path.join(astDir, 'complex_compiler.opm');
  fs.writeFileSync(complexOpm, `module Compiler.Core

import Std.IO
import Std.String

pub type TypeDefinition:
    name: str
    size: int
    mutable: bool

pub async function processAst(file: str, depth: int) -> bool:
    let parsed = True
    let index = 0
    while index < depth:
        let index = index + 1
        let status = call Std.IO.log(msg: "Compiling node")
    return parsed
`, 'utf8');

  // VectorPM Pipeline AST Stress
  const complexVpm = path.join(astDir, 'complex_workflow.vpm');
  fs.writeFileSync(complexVpm, `import System.Database as DB
import System.HTTP as API

type IngestSchema:
    clientId: int
    payload: str
    active: bool

pipeline MassiveIngestFlow:
    step FetchClientData:
        let record = call API.fetch(id: 105)
        let saved = call DB.insert(data: record)

    step ValidateIngestion:
        let status = call DB.verify(clientId: 105)
`);

  const resOpm = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'format', complexOpm]);
  assert(resOpm.status === 0, "AST Stress: OriginPM complex compiler file formatted without errors.");

  const resVpm = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'format', complexVpm]);
  assert(resVpm.status === 0, "AST Stress: VectorPM complex workflow file formatted without errors.");


  // ---------------------------------------------------------------------------
  // STRESS 4: Ten-Pass Idempotency Verification Check
  // ---------------------------------------------------------------------------
  const idemDir = setupTestDir('idempotency');
  const idemFile = path.join(idemDir, 'idempotency_stress.opm');
  fs.writeFileSync(idemFile, `module Idempotency

pub function test(a: int) -> int:
    let x = a + 5 * 10
    return x
`, 'utf8');

  // Format 1st time
  const resIdem1 = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'format', idemFile]);
  assert(resIdem1.status === 0, "Idempotency Stress: First formatting pass completed.");
  const hash1 = crypto.createHash('sha256').update(fs.readFileSync(idemFile)).digest('hex');

  // Run formatting 9 more times
  let isIdempotent = true;
  for (let pass = 2; pass <= 10; pass++) {
    spawnSync('node', [path.join(rootDir, 'fmt.js'), 'format', idemFile]);
    const passHash = crypto.createHash('sha256').update(fs.readFileSync(idemFile)).digest('hex');
    if (hash1 !== passHash) {
      isIdempotent = false;
      break;
    }
  }
  assert(isIdempotent, "Idempotency Stress: Verified absolute 10-pass formatting consistency (format(format(x)) == format(x)).");


  // ---------------------------------------------------------------------------
  // STRESS 5: Parallel Workspace Monorepos Simulation (50 Packages)
  // ---------------------------------------------------------------------------
  const monorepoDir = setupTestDir('monorepos');
  
  // Setup 50 packages recursively to benchmark concurrency workers
  for (let idx = 1; idx <= 50; idx++) {
    const pkgName = `service-node-${idx}`;
    const pkgDir = path.join(monorepoDir, 'packages', pkgName);
    fs.mkdirSync(pkgDir, { recursive: true });

    // Out of order manifest
    const manifest = `version: "1.0.0"
summary: "Mock concurrent service package ${idx}"
name: "${pkgName}"
dependencies:
  originpm-json: "^0.3.0"
  corepm-lib: "1.2.0"
license: "MIT"
corepm:
  version: "0.1.0"
  reference: "REF"
authors:
  - "Ecosystem Developer"
repository:
  type: "git"
  url: "https://git.example.org"
`;
    fs.writeFileSync(path.join(pkgDir, 'manifest.yaml'), manifest, 'utf8');

    // Source OPM file with unnormalized spacings
    const sourceCode = `module Service.${idx}

pub function runTask(a: int) -> int:
    let x = a    +   10
    return x
`;
    fs.writeFileSync(path.join(pkgDir, `main_${idx}.opm`), sourceCode, 'utf8');
  }

  // Trigger parallel workspace scan
  console.log("\n➔ Spawning concurrent monorepo sweep on 50 simulated packages...");
  const start = Date.now();
  const resWorkspace = spawnSync('node', [path.join(rootDir, 'fmt.js'), 'workspace', monorepoDir]);
  const duration = Date.now() - start;
  assert(resWorkspace.status === 0, `Monorepo Concurrency: Completed parallel format sweeps on 50 packages in ${duration}ms.`);

  // Verify alphabetical manifest ordering was executed successfully
  const parsedManifest = fs.readFileSync(path.join(monorepoDir, 'packages', 'service-node-1', 'manifest.yaml'), 'utf8');
  const lines = parsedManifest.split('\n');
  const nameIdx = lines.findIndex(l => l.startsWith('name:'));
  const versionIdx = lines.findIndex(l => l.startsWith('version:'));
  assert(nameIdx < versionIdx, "Monorepo Concurrency: Out-of-order manifest properties successfully rearranged alphabetically.");


  // ---------------------------------------------------------------------------
  // Clean up and Summary
  // ---------------------------------------------------------------------------
  cleanDogfoodRuns();

  if (failed) {
    console.error("\n\x1b[31m[SUMMARY] FormatPM Dogfooding & Stress-Testing Suite FAILED!\x1b[0m\n");
    process.exit(1);
  } else {
    console.log("\n\x1b[32m[SUMMARY] All FormatPM Dogfooding & Stress-Testing Scenarios PASSED successfully!\x1b[0m\n");
    process.exit(0);
  }
}

executeDogfooding();
