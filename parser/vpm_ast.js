/**
 * VectorPM AST Recursive-Descent Parser (FormatPM)
 * Syntactically compiles .vpm workflow scripts into a standard JSON AST.
 */

export class VpmParser {
  constructor(content, filePath = "workflow.vpm") {
    this.content = content;
    this.filePath = filePath;
    this.tokens = [];
    this.pos = 0;
  }

  tokenize() {
    const rawTokens = this.content.split(/(\s+|\(|\)|\{|\}|\[|\]|\:|\,|\=|\#.*)/).filter(t => t && t.trim() !== "");
    const processed = [];

    let i = 0;
    while (i < this.content.length) {
      const remaining = this.content.substring(i);

      if (this.content[i] === '\n') {
        processed.push({ type: "NEWLINE", value: "\n" });
        i++;
        continue;
      }
      if (/\s/.test(this.content[i])) {
        i++;
        continue;
      }

      if (this.content[i] === '#') {
        const endLine = this.content.indexOf('\n', i);
        const commentVal = endLine !== -1 ? this.content.substring(i, endLine) : this.content.substring(i);
        processed.push({ type: "COMMENT", value: commentVal });
        i += commentVal.length;
        continue;
      }

      if (["(", ")", "[", "]", "{", "}", ":", ",", "="].includes(this.content[i])) {
        processed.push({ type: "PUNCTUATION", value: this.content[i] });
        i++;
        continue;
      }

      const wordMatch = remaining.match(/^([a-zA-Z0-9_\-\.\/]+)/);
      if (wordMatch) {
        const val = wordMatch[1];
        const isKeyword = ["import", "as", "type", "pipeline", "workflow", "step", "let", "call", "if", "else", "match", "and", "or", "not"].includes(val);
        processed.push({ type: isKeyword ? "KEYWORD" : "IDENTIFIER", value: val });
        i += val.length;
        continue;
      }

      if (this.content[i] === '"' || this.content[i] === "'") {
        const char = this.content[i];
        let strVal = char;
        let j = i + 1;
        while (j < this.content.length) {
          strVal += this.content[j];
          if (this.content[j] === char && this.content[j - 1] !== '\\') {
            break;
          }
          j++;
        }
        processed.push({ type: "LITERAL", value: strVal });
        i += strVal.length;
        continue;
      }

      processed.push({ type: "CHAR", value: this.content[i] });
      i++;
    }

    this.tokens = processed;
  }

  peek() {
    return this.tokens[this.pos] || { type: "EOF", value: "" };
  }

  consume() {
    const t = this.peek();
    this.pos++;
    return t;
  }

  expect(type, value = null) {
    const t = this.peek();
    if (t.type !== type || (value !== null && t.value !== value)) {
      throw new Error(`[FMT_PARSE_ERR] Expected ${type} '${value || ""}', found ${t.type} '${t.value}' in ${this.filePath}`);
    }
    return this.consume();
  }

  parse() {
    this.tokenize();
    const ast = {
      type: "WorkflowFile",
      filePath: this.filePath,
      imports: [],
      declarations: []
    };

    while (this.pos < this.tokens.length) {
      const t = this.peek();

      if (t.type === "NEWLINE" || t.type === "COMMENT") {
        if (t.type === "COMMENT") {
          ast.declarations.push({ type: "CommentBlock", value: t.value });
        }
        this.consume();
        continue;
      }

      if (t.type === "KEYWORD" && t.value === "import") {
        this.consume();
        const importPath = this.expect("IDENTIFIER").value;
        let alias = null;
        if (this.peek().type === "KEYWORD" && this.peek().value === "as") {
          this.consume();
          alias = this.expect("IDENTIFIER").value;
        }
        ast.imports.push({ path: importPath, alias });
        continue;
      }

      if (t.type === "KEYWORD" && t.value === "type") {
        this.consume();
        const schemaName = this.expect("IDENTIFIER").value;
        this.expect("PUNCTUATION", ":");

        const fields = [];
        while (this.pos < this.tokens.length) {
          const peekT = this.peek();
          if (peekT.type === "NEWLINE" || peekT.type === "COMMENT") {
            this.consume();
            continue;
          }
          if (peekT.type === "KEYWORD" && ["pipeline", "workflow", "type", "step"].includes(peekT.value)) {
            break;
          }

          const fName = this.consume().value;
          this.expect("PUNCTUATION", ":");
          const fType = this.consume().value;
          fields.push({ name: fName, fieldType: fType });
        }

        ast.declarations.push({
          type: "SchemaDecl",
          name: schemaName,
          fields
        });
        continue;
      }

      if (t.type === "KEYWORD" && (t.value === "pipeline" || t.value === "workflow")) {
        const kind = t.value;
        this.consume();
        const flowName = this.expect("IDENTIFIER").value;
        this.expect("PUNCTUATION", ":");

        const steps = [];
        while (this.pos < this.tokens.length) {
          const peekT = this.peek();
          if (peekT.type === "NEWLINE" || peekT.type === "COMMENT") {
            if (peekT.type === "COMMENT") steps.push({ type: "CommentBlock", value: peekT.value });
            this.consume();
            continue;
          }
          if (peekT.type === "KEYWORD" && ["pipeline", "workflow", "type"].includes(peekT.value)) {
            break;
          }

          if (peekT.type === "KEYWORD" && peekT.value === "step") {
            this.consume();
            const stepName = this.expect("IDENTIFIER").value;
            this.expect("PUNCTUATION", ":");

            const body = [];
            while (this.pos < this.tokens.length) {
              const innerPeek = this.peek();
              if (innerPeek.type === "NEWLINE" || innerPeek.type === "COMMENT") {
                if (innerPeek.type === "COMMENT") body.push({ type: "CommentBlock", value: innerPeek.value });
                this.consume();
                continue;
              }
              if (innerPeek.type === "KEYWORD" && ["step", "pipeline", "workflow", "type"].includes(innerPeek.value)) {
                break;
              }

              // Simple step body statement mapping
              const statementTokens = [];
              while (this.pos < this.tokens.length && this.peek().type !== "NEWLINE") {
                statementTokens.push(this.consume());
              }
              if (statementTokens.length > 0) {
                body.push({
                  type: "StepStatement",
                  tokens: statementTokens.map(st => ({ type: st.type, value: st.value }))
                });
              }
            }

            steps.push({
              type: "StepDecl",
              name: stepName,
              body
            });
            continue;
          }

          // Safe consume for loose statements inside pipeline block
          this.consume();
        }

        ast.declarations.push({
          type: "WorkflowDecl",
          kind,
          name: flowName,
          steps
        });
        continue;
      }

      this.consume();
    }

    return ast;
  }
}
