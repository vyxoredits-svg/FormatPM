/**
 * VectorPM Canonical AST visual formatter (FormatPM)
 * Reconstructs .vpm workflow scripts back into canonical visual layout.
 */

export function formatVpm(ast) {
  let output = "";

  // 1. Module imports
  if (ast.imports && ast.imports.length > 0) {
    const sortedImports = [...ast.imports].sort((a, b) => a.path.localeCompare(b.path));
    for (const imp of sortedImports) {
      if (imp.alias) {
        output += `import ${imp.path} as ${imp.alias}\n`;
      } else {
        output += `import ${imp.path}\n`;
      }
    }
  }

  // 2. Declarations (Separated by exactly two empty lines)
  if (ast.declarations && ast.declarations.length > 0) {
    if (output) output += "\n\n";

    const formattedDecls = ast.declarations.map(decl => {
      if (decl.type === "CommentBlock") {
        return decl.value;
      }

      if (decl.type === "SchemaDecl") {
        let declStr = `type ${decl.name}:\n`;
        for (const f of decl.fields) {
          declStr += `    ${f.name}: ${f.fieldType}\n`;
        }
        return declStr.trimEnd();
      }

      if (decl.type === "WorkflowDecl") {
        let declStr = `${decl.kind} ${decl.name}:\n`;
        
        const stepStrings = decl.steps.map(step => {
          if (step.type === "CommentBlock") {
            return `    ${step.value}`;
          }

          let stepStr = `    step ${step.name}:\n`;
          for (const stmt of step.body) {
            if (stmt.type === "CommentBlock") {
              stepStr += `        ${stmt.value}\n`;
              continue;
            }

            // Spacing around operators and arguments inside step blocks
            let stmtStr = "        ";
            let skipSpace = false;

            for (let i = 0; i < stmt.tokens.length; i++) {
              const tok = stmt.tokens[i];

              if (tok.value === "=") {
                stmtStr += " = ";
                skipSpace = true;
                continue;
              }

              if (tok.value === ":") {
                stmtStr += ": ";
                skipSpace = true;
                continue;
              }

              if (tok.value === ",") {
                stmtStr += ", ";
                skipSpace = true;
                continue;
              }

              if (skipSpace) {
                stmtStr += tok.value;
                skipSpace = false;
              } else {
                if (stmtStr.trim() && !stmtStr.endsWith(" ") && !stmtStr.endsWith("(") && tok.value !== "(" && tok.value !== ")") {
                  stmtStr += " ";
                }
                stmtStr += tok.value;
              }
            }

            stepStr += `${stmtStr.trimEnd()}\n`;
          }

          return stepStr.trimEnd();
        });

        declStr += "\n" + stepStrings.join("\n\n");
        return declStr.trimEnd();
      }

      return "";
    });

    output += formattedDecls.join("\n\n\n");
  }

  // Ensure trailing newline
  if (output && !output.endsWith("\n")) {
    output += "\n";
  }

  return output;
}
