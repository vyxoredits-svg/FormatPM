/**
 * OriginPM Canonical AST visual formatter (FormatPM)
 * Reconstructs .opm source files back into perfectly styled, canonical text.
 */

export function formatOpm(ast) {
  let output = "";

  // 1. Module name spacing
  if (ast.module) {
    output += `module ${ast.module}\n`;
  }

  // 2. Sorted imports
  if (ast.imports && ast.imports.length > 0) {
    if (output) output += "\n";
    const sortedImports = [...ast.imports].sort();
    for (const imp of sortedImports) {
      output += `import ${imp}\n`;
    }
  }

  // 3. Declarations (Separated by exactly two empty lines)
  if (ast.declarations && ast.declarations.length > 0) {
    if (output) output += "\n\n";

    const formattedDecls = ast.declarations.map(decl => {
      if (decl.type === "CommentBlock") {
        return decl.value;
      }

      if (decl.type === "TypeDecl") {
        let declStr = "";
        if (decl.pub) declStr += "pub ";
        declStr += `type ${decl.name}:\n`;
        for (const f of decl.fields) {
          declStr += `    ${f.name}: ${f.fieldType}\n`;
        }
        return declStr.trimEnd();
      }

      if (decl.type === "FunctionDecl") {
        let declStr = "";
        if (decl.pub) declStr += "pub ";
        if (decl.async) declStr += "async ";
        declStr += `function ${decl.name}(`;

        const paramStrings = decl.parameters.map(p => `${p.name}: ${p.paramType}`);
        declStr += paramStrings.join(", ");
        declStr += ")";

        if (decl.returnType && decl.returnType !== "none") {
          declStr += ` -> ${decl.returnType}`;
        }
        declStr += ":\n";

        // Format function body statement lists
        for (const stmt of decl.body) {
          if (stmt.type === "CommentBlock") {
            declStr += `    ${stmt.value}\n`;
            continue;
          }

          // Format statement tokens with canonical spacings
          let stmtStr = "    ";
          let skipSpace = false;
          
          for (let i = 0; i < stmt.tokens.length; i++) {
            const tok = stmt.tokens[i];
            const nextTok = stmt.tokens[i + 1];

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

            // Spacing around binary comparison operators
            if (["==", "!=", "<", ">", "<=", ">="].includes(tok.value)) {
              stmtStr += ` ${tok.value} `;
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

          declStr += `${stmtStr.trimEnd()}\n`;
        }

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
