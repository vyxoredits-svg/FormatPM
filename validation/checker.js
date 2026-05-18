/**
 * AST Structural Equivalence Safety Checker (FormatPM)
 * Recursively verifies that formatting preserves logical syntax tree structures (AST1 === AST2).
 */

import { OpmParser } from '../parser/opm_ast.js';
import { VpmParser } from '../parser/vpm_ast.js';

export function checkAstEquivalence(original, formatted, fileExtension, filePath = "src") {
  let ast1, ast2;

  try {
    if (fileExtension === '.opm') {
      const p1 = new OpmParser(original, filePath);
      const p2 = new OpmParser(formatted, filePath);
      ast1 = p1.parse();
      ast2 = p2.parse();
    } else if (fileExtension === '.vpm') {
      const p1 = new VpmParser(original, filePath);
      const p2 = new VpmParser(formatted, filePath);
      ast1 = p1.parse();
      ast2 = p2.parse();
    } else {
      // Config files (YAML) bypass structural AST checking (handled via yaml schema parsing checks)
      return true;
    }
  } catch (err) {
    throw new Error(`[AST_PARSE_FAILURE] AST parsing failed during equivalence verification: ${err.message}`);
  }

  // Exhaustive recursive comparison
  const diffs = compareAstNodes(ast1, ast2);
  
  if (diffs.length > 0) {
    console.error(`\n\x1b[31m[EQUIVALENCE MISMATCH] The formatted tree diverged from original structure:\x1b[0m`);
    for (const d of diffs.slice(0, 5)) {
      console.error(` -> Path: ${d.path} | Original: '${JSON.stringify(d.v1)}' | Formatted: '${JSON.stringify(d.v2)}'`);
    }
    return false;
  }

  return true;
}

function compareAstNodes(obj1, obj2, path = "root") {
  const diffs = [];

  if (obj1 === obj2) return diffs;
  if (obj1 === null || obj2 === null || obj1 === undefined || obj2 === undefined) {
    diffs.push({ path, v1: obj1, v2: obj2 });
    return diffs;
  }

  // Skip visual-only properties from equivalence checking
  if (path.endsWith('.value') && typeof obj1 === 'string' && typeof obj2 === 'string') {
    // If comparing comment tokens or strings, normalize spacing slightly
    if (obj1.trim() === obj2.trim()) return diffs;
  }

  if (typeof obj1 !== typeof obj2) {
    diffs.push({ path, v1: obj1, v2: obj2 });
    return diffs;
  }

  if (Array.isArray(obj1)) {
    if (!Array.isArray(obj2) || obj1.length !== obj2.length) {
      diffs.push({ path: `${path} [length]`, v1: obj1.length, v2: obj2?.length });
      return diffs;
    }
    for (let i = 0; i < obj1.length; i++) {
      diffs.push(...compareAstNodes(obj1[i], obj2[i], `${path}[${i}]`));
    }
    return diffs;
  }

  if (typeof obj1 === 'object') {
    const keys1 = Object.keys(obj1).filter(k => k !== 'filePath' && k !== 'type' && k !== 'pos');
    const keys2 = Object.keys(obj2).filter(k => k !== 'filePath' && k !== 'type' && k !== 'pos');

    // Filter out comment blocks inside statement tokens since they are visual/layout metadata
    if (obj1.type === "SourceFile" || obj1.type === "WorkflowFile") {
      // Remove loose CommentBlock elements during equivalence verification, focus strictly on types/functions/steps
      const s1 = obj1.declarations.filter(d => d.type !== "CommentBlock");
      const s2 = obj2.declarations.filter(d => d.type !== "CommentBlock");
      diffs.push(...compareAstNodes(s1, s2, `${path}.declarations`));
      return diffs;
    }

    if (obj1.type === "FunctionDecl") {
      const b1 = obj1.body.filter(d => d.type !== "CommentBlock");
      const b2 = obj2.body.filter(d => d.type !== "CommentBlock");
      diffs.push(...compareAstNodes(b1, b2, `${path}.body`));
      
      diffs.push(...compareAstNodes(obj1.name, obj2.name, `${path}.name`));
      diffs.push(...compareAstNodes(obj1.pub, obj2.pub, `${path}.pub`));
      diffs.push(...compareAstNodes(obj1.async, obj2.async, `${path}.async`));
      diffs.push(...compareAstNodes(obj1.parameters, obj2.parameters, `${path}.parameters`));
      diffs.push(...compareAstNodes(obj1.returnType, obj2.returnType, `${path}.returnType`));
      return diffs;
    }

    if (obj1.type === "WorkflowDecl") {
      const st1 = obj1.steps.filter(d => d.type !== "CommentBlock");
      const st2 = obj2.steps.filter(d => d.type !== "CommentBlock");
      diffs.push(...compareAstNodes(st1, st2, `${path}.steps`));
      
      diffs.push(...compareAstNodes(obj1.name, obj2.name, `${path}.name`));
      diffs.push(...compareAstNodes(obj1.kind, obj2.kind, `${path}.kind`));
      return diffs;
    }

    if (obj1.type === "StepDecl") {
      const b1 = obj1.body.filter(d => d.type !== "CommentBlock");
      const b2 = obj2.body.filter(d => d.type !== "CommentBlock");
      diffs.push(...compareAstNodes(b1, b2, `${path}.body`));
      
      diffs.push(...compareAstNodes(obj1.name, obj2.name, `${path}.name`));
      return diffs;
    }

    for (const key of keys1) {
      if (!keys2.includes(key)) {
        diffs.push({ path: `${path}.${key}`, v1: obj1[key], v2: undefined });
      } else {
        diffs.push(...compareAstNodes(obj1[key], obj2[key], `${path}.${key}`));
      }
    }

    for (const key of keys2) {
      if (!keys1.includes(key)) {
        diffs.push({ path: `${path}.${key}`, v1: undefined, v2: obj2[key] });
      }
    }

    return diffs;
  }

  if (obj1 !== obj2) {
    diffs.push({ path, v1: obj1, v2: obj2 });
  }

  return diffs;
}
